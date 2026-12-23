import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import request from 'supertest';
import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { migrate } from '../../database/migrate.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { demoIds } from '../../database/seeds/content.js';
import { testConfig } from '../helpers/config.js';
import { createApiClient } from '../../frontend/src/api/client.js';
import { createPersonalAreaApi } from '../../frontend/src/api/personal-area.js';

const origin = 'http://localhost:5173',
  prefix = '/api/v1';
const schema = `sf09_${randomUUID().replaceAll('-', '')}`;
const password = randomBytes(18).toString('hex');
const config = testConfig();
const tokens = new Map();
let basePool, pool, app, a, b, admin;
const body =
  'A private verification paragraph follows a traveler through the quiet station. Another writer can continue this story beside the lantern, choosing a new path beyond the river.';

before(async () => {
  loadEnvironment();
  const url = assertSafeTestDatabase();
  basePool = createPool(url);
  await basePool.query(`CREATE SCHEMA "${schema}"`);
  pool = createPool(url, { options: `-c search_path=${schema},public` });
  await migrate(pool);
  await seedDemo(pool, {
    adminEmail: 'admin@example.test',
    adminPassword: password,
    memberPassword: password,
  });
  app = createApp({
    pool,
    config,
    authOptions: {
      schemaName: schema,
      limits: { session: { limit: 2000, windowMs: 60000 }, login: { limit: 100, windowMs: 60000 } },
    },
  });
  a = request.agent(app);
  b = request.agent(app);
  admin = request.agent(app);
  for (const [agent, email] of [
    [a, 'mira@example.test'],
    [b, 'rowan@example.test'],
    [admin, 'admin@example.test'],
  ]) {
    const session = await agent.get(`${prefix}/auth/session`).expect(200);
    const signed = await agent
      .post(`${prefix}/auth/login`)
      .set('Origin', origin)
      .set('X-CSRF-Token', session.body.data.csrfToken)
      .send({ email, password })
      .expect(200);
    tokens.set(agent, signed.body.data.csrfToken);
  }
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

function write(agent, method, path, payload) {
  const operation = agent[method](`${prefix}${path}`)
    .set('Origin', origin)
    .set('X-CSRF-Token', tokens.get(agent));
  return payload === undefined ? operation : operation.send(payload);
}
async function library(agent, section, page = 1, pageSize = 50) {
  const result = await agent
    .get(`${prefix}/me/library`)
    .query({ section, page, pageSize })
    .expect(200);
  assert.equal(result.headers['cache-control'], 'private, no-store');
  return result.body;
}
async function story(title = 'Saved branching story') {
  const created = await write(a, 'post', '/stories', {
    title,
    description: body,
    genre: 'mystery',
  }).expect(201);
  const id = created.body.data.id;
  const chapter = await write(a, 'post', `/stories/${id}/chapters`, {
    title: 'A complete short journey',
    body,
    isEnding: true,
  }).expect(201);
  await write(a, 'patch', `/stories/${id}`, { startChapterId: chapter.body.data.id }).expect(200);
  await write(a, 'post', `/stories/${id}/publish`).expect(200);
  return id;
}
async function opening(title = 'Saved community opening') {
  return (
    await pool.query(
      "INSERT INTO community_starters(author_id,title,description,genre,opening_body,status,published_at) VALUES($1,$2,$3,'mystery',$3,'published',now()) RETURNING id",
      [demoIds.admin, title, body],
    )
  ).rows[0].id;
}
async function part(
  starter,
  author = demoIds.memberA,
  parent = null,
  title = 'A private part title',
) {
  return (
    await pool.query(
      'INSERT INTO community_parts(starter_id,parent_part_id,author_id,title,body,depth) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
      [starter, parent, author, title, body, parent ? 2 : 1],
    )
  ).rows[0].id;
}
async function hide(type, id) {
  await write(admin, 'patch', `/admin/moderation/${type}/${id}`, {
    hidden: true,
    reason: 'Unavailable during personal-area verification.',
  }).expect(200);
}

test('all personal endpoints reject unauthenticated requests before processing input', async () => {
  for (const path of [
    '/me/library?section=favorites',
    '/me/library?section=bookmarks',
    '/me/contributions',
  ])
    await request(app)
      .get(prefix + path)
      .expect(401);
  for (const [method, path] of [
    ['put', `/me/favorites/${demoIds.publishedStory}`],
    ['delete', `/me/favorites/${demoIds.publishedStory}`],
    ['put', `/me/bookmarks/${demoIds.stationOpening}`],
    ['delete', `/me/bookmarks/${demoIds.stationOpening}`],
  ]) {
    const guest = request(app);
    await guest[method](prefix + path).expect(401);
  }
});

test('personal mutations enforce CSRF/origin and reject client-selected ownership without writes', async () => {
  const id = await story();
  await a.put(`${prefix}/me/favorites/${id}`).set('Origin', origin).expect(403);
  await a
    .put(`${prefix}/me/favorites/${id}`)
    .set('Origin', 'https://other.example')
    .set('X-CSRF-Token', tokens.get(a))
    .expect(403);
  await write(a, 'put', `/me/favorites/${id}`, { userId: demoIds.memberB }).expect(400);
  await write(a, 'put', `/me/bookmarks/${demoIds.stationOpening}`, {
    partId: null,
    userId: demoIds.memberB,
  }).expect(400);
  await a.get(`${prefix}/me/library?section=favorites&userId=${demoIds.memberB}`).expect(400);
  await a.get(`${prefix}/me/contributions?authorId=${demoIds.memberB}`).expect(400);
  assert.equal(
    (await pool.query('SELECT count(*)::int AS n FROM favorites WHERE story_id=$1', [id])).rows[0]
      .n,
    0,
  );
});

test('favorite puts/removes are idempotent, isolated and never alter reading statistics', async () => {
  const id = await story();
  const first = await write(a, 'put', `/me/favorites/${id}`).expect(200);
  assert.deepEqual(first.body.data, { storyId: id, favorited: true });
  await Promise.all([
    write(a, 'put', `/me/favorites/${id}`).expect(200),
    write(a, 'put', `/me/favorites/${id}`).expect(200),
  ]);
  const rows = (await library(a, 'favorites')).data.filter((row) => row.id === id);
  assert.equal(rows.length, 1);
  assert.equal(
    (await library(b, 'favorites')).data.some((row) => row.id === id),
    false,
  );
  await write(b, 'delete', `/me/favorites/${id}`).expect(204);
  assert.equal(
    (await library(a, 'favorites')).data.some((row) => row.id === id),
    true,
  );
  const stats = await a.get(`${prefix}/stories/${id}/stats`).expect(200);
  assert.equal(stats.body.data.starts, 0);
  await write(a, 'delete', `/me/favorites/${id}`).expect(204);
  await write(a, 'delete', `/me/favorites/${id}`).expect(204);
  assert.equal(
    (await library(a, 'favorites')).data.some((row) => row.id === id),
    false,
  );
});

test('favorites reject drafts, unknown, hidden and deleted stories without writing', async () => {
  await write(a, 'put', `/me/favorites/${demoIds.draftStory}`).expect(404);
  await write(a, 'put', `/me/favorites/${randomUUID()}`).expect(404);
  for (const state of ['hidden', 'deleted']) {
    const id = await story();
    await write(a, 'put', `/me/favorites/${id}`).expect(200);
    if (state === 'hidden') await hide('story', id);
    else await write(a, 'delete', `/stories/${id}`).expect(204);
    assert.equal(
      (await library(a, 'favorites')).data.some((row) => row.id === id),
      false,
    );
    await write(a, 'put', `/me/favorites/${id}`).expect(404);
    await write(a, 'delete', `/me/favorites/${id}`).expect(204);
    assert.equal(
      (await pool.query('SELECT count(*)::int AS n FROM favorites WHERE story_id=$1', [id])).rows[0]
        .n,
      0,
    );
  }
});

test('bookmarks save opening and exact part, retain repeated-save timestamps, and isolate owners', async () => {
  const id = await opening(),
    child = await part(id);
  const initial = await write(a, 'put', `/me/bookmarks/${id}`, { partId: null }).expect(200);
  assert.equal(initial.body.data.partId, null);
  const saved = await write(a, 'put', `/me/bookmarks/${id}`, { partId: child }).expect(200);
  const again = await write(a, 'put', `/me/bookmarks/${id}`, { partId: child }).expect(200);
  assert.equal(saved.body.data.updatedAt, again.body.data.updatedAt);
  assert.equal(
    (await library(a, 'bookmarks')).data.find((row) => row.story.id === id).partId,
    child,
  );
  assert.equal(
    (await library(b, 'bookmarks')).data.some((row) => row.story.id === id),
    false,
  );
  await write(b, 'delete', `/me/bookmarks/${id}`).expect(204);
  assert.equal(
    (await library(a, 'bookmarks')).data.some((row) => row.story.id === id),
    true,
  );
  await write(a, 'delete', `/me/bookmarks/${id}`).expect(204);
  await write(a, 'delete', `/me/bookmarks/${id}`).expect(204);
});

test('invalid, foreign, hidden or deleted bookmark positions cannot replace the saved opening', async () => {
  const id = await opening(),
    other = await opening(),
    foreign = await part(other),
    hidden = await part(id),
    deleted = await part(id);
  await write(a, 'put', `/me/bookmarks/${id}`, { partId: null }).expect(200);
  await write(a, 'put', `/me/bookmarks/${id}`, { partId: foreign }).expect(400);
  await hide('community-part', hidden);
  await write(a, 'delete', `/community-parts/${deleted}`).expect(204);
  for (const candidate of [hidden, deleted, randomUUID()])
    await write(a, 'put', `/me/bookmarks/${id}`, { partId: candidate }).expect(404);
  for (const payload of [{}, { partId: 'invalid' }, { partId: [] }, { partId: 12 }, null])
    await write(a, 'put', `/me/bookmarks/${id}`, payload).expect(400);
  assert.equal(
    (await library(a, 'bookmarks')).data.find((row) => row.story.id === id).partId,
    null,
  );
});

test('a saved part becoming a placeholder preserves the position without exposing its text', async () => {
  for (const state of ['hidden', 'deleted']) {
    const id = await opening(),
      child = await part(id);
    await write(a, 'put', `/me/bookmarks/${id}`, { partId: child }).expect(200);
    if (state === 'hidden') await hide('community-part', child);
    else await write(a, 'delete', `/community-parts/${child}`).expect(204);
    const entry = (await library(a, 'bookmarks')).data.find((row) => row.story.id === id);
    assert.equal(entry.partUnavailable, true);
    assert.equal(entry.partId, child);
    const path = await a.get(`${prefix}/community-parts/${child}/path`).expect(200);
    assert.equal(path.body.data.parts[0].body, null);
  }
});

test('whole-opening hiding/deletion excludes bookmarks and redacts own contributions', async () => {
  for (const state of ['hidden', 'deleted']) {
    const id = await opening(`Secret ${state} opening title`),
      child = await part(id);
    await write(a, 'put', `/me/bookmarks/${id}`, { partId: child }).expect(200);
    if (state === 'hidden') await hide('community-story', id);
    else await write(admin, 'delete', `/admin/community-stories/${id}`).expect(204);
    assert.equal(
      (await library(a, 'bookmarks')).data.some((row) => row.story.id === id),
      false,
    );
    await write(a, 'put', `/me/bookmarks/${id}`, { partId: null }).expect(404);
    const contributions = await a.get(`${prefix}/me/contributions?pageSize=50`).expect(200);
    const entry = contributions.body.data.find((row) => row.part.id === child);
    assert.equal(entry.openingAvailable, false);
    assert.equal(entry.story.title, null);
    assert.equal(entry.part.title, null);
    assert.equal(entry.part.body, null);
    assert.equal(entry.part.canEdit, false);
    assert.equal(entry.part.canDelete, false);
    assert.equal(entry.part.canContinue, false);
    assert.equal(JSON.stringify(entry).includes('Secret'), false);
    await write(a, 'delete', `/me/bookmarks/${id}`).expect(204);
  }
});

test('contributions return only own parts with authoritative leaf/child/hidden/deleted permissions', async () => {
  const id = await opening(),
    parent = await part(id),
    child = await part(id, demoIds.memberB, parent),
    leaf = await part(id),
    hidden = await part(id),
    deleted = await part(id);
  await hide('community-part', hidden);
  await write(a, 'delete', `/community-parts/${deleted}`).expect(204);
  const result = await a.get(`${prefix}/me/contributions?pageSize=50`).expect(200),
    rows = result.body.data;
  assert.equal(
    rows.every((row) => row.part.author.id === demoIds.memberA),
    true,
  );
  assert.equal(
    rows.some((row) => row.part.id === child),
    false,
  );
  assert.equal(rows.find((row) => row.part.id === parent).part.canEdit, false);
  assert.equal(rows.find((row) => row.part.id === leaf).part.canEdit, true);
  for (const partId of [hidden, deleted]) {
    const p = rows.find((row) => row.part.id === partId).part;
    assert.equal(p.body, null);
    assert.equal(p.title, null);
    assert.equal(p.canEdit, false);
  }
  assert.equal(rows.find((row) => row.part.id === hidden).part.canDelete, true);
  assert.equal(rows.find((row) => row.part.id === deleted).part.canDelete, false);
  await write(b, 'patch', `/community-parts/${leaf}`, {
    title: 'Cannot edit another writer',
  }).expect(404);
});

test('stable pagination has exact totals and no duplicate favorite/bookmark/contribution rows', async () => {
  for (let i = 0; i < 4; i++) {
    await write(b, 'put', `/me/favorites/${await story(`Page story ${i}`)}`).expect(200);
    await write(b, 'put', `/me/bookmarks/${await opening(`Page opening ${i}`)}`, {
      partId: null,
    }).expect(200);
  }
  await pool.query('UPDATE favorites SET created_at=$1 WHERE user_id=$2', [
    '2025-01-01',
    demoIds.memberB,
  ]);
  for (const section of ['favorites', 'bookmarks']) {
    const first = await library(b, section, 1, 2),
      second = await library(b, section, 2, 2);
    const key = (row) => (section === 'favorites' ? row.id : row.story.id);
    assert.equal(new Set([...first.data, ...second.data].map(key)).size, 4);
    assert.equal(first.pagination.total, 4);
    assert.equal(first.pagination.totalPages, 2);
    assert.deepEqual((await library(b, section, 1, 2)).data, first.data);
    assert.equal((await library(b, section, 99, 2)).data.length, 0);
  }
  const one = await a.get(`${prefix}/me/contributions?page=1&pageSize=2`).expect(200),
    two = await a.get(`${prefix}/me/contributions?page=2&pageSize=2`).expect(200);
  assert.equal(new Set([...one.body.data, ...two.body.data].map((row) => row.part.id)).size, 4);
});

test('strict personal query/body validation rejects malformed values and silently ignored owner fields', async () => {
  for (const query of [
    {},
    { section: 'invalid' },
    { section: ['favorites', 'bookmarks'] },
    { section: 'favorites', page: '1.5' },
    { section: 'bookmarks', page: '0' },
    { section: 'favorites', pageSize: '51' },
    { section: 'progress', userId: demoIds.memberB },
  ])
    await a.get(`${prefix}/me/library`).query(query).expect(400);
  await a.get(`${prefix}/me/contributions?pageSize=0`).expect(400);
  await write(a, 'put', '/me/favorites/not-a-uuid').expect(400);
  await write(a, 'delete', `/me/favorites/${randomUUID()}`).expect(204);
  await write(a, 'delete', `/me/bookmarks/${randomUUID()}`).expect(204);
});

test('progress resumes the latest own run and aggregate statistics match SQL across endings and retries', async () => {
  const start = () =>
    write(b, 'post', `/stories/${demoIds.publishedStory}/playthroughs`, {
      clientRequestId: randomUUID(),
    });
  let finalRun;
  for (let route = 0; route < 2; route++) {
    let run = (await start().expect(201)).body.data;
    for (let i = 0; i < 30 && run.status !== 'completed'; i++) {
      const payload = {
        choiceId: run.choices[Math.min(route, run.choices.length - 1)].id,
        expectedStep: run.step,
        clientRequestId: randomUUID(),
      };
      const response = await write(b, 'post', `/playthroughs/${run.id}/choices`, payload).expect(
        200,
      );
      await write(b, 'post', `/playthroughs/${run.id}/choices`, payload).expect(200);
      run = response.body.data;
    }
    assert.equal(run.status, 'completed');
    finalRun = run;
  }
  const latest = (await library(b, 'progress')).data.find(
    (row) => row.story.id === demoIds.publishedStory,
  );
  assert.equal(latest.playthroughId, finalRun.id);
  assert.equal(latest.status, 'completed');
  assert.equal(
    (await library(a, 'progress')).data.some((row) => row.story.id === demoIds.publishedStory),
    false,
  );
  const stats = (await a.get(`${prefix}/stories/${demoIds.publishedStory}/stats`).expect(200)).body
    .data;
  const sql = (
    await pool.query(
      "SELECT count(*)::int starts,count(*) FILTER(WHERE status='completed')::int completions FROM playthroughs WHERE story_id=$1",
      [demoIds.publishedStory],
    )
  ).rows[0];
  assert.equal(stats.starts, sql.starts);
  assert.equal(stats.completions, sql.completions);
  assert.equal(stats.completionRate, 1);
  // The bundled story has many endings; each one is listed, and only the two reached count.
  const endings = await pool.query(
    'SELECT count(*)::int total FROM chapters WHERE story_id=$1 AND is_ending',
    [demoIds.publishedStory],
  );
  assert.equal(stats.endings.length, endings.rows[0].total);
  assert.deepEqual(
    stats.endings.map((e) => e.count).filter((count) => count > 0),
    [1, 1],
  );
  await b.get(`${prefix}/stories/${demoIds.publishedStory}/stats`).expect(404);
  const draft = (await a.get(`${prefix}/stories/${demoIds.draftStory}/stats`).expect(200)).body
    .data;
  assert.equal(draft.starts, 0);
  assert.equal(draft.completionRate, 0);
});

test('frontend adapters retain saved resources and sessions across a real backend process restart', async () => {
  let child,
    baseUrl,
    cookie = '';
  const id = await story(),
    openingId = await opening(),
    partId = await part(openingId);
  async function start() {
    child = fork(new URL('../helpers/auth-server.js', import.meta.url), [], {
      env: {
        ...process.env,
        STORYFORK_TEST_SCHEMA: schema,
        STORYFORK_TEST_SECRET: config.sessionSecret,
      },
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    const [message] = await Promise.race([
      once(child, 'message'),
      once(child, 'exit').then(() => {
        throw new Error('Test server exited before startup.');
      }),
    ]);
    baseUrl = `http://127.0.0.1:${message.port}`;
  }
  async function stop() {
    if (child && child.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
  const client = createApiClient({
    fetchImpl: async (path, options) => {
      const response = await fetch(baseUrl + path, {
        ...options,
        headers: { ...options.headers, Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
      });
      const headers = response.headers.getSetCookie();
      if (headers.length) cookie = headers.at(-1).split(';')[0];
      return response;
    },
  });
  const personal = createPersonalAreaApi(client);
  try {
    await start();
    await client.request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'mira@example.test', password },
    });
    await personal.saveFavorite(id);
    await personal.saveBookmark(openingId, partId);
    await stop();
    await start();
    assert.equal(
      (await personal.listLibrary('favorites', { pageSize: 50 })).data.some((row) => row.id === id),
      true,
    );
    assert.equal(
      (await personal.listLibrary('bookmarks', { pageSize: 50 })).data.find(
        (row) => row.story.id === openingId,
      ).partId,
      partId,
    );
    await personal.removeFavorite(id);
    await personal.removeBookmark(openingId);
    await stop();
    await start();
    assert.equal(
      (await personal.listLibrary('favorites', { pageSize: 50 })).data.some((row) => row.id === id),
      false,
    );
    assert.equal(
      (await personal.listLibrary('bookmarks', { pageSize: 50 })).data.some(
        (row) => row.story.id === openingId,
      ),
      false,
    );
  } finally {
    await stop();
  }
});

test('saves wait for moderation/deletion locks and recheck availability before inserting', async () => {
  const cases = [
    { kind: 'favorite', root: await story() },
    { kind: 'bookmark', root: await opening() },
    { kind: 'part', root: await opening() },
  ];
  for (const scenario of cases) {
    const partId = scenario.kind === 'part' ? await part(scenario.root) : null;
    const client = await pool.connect();
    let operation;
    try {
      await client.query('BEGIN');
      const table = scenario.kind === 'favorite' ? 'stories' : 'community_starters';
      await client.query(`SELECT id FROM ${table} WHERE id=$1 FOR UPDATE`, [scenario.root]);
      let settled = false;
      operation = write(
        a,
        'put',
        `/me/${scenario.kind === 'favorite' ? 'favorites' : 'bookmarks'}/${scenario.root}`,
        scenario.kind === 'favorite' ? undefined : { partId },
      ).then((result) => {
        settled = true;
        return result;
      });
      await new Promise((resolve) => setTimeout(resolve, 60));
      assert.equal(settled, false, 'The save must wait for the root availability lock.');
      if (partId)
        await client.query("UPDATE community_parts SET status='deleted' WHERE id=$1", [partId]);
      else
        await client.query(
          `UPDATE ${table} SET hidden_at=now(),moderation_reason=$2,moderated_by=$3 WHERE id=$1`,
          [scenario.root, 'Locked visibility verification.', demoIds.admin],
        );
      await client.query('COMMIT');
      assert.equal((await operation).status, 404);
      const saved = await pool.query(
        scenario.kind === 'favorite'
          ? 'SELECT count(*)::int n FROM favorites WHERE user_id=$1 AND story_id=$2'
          : 'SELECT count(*)::int n FROM community_bookmarks WHERE user_id=$1 AND starter_id=$2',
        [demoIds.memberA, scenario.root],
      );
      assert.equal(saved.rows[0].n, 0);
    } finally {
      await client.query('ROLLBACK');
      client.release();
      if (operation) await operation;
    }
  }
});

test('an available ending can be bookmarked without allowing a new continuation', async () => {
  const root = await opening(),
    ending = await part(root);
  await write(a, 'patch', `/community-parts/${ending}`, { isEnding: true }).expect(200);
  await write(a, 'put', `/me/bookmarks/${root}`, { partId: ending }).expect(200);
  const saved = (await library(a, 'bookmarks')).data.find((entry) => entry.story.id === root);
  assert.equal(saved.partId, ending);
  assert.equal(saved.partUnavailable, false);
  const path = await a.get(`${prefix}/community-parts/${ending}/path`).expect(200);
  assert.equal(path.body.data.parts[0].canContinue, false);
});
