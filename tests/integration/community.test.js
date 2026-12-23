import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import request from 'supertest';

import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { migrate } from '../../database/migrate.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { demoIds } from '../../database/seeds/content.js';
import { testConfig } from '../helpers/config.js';

const schema = `sf06_${randomUUID().replaceAll('-', '')}`;

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

const prefix = '/api/v1';
const stationPartToHide = '60000000-0000-4000-8000-000000000004';

let basePool;
let pool;
let app;

before(async () => {
  loadEnvironment();

  const url = assertSafeTestDatabase();

  basePool = createPool(url);

  await basePool.query(`CREATE SCHEMA "${schema}"`);

  pool = createPool(url, {
    options: `-c search_path=${schema},public`,
  });

  await migrate(pool);
  await seedDemo(pool, credentials);

  app = createApp({
    pool,
    config: testConfig(),
    authOptions: { schemaName: schema },
  });
});

after(async () => {
  app?.locals.closeAuthentication();

  await pool?.end();

  if (basePool) {
    try {
      await basePool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await basePool.end();
    }
  }
});

async function insertOpening(title, extra = {}) {
  const row = {
    status: 'published',
    hidden: false,
    ...extra,
  };

  const result = await pool.query(
    `
    INSERT INTO community_starters
      (author_id, title, description, genre, opening_body, status, published_at,
       hidden_at, moderation_reason, moderated_by)
    VALUES ($1, $2, $3, 'adventure', $4, $5::varchar,
      CASE WHEN $5::varchar = 'published' THEN now() END,
      CASE WHEN $6::boolean THEN now() END,
      CASE WHEN $6::boolean THEN 'Hidden by an integration test.' END,
      CASE WHEN $6::boolean THEN $1::uuid END)
    RETURNING id
    `,
    [
      demoIds.admin,
      title,
      'An opening inserted directly to verify public visibility rules.',
      'This opening body exists only to verify which official openings the public API exposes to readers.',
      row.status,
      row.hidden,
    ],
  );

  return result.rows[0].id;
}

function get(path) {
  return request(app).get(`${prefix}${path}`);
}

test('public list returns published openings with author and available part counts', async () => {
  const response = await get('/community-stories').expect(200);

  assert.equal(response.body.pagination.total, 5);
  assert.equal(response.body.pagination.page, 1);
  assert.equal(response.body.pagination.pageSize, 12);

  const station = response.body.data.find((item) => item.id === demoIds.stationOpening);

  assert.equal(station.title, 'The Last Train at 03:17');
  assert.equal(station.author.displayName, 'StoryFork Admin');
  assert.equal(station.partCount, 4);
  assert.equal(station.author.email, undefined);
  assert.equal(station.openingBody, undefined);
});

test('search is case-insensitive title matching and genre filters the list', async () => {
  const search = await get('/community-stories?q=%20LAST%20TRAIN%20').expect(200);

  assert.deepEqual(
    search.body.data.map((item) => item.id),
    [demoIds.stationOpening],
  );

  // The Turkish title is found as well, with or without its accents.
  for (const q of ['Son Tren', 'SON TREN', 'son tren'])
    assert.deepEqual(
      (await get(`/community-stories?q=${encodeURIComponent(q)}`).expect(200)).body.data.map(
        (item) => item.id,
      ),
      [demoIds.stationOpening],
    );

  const literal = await get('/community-stories?q=%25').expect(200);

  assert.equal(literal.body.pagination.total, 0);

  const fantasy = await get('/community-stories?genre=fantasy').expect(200);

  assert.deepEqual(
    fantasy.body.data.map((item) => item.id),
    [demoIds.forestOpening, demoIds.roadOpening],
  );
});

test('title sort and pagination are stable', async () => {
  const sorted = await get('/community-stories?sort=title').expect(200);

  assert.deepEqual(
    sorted.body.data.map((item) => item.title),
    [
      'Inside the Library Book',
      'The Last Train at 03:17',
      'The Map That Remembered',
      'The Second Bell',
      'The Unwritten Road',
    ],
  );

  const secondPage = await get('/community-stories?sort=title&page=2&pageSize=1').expect(200);

  assert.equal(secondPage.body.data.length, 1);
  assert.equal(secondPage.body.data[0].title, 'The Last Train at 03:17');
  assert.equal(secondPage.body.pagination.totalPages, 5);

  const beyond = await get('/community-stories?page=9').expect(200);

  assert.equal(beyond.body.data.length, 0);
});

test('malformed list queries are rejected', async () => {
  const invalidQueries = [
    'genre=horror',
    'sort=random',
    'page=0',
    'page=abc',
    'pageSize=51',
    `q=${'x'.repeat(121)}`,
    'q=a&q=b',
  ];

  for (const query of invalidQueries) {
    const response = await get(`/community-stories?${query}`).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR', query);
  }
});

test('detail returns the opening body for a published opening', async () => {
  const response = await get(`/community-stories/${demoIds.forestOpening}`).expect(200);

  assert.equal(response.body.data.title, 'The Map That Remembered');
  assert.equal(response.body.data.partCount, 1);
  assert.ok(response.body.data.openingBody.length >= 80);
});

test('detail rejects malformed IDs and unknown openings', async () => {
  const malformed = await get('/community-stories/not-a-uuid').expect(400);

  assert.equal(malformed.body.error.code, 'VALIDATION_ERROR');

  const missing = await get(`/community-stories/${randomUUID()}`).expect(404);

  assert.equal(missing.body.error.code, 'NOT_FOUND');
});

test('draft, deleted, and hidden openings are never public', async () => {
  const draftId = await insertOpening('A Private Draft Opening', { status: 'draft' });
  const deletedId = await insertOpening('A Deleted Opening', { status: 'deleted' });
  const hiddenId = await insertOpening('A Hidden Opening', { hidden: true });

  const list = await get('/community-stories?pageSize=50').expect(200);
  const listedIds = list.body.data.map((item) => item.id);

  for (const id of [draftId, deletedId, hiddenId]) {
    assert.equal(listedIds.includes(id), false);

    const detail = await get(`/community-stories/${id}`).expect(404);

    assert.equal(detail.body.error.code, 'NOT_FOUND');
  }
});

test('hidden parts are excluded from the available part count', async () => {
  await pool.query(
    `
    UPDATE community_parts
    SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
    WHERE id = $1
    `,
    [stationPartToHide, demoIds.admin],
  );

  try {
    const response = await get(`/community-stories/${demoIds.stationOpening}`).expect(200);

    assert.equal(response.body.data.partCount, 3);
  } finally {
    await pool.query(
      `
      UPDATE community_parts
      SET hidden_at = NULL, moderation_reason = NULL, moderated_by = NULL
      WHERE id = $1
      `,
      [stationPartToHide],
    );
  }
});
