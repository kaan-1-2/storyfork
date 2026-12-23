import { testConfig } from '../helpers/config.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'node:net';
import request from 'supertest';
import { loadEnvironment } from '../../backend/src/config.js';
import { createPool, withTransaction } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { verifyPassword } from '../../backend/src/services/passwords.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { migrate } from '../../database/migrate.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { demoIds, chapters, parts } from '../../database/seeds/content.js';
import { removeTemporaryDirectory } from '../helpers/temporary-directory.js';

let basePool;
let pool;
const schema = `sf01_${randomUUID().replaceAll('-', '')}`;
const options = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

before(async () => {
  loadEnvironment();
  const databaseUrl = assertSafeTestDatabase();
  basePool = createPool(databaseUrl);
  await basePool.query(`CREATE SCHEMA "${schema}"`);
  pool = createPool(databaseUrl, { options: `-c search_path=${schema},public` });
});

after(async () => {
  await pool?.end();
  if (basePool) {
    try {
      await basePool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await basePool.end();
    }
  }
});

test('empty-schema migrations and a second run are repeatable', async () => {
  assert.deepEqual(await migrate(pool), [
    '001_baseline.sql',
    '002_ending_continuations.sql',
    '003_story_covers.sql',
    '004_turkish_titles.sql',
    '005_reached_chapters.sql',
  ]);
  assert.deepEqual(await migrate(pool), []);
  const { rows } = await pool.query('SELECT name FROM schema_migrations');
  assert.equal(rows.length, 5);
});

test('seed creates usable identities, all 13 endings, and a multi-author community tree', async () => {
  const summary = await seedDemo(pool, options);
  assert.equal(summary.accounts.length, 3);
  const users = await pool.query('SELECT * FROM users ORDER BY email');
  assert.equal(users.rowCount, 3);
  const admin = users.rows.find((user) => user.role === 'admin');
  assert.ok(await verifyPassword(options.adminPassword, admin.password_hash));
  const { rows: storyRows } = await pool.query('SELECT * FROM stories WHERE id=$1', [
    demoIds.publishedStory,
  ]);
  assert.equal(storyRows[0].status, 'published');
  assert.equal(storyRows[0].start_chapter_id, chapters[0].id);
  const endings = await pool.query(
    'WITH RECURSIVE paths AS (SELECT id,is_ending FROM chapters WHERE id=$1 UNION SELECT c.id,c.is_ending FROM paths p JOIN choices ch ON ch.chapter_id=p.id JOIN chapters c ON c.id=ch.target_chapter_id) SELECT id FROM paths WHERE is_ending',
    [chapters[0].id],
  );
  assert.equal(endings.rowCount, 13);
  assert.equal(
    (await pool.query('SELECT count(DISTINCT author_id)::int AS count FROM community_parts'))
      .rows[0].count,
    2,
  );
  assert.equal(
    (await pool.query('SELECT count(*)::int AS count FROM community_starters')).rows[0].count,
    5,
  );
});

test('repeated seed preserves existing passwords, added content, and deleted demo states', async () => {
  const hash = (await pool.query('SELECT password_hash FROM users WHERE id=$1', [demoIds.admin]))
    .rows[0].password_hash;
  const extraId = randomUUID();
  await pool.query(
    'INSERT INTO stories (id,author_id,title,description,genre) VALUES ($1,$2,$3,$4,$5)',
    [
      extraId,
      demoIds.memberB,
      'A teammate story',
      'This user-created draft must survive a repeated seed.',
      'adventure',
    ],
  );
  await pool.query("UPDATE stories SET status='deleted' WHERE id=$1", [demoIds.draftStory]);
  await seedDemo(pool, { ...options, adminPassword: randomBytes(18).toString('hex') });
  assert.equal(
    (await pool.query('SELECT password_hash FROM users WHERE id=$1', [demoIds.admin])).rows[0]
      .password_hash,
    hash,
  );
  assert.equal((await pool.query('SELECT id FROM stories WHERE id=$1', [extraId])).rowCount, 1);
  assert.equal(
    (await pool.query('SELECT status FROM stories WHERE id=$1', [demoIds.draftStory])).rows[0]
      .status,
    'deleted',
  );
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM users')).rows[0].count, 3);
  assert.equal(
    (await pool.query('SELECT count(*)::int AS count FROM community_parts')).rows[0].count,
    parts.length,
  );
});

async function constraintFailure(sql, values, code) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await assert.rejects(client.query(sql, values), (error) => error.code === code);
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
}

test('database rejects cross-story choices and starting chapters', async () => {
  await constraintFailure(
    'INSERT INTO choices (story_id,chapter_id,target_chapter_id,label,position) VALUES ($1,$2,$3,$4,3)',
    [
      demoIds.publishedStory,
      chapters[0].id,
      '30000000-0000-4000-8000-000000000006',
      'A forbidden foreign chapter',
    ],
    '23503',
  );
  await constraintFailure(
    'UPDATE stories SET start_chapter_id=$2 WHERE id=$1',
    [demoIds.draftStory, chapters[0].id],
    '23503',
  );
});

test('database rejects cross-opening parent and bookmark references', async () => {
  await constraintFailure(
    'INSERT INTO community_parts (starter_id,parent_part_id,author_id,title,body,depth) VALUES ($1,$2,$3,$4,$5,2)',
    [demoIds.forestOpening, parts[0].id, demoIds.memberA, 'A foreign parent', parts[0].body],
    '23503',
  );
  await constraintFailure(
    'INSERT INTO community_bookmarks (user_id,starter_id,part_id) VALUES ($1,$2,$3)',
    [demoIds.memberA, demoIds.forestOpening, parts[0].id],
    '23503',
  );
});

test('database enforces depth endings, unique favorites, and scoped request IDs', async () => {
  await constraintFailure(
    'INSERT INTO community_parts (starter_id,parent_part_id,author_id,title,body,depth,is_ending) VALUES ($1,$2,$3,$4,$5,20,false)',
    [demoIds.stationOpening, parts[0].id, demoIds.memberA, 'Depth limit', parts[0].body],
    '23514',
  );
  await withTransaction(pool, async (client) => {
    await client.query('INSERT INTO favorites (user_id,story_id) VALUES ($1,$2)', [
      demoIds.memberA,
      demoIds.publishedStory,
    ]);
  });
  await constraintFailure(
    'INSERT INTO favorites (user_id,story_id) VALUES ($1,$2)',
    [demoIds.memberA, demoIds.publishedStory],
    '23505',
  );
  const key = randomUUID();
  await pool.query(
    'INSERT INTO idempotency_requests (user_id,operation,client_request_id,request_hash) VALUES ($1,$2,$3,$4)',
    [demoIds.memberA, 'test-create', key, 'a'.repeat(64)],
  );
  await constraintFailure(
    'INSERT INTO idempotency_requests (user_id,operation,client_request_id,request_hash) VALUES ($1,$2,$3,$4)',
    [demoIds.memberA, 'test-create', key, 'b'.repeat(64)],
    '23505',
  );
});

test('transaction helper rolls back an unsuccessful multi-statement operation', async () => {
  const id = randomUUID();
  await assert.rejects(
    withTransaction(pool, async (client) => {
      await client.query(
        'INSERT INTO stories (id,author_id,title,description,genre) VALUES ($1,$2,$3,$4,$5)',
        [
          id,
          demoIds.memberA,
          'Rollback fixture',
          'This draft must not survive its failed transaction.',
          'mystery',
        ],
      );
      throw new Error('Deliberate rollback');
    }),
    /Deliberate rollback/,
  );
  assert.equal((await pool.query('SELECT id FROM stories WHERE id=$1', [id])).rowCount, 0);
});

test('migration runner detects edited history and rolls back failed migrations', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'storyfork-migration-'));
  try {
    await writeFile(path.join(directory, '001_baseline.sql'), 'SELECT 2;');
    await assert.rejects(migrate(pool, directory), /Applied migration changed/);
    await writeFile(
      path.join(directory, '002_failed.sql'),
      'CREATE TABLE rollback_fixture(id integer); SELECT * FROM table_that_does_not_exist;',
    );
    await rm(path.join(directory, '001_baseline.sql'));
    await assert.rejects(migrate(pool, directory), (error) => error.code === '42P01');
    assert.equal(
      (await pool.query("SELECT to_regclass('rollback_fixture') AS relation")).rows[0].relation,
      null,
    );
    assert.equal(
      (await pool.query('SELECT name FROM schema_migrations WHERE name=$1', ['002_failed.sql']))
        .rowCount,
      0,
    );
  } finally {
    await removeTemporaryDirectory(directory);
  }
});

test('API health checks the real PostgreSQL connection', async () => {
  const app = createApp({ pool, config: testConfig() });
  const response = await request(app).get('/api/v1/health').expect(200);
  assert.deepEqual(response.body, { data: { status: 'ok' } });
  const listener = createServer();
  await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  const unreachableUrl = new URL(assertSafeTestDatabase());
  unreachableUrl.hostname = '127.0.0.1';
  unreachableUrl.port = String(port);
  const unreachablePool = createPool(unreachableUrl.href);
  try {
    const down = createApp({ pool: unreachablePool, config: testConfig() });
    const unavailable = await request(down).get('/api/v1/health').expect(503);
    assert.equal(unavailable.body.error.code, 'SERVICE_UNAVAILABLE');
    assert.deepEqual(unavailable.body.error.details, []);
  } finally {
    await unreachablePool.end();
  }
});
