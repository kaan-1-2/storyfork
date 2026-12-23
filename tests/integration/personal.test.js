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
import { chapters, choices, demoIds } from '../../database/seeds/content.js';
import { testConfig } from '../helpers/config.js';

const origin = 'http://localhost:5173';
const prefix = '/api/v1';
const schema = `sf09_${randomUUID().replaceAll('-', '')}`;
const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

let basePool;
let pool;
let app;
let mira;
let rowan;
let miraToken;
let rowanToken;

before(async () => {
  loadEnvironment();
  const url = assertSafeTestDatabase();
  basePool = createPool(url);
  await basePool.query(`CREATE SCHEMA "${schema}"`);
  pool = createPool(url, { options: `-c search_path=${schema},public` });
  await migrate(pool);
  await seedDemo(pool, credentials);
  app = createApp({
    pool,
    config: testConfig(),
    authOptions: {
      schemaName: schema,
      limits: {
        session: { limit: 500, windowMs: 60000 },
        register: { limit: 100, windowMs: 60000 },
        login: { limit: 100, windowMs: 60000 },
      },
    },
  });
  mira = request.agent(app);
  rowan = request.agent(app);
  miraToken = await login(mira, 'mira@example.test');
  rowanToken = await login(rowan, 'rowan@example.test');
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

async function login(agent, email) {
  const session = await agent.get(`${prefix}/auth/session`).expect(200);
  const response = await agent
    .post(`${prefix}/auth/login`)
    .set('Origin', origin)
    .set('X-CSRF-Token', session.body.data.csrfToken)
    .send({ email, password: credentials.memberPassword })
    .expect(200);
  return response.body.data.csrfToken;
}

function write(agent, token, method, path, body) {
  const call = agent[method](`${prefix}${path}`).set('Origin', origin).set('X-CSRF-Token', token);
  return body === undefined ? call : call.send(body);
}

test('personal routes require a session', async () => {
  await request(app).get(`${prefix}/me/library?section=favorites`).expect(401);
  await request(app).get(`${prefix}/me/contributions`).expect(401);
});

test('favorites are idempotent, visible only to their owner, and validated', async () => {
  const path = `/me/favorites/${demoIds.publishedStory}`;
  const first = await write(mira, miraToken, 'put', path).expect(200);
  assert.deepEqual(first.body.data, { storyId: demoIds.publishedStory, favorited: true });
  await write(mira, miraToken, 'put', path).expect(200);

  const library = await mira.get(`${prefix}/me/library?section=favorites`).expect(200);
  assert.equal(library.body.pagination.total, 1);
  assert.equal(library.body.data[0].id, demoIds.publishedStory);
  assert.ok(library.body.data[0].favoritedAt);

  const other = await rowan.get(`${prefix}/me/library?section=favorites`).expect(200);
  assert.equal(other.body.pagination.total, 0);

  await write(mira, miraToken, 'put', `/me/favorites/${demoIds.draftStory}`).expect(404);
  await write(mira, miraToken, 'put', '/me/favorites/not-a-uuid').expect(400);
  await write(mira, miraToken, 'delete', path).expect(204);
  await write(mira, miraToken, 'delete', path).expect(204);
  const after = await mira.get(`${prefix}/me/library?section=favorites`).expect(200);
  assert.equal(after.body.pagination.total, 0);
});

test('one bookmark per opening follows the latest position and rejects foreign parts', async () => {
  const path = `/me/bookmarks/${demoIds.stationOpening}`;
  await write(mira, miraToken, 'put', path, { partId: null }).expect(200);
  const moved = await write(mira, miraToken, 'put', path, {
    partId: '60000000-0000-4000-8000-000000000001',
  }).expect(200);
  assert.equal(moved.body.data.partId, '60000000-0000-4000-8000-000000000001');

  await write(mira, miraToken, 'put', path, {
    partId: '60000000-0000-4000-8000-000000000005',
  }).expect(400);
  await write(mira, miraToken, 'put', path, { partId: 'x' }).expect(400);

  const library = await mira.get(`${prefix}/me/library?section=bookmarks`).expect(200);
  assert.equal(library.body.pagination.total, 1);
  assert.equal(library.body.data[0].story.id, demoIds.stationOpening);
  assert.equal(library.body.data[0].partUnavailable, false);

  await write(mira, miraToken, 'delete', path).expect(204);
  await mira.get(`${prefix}/me/library?section=unknown`).expect(400);
});

test('contributions list only the signed-in author with permissions', async () => {
  const response = await mira.get(`${prefix}/me/contributions`).expect(200);
  assert.ok(response.body.pagination.total >= 1);
  for (const row of response.body.data) {
    assert.equal(row.part.author.id, demoIds.memberA);
    assert.equal(row.openingAvailable, true);
    assert.equal(typeof row.story.title, 'string');
    assert.equal(row.part.author.email, undefined);
  }
});

test('an ending linked to a community opening invites the reader to continue', async () => {
  const run = (
    await write(rowan, rowanToken, 'post', `/stories/${demoIds.publishedStory}/playthroughs`, {
      clientRequestId: randomUUID(),
    }).expect(201)
  ).body.data;
  // Any route to the unwritten road (an open ending) will do, so walk back from it.
  const route = [];
  for (let target = 28; target !== 0; target = route[0][0]) {
    route.unshift([choices.find((item) => item.target === target).source, target]);
  }
  let current = run;
  for (const [source, target] of route) {
    const choice = choices.find((item) => item.source === source && item.target === target);
    current = (
      await write(rowan, rowanToken, 'post', `/playthroughs/${run.id}/choices`, {
        choiceId: choice.id,
        expectedStep: current.step,
        clientRequestId: randomUUID(),
      }).expect(200)
    ).body.data;
  }
  assert.equal(current.status, 'completed');
  assert.equal(current.currentChapter.id, chapters[28].id);
  assert.deepEqual(current.continuation, {
    communityStoryId: demoIds.roadOpening,
    title: 'The Unwritten Road',
  });

  const opening = await request(app).get(`${prefix}/community-stories/${demoIds.roadOpening}`);
  assert.equal(opening.body.data.sourceStory.id, demoIds.publishedStory);
  assert.equal(opening.body.data.sourceStory.endingTitle, 'The Unwritten Road');
});
