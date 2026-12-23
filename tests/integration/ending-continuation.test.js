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
let rowan;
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
  rowan = request.agent(app);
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
  let lastRequest;
  const send = () =>
    write(rowan, rowanToken, 'post', `/playthroughs/${run.id}/choices`, lastRequest).expect(200);
  for (const [source, target] of route) {
    const choice = choices.find((item) => item.source === source && item.target === target);
    lastRequest = {
      choiceId: choice.id,
      expectedStep: current.step,
      clientRequestId: randomUUID(),
    };
    current = (await send()).body.data;
  }
  assert.equal(current.status, 'completed');
  assert.equal(current.currentChapter.id, chapters[28].id);
  assert.deepEqual(current.continuation, {
    communityStoryId: demoIds.roadOpening,
    title: 'The Unwritten Road',
  });

  // A repeated request gets the same answer, but never a link to a story hidden since then.
  assert.deepEqual((await send()).body.data, current);
  await pool.query(
    `UPDATE community_starters
     SET hidden_at = now(), moderation_reason = 'Test reason', moderated_by = $2
     WHERE id = $1`,
    [demoIds.roadOpening, demoIds.admin],
  );
  assert.deepEqual((await send()).body.data, { ...current, continuation: null });
  await pool.query(
    `UPDATE community_starters
     SET hidden_at = NULL, moderation_reason = NULL, moderated_by = NULL
     WHERE id = $1`,
    [demoIds.roadOpening],
  );

  const opening = await request(app).get(`${prefix}/community-stories/${demoIds.roadOpening}`);
  assert.equal(opening.body.data.sourceStory.id, demoIds.publishedStory);
  assert.equal(opening.body.data.sourceStory.endingTitle, 'The Unwritten Road');
});
