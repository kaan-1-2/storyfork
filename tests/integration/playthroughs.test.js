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
import { bundledStories } from '../../database/seeds/stories.js';
import { testConfig } from '../helpers/config.js';

const origin = 'http://localhost:5173';
const prefix = '/api/v1';
const schema = `sf05_${randomUUID().replaceAll('-', '')}`;

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

let basePool;
let pool;
let app;
let owner;
let reader;
let secondReader;
let ownerToken;
let readerToken;
let secondToken;
let storyId;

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
    authOptions: {
      schemaName: schema,
      limits: {
        session: { limit: 500, windowMs: 60000 },
        register: { limit: 100, windowMs: 60000 },
        login: { limit: 100, windowMs: 60000 },
      },
    },
  });

  owner = request.agent(app);
  reader = request.agent(app);
  secondReader = request.agent(app);

  ownerToken = await login(owner, 'mira@example.test');
  readerToken = await login(reader, 'rowan@example.test');
  secondToken = await login(secondReader, 'rowan@example.test');

  storyId = demoIds.publishedStory;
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
    .send({
      email,
      password: credentials.memberPassword,
    })
    .expect(200);

  return response.body.data.csrfToken;
}

function post(path, body, agent = reader, token = readerToken) {
  return agent.post(`${prefix}${path}`).set('Origin', origin).set('X-CSRF-Token', token).send(body);
}

function start(clientRequestId = randomUUID()) {
  return post(`/stories/${storyId}/playthroughs`, {
    clientRequestId,
  });
}

async function createRun() {
  const response = await start().expect(201);
  return response.body.data;
}

function choiceBody(run, choiceId = run.choices[0].id) {
  return {
    choiceId,
    expectedStep: run.step,
    clientRequestId: randomUUID(),
  };
}

async function completeRun(run) {
  let current = run;

  for (let i = 0; i < 30; i += 1) {
    if (current.status === 'completed') return current;

    const response = await post(`/playthroughs/${current.id}/choices`, choiceBody(current)).expect(
      200,
    );

    current = response.body.data;
  }

  assert.fail('The story did not reach an ending.');
}

async function statistics() {
  const response = await owner.get(`${prefix}/stories/${storyId}/stats`).expect(200);

  return response.body.data;
}

test('protected reading endpoints require authentication', async () => {
  await request(app)
    .post(`${prefix}/stories/${storyId}/playthroughs`)
    .send({ clientRequestId: randomUUID() })
    .expect(401);

  await request(app).get(`${prefix}/playthroughs/${randomUUID()}`).expect(401);

  await request(app).get(`${prefix}/me/library?section=progress`).expect(401);

  await request(app).get(`${prefix}/stories/${storyId}/stats`).expect(401);
});

test('start creates a valid playthrough without exposing targets', async () => {
  const run = await createRun();

  assert.equal(run.storyId, storyId);
  assert.equal(run.step, 0);
  assert.equal(run.status, 'active');
  assert.equal(run.endingChapterId, null);
  assert.equal(run.completedAt, null);
  assert.deepEqual(run.history, []);
  assert.ok(run.currentChapter.body);
  assert.ok(run.choices.length > 0);

  for (const choice of run.choices) {
    assert.deepEqual(Object.keys(choice).sort(), ['id', 'label', 'position']);
  }
});

test('start retries replay the original resource exactly once', async () => {
  const key = randomUUID();

  const first = await start(key).expect(201);
  const second = await start(key).expect(201);

  assert.deepEqual(first.body, second.body);

  const result = await pool.query('SELECT id FROM playthroughs WHERE id = $1', [
    first.body.data.id,
  ]);

  assert.equal(result.rowCount, 1);

  const records = await pool.query(
    'SELECT id FROM idempotency_requests WHERE client_request_id = $1',
    [key],
  );

  assert.equal(records.rowCount, 1);
});

test('concurrent identical starts create one playthrough', async () => {
  const key = randomUUID();
  const beforeStats = await statistics();

  const [first, second] = await Promise.all([
    start(key),
    post(`/stories/${storyId}/playthroughs`, { clientRequestId: key }, secondReader, secondToken),
  ]);

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.deepEqual(first.body, second.body);

  const afterStats = await statistics();

  assert.equal(afterStats.starts, beforeStats.starts + 1);
});

test('playthrough ownership is enforced', async () => {
  const run = await createRun();

  await owner.get(`${prefix}/playthroughs/${run.id}`).expect(404);

  await post(`/playthroughs/${run.id}/choices`, choiceBody(run), owner, ownerToken).expect(404);

  const response = await reader.get(`${prefix}/playthroughs/${run.id}`).expect(200);

  assert.deepEqual(response.body.data, run);
});

test('invalid payloads and choices are rejected without changing progress', async () => {
  const run = await createRun();

  await post(`/stories/${storyId}/playthroughs`, {
    clientRequestId: 'invalid',
  }).expect(400);

  await post(`/stories/${storyId}/playthroughs`, {
    clientRequestId: randomUUID(),
    userId: randomUUID(),
  }).expect(400);

  await post(`/playthroughs/${run.id}/choices`, {
    ...choiceBody(run),
    expectedStep: -1,
  }).expect(400);

  await post(`/playthroughs/${run.id}/choices`, choiceBody(run, randomUUID())).expect(400);

  const response = await reader.get(`${prefix}/playthroughs/${run.id}`).expect(200);

  assert.deepEqual(response.body.data, run);
});

test('choice transitions persist history and replay safely', async () => {
  const run = await createRun();
  const body = choiceBody(run);

  const first = await post(`/playthroughs/${run.id}/choices`, body).expect(200);

  const replay = await post(`/playthroughs/${run.id}/choices`, body).expect(200);

  assert.deepEqual(first.body, replay.body);

  const updated = first.body.data;

  assert.equal(updated.step, 1);
  assert.equal(updated.history.length, 1);
  assert.equal(updated.history[0].step, 1);
  assert.equal(updated.history[0].choiceId, body.choiceId);
  assert.equal(updated.history[0].chapterId, run.currentChapter.id);

  const resumed = await reader.get(`${prefix}/playthroughs/${run.id}`).expect(200);

  assert.deepEqual(resumed.body.data, updated);

  const rows = await pool.query('SELECT step FROM playthrough_choices WHERE playthrough_id = $1', [
    run.id,
  ]);

  assert.equal(rows.rowCount, 1);
});

test('reusing a request ID with different data returns a conflict', async () => {
  const run = await createRun();
  const body = choiceBody(run);

  await post(`/playthroughs/${run.id}/choices`, body).expect(200);

  const response = await post(`/playthroughs/${run.id}/choices`, {
    ...body,
    expectedStep: body.expectedStep + 1,
  }).expect(409);

  assert.equal(response.body.error.code, 'IDEMPOTENCY_CONFLICT');
});

test('concurrent different choices accept only one transition', async () => {
  const run = await createRun();

  const responses = await Promise.all([
    post(`/playthroughs/${run.id}/choices`, choiceBody(run)),
    post(`/playthroughs/${run.id}/choices`, choiceBody(run), secondReader, secondToken),
  ]);

  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);

  const failure = responses.find((response) => response.status === 409);

  assert.ok(['STALE_STEP', 'PLAYTHROUGH_COMPLETE'].includes(failure.body.error.code));

  const resumed = await reader.get(`${prefix}/playthroughs/${run.id}`).expect(200);

  assert.equal(resumed.body.data.step, 1);
  assert.equal(resumed.body.data.history.length, 1);

  const rows = await pool.query('SELECT step FROM playthrough_choices WHERE playthrough_id = $1', [
    run.id,
  ]);

  assert.equal(rows.rowCount, 1);
});

test('completion is counted once and final requests remain replayable', async () => {
  const beforeStats = await statistics();
  let run = await createRun();

  let finalBody;
  let finalResponse;

  for (let i = 0; i < 30; i += 1) {
    if (run.status === 'completed') break;

    finalBody = choiceBody(run);

    finalResponse = await post(`/playthroughs/${run.id}/choices`, finalBody).expect(200);

    run = finalResponse.body.data;
  }

  assert.equal(run.status, 'completed');
  assert.equal(run.currentChapter.isEnding, true);
  assert.equal(run.endingChapterId, run.currentChapter.id);
  assert.ok(run.completedAt);
  assert.deepEqual(run.choices, []);

  const replay = await post(`/playthroughs/${run.id}/choices`, finalBody).expect(200);

  assert.deepEqual(replay.body, finalResponse.body);

  const rejected = await post(`/playthroughs/${run.id}/choices`, {
    ...finalBody,
    expectedStep: run.step,
    clientRequestId: randomUUID(),
  }).expect(409);

  assert.equal(rejected.body.error.code, 'PLAYTHROUGH_COMPLETE');

  const afterStats = await statistics();

  assert.equal(afterStats.starts, beforeStats.starts + 1);
  assert.equal(afterStats.completions, beforeStats.completions + 1);

  assert.equal(afterStats.completionRate, afterStats.completions / afterStats.starts);

  assert.equal(
    afterStats.endings.reduce((total, ending) => total + ending.count, 0),
    afterStats.completions,
  );
});

test('restart creates a new run and library returns the latest run', async () => {
  const first = await createRun();
  await completeRun(first);

  const second = await createRun();

  assert.notEqual(first.id, second.id);
  assert.equal(second.step, 0);

  const response = await reader
    .get(`${prefix}/me/library?section=progress&page=1&pageSize=12`)
    .expect(200);

  const entries = response.body.data.filter((entry) => entry.story.id === storyId);

  assert.equal(entries.length, 1);
  assert.equal(entries[0].playthroughId, second.id);
  assert.equal(entries[0].status, 'active');

  const other = await owner.get(`${prefix}/me/library?section=progress`).expect(200);

  assert.equal(other.body.data.length, 0);

  const empty = await reader.get(`${prefix}/me/library?section=progress&page=999`).expect(200);

  assert.deepEqual(empty.body.data, []);

  await reader.get(`${prefix}/me/library?section=progress&page=0`).expect(400);
});

test('statistics are restricted to the story owner', async () => {
  await reader.get(`${prefix}/stories/${storyId}/stats`).expect(404);

  const stats = await statistics();

  assert.equal(stats.storyId, storyId);
  assert.ok(stats.starts >= stats.completions);
  assert.ok(stats.completionRate >= 0);
  assert.ok(stats.completionRate <= 1);

  assert.deepEqual(Object.keys(stats).sort(), [
    'completionRate',
    'completions',
    'endings',
    'starts',
    'storyId',
  ]);
});

test('hidden stories block reading, replays and library access', async () => {
  const key = randomUUID();
  const response = await start(key).expect(201);
  const run = response.body.data;

  await pool.query(
    `
    UPDATE stories
    SET hidden_at = now(),
        moderation_reason = 'Integration test moderation',
        moderated_by = (
          SELECT id FROM users WHERE role = 'admin' LIMIT 1
        )
    WHERE id = $1
    `,
    [storyId],
  );

  try {
    await start(key).expect(404);
    await start().expect(404);

    await reader.get(`${prefix}/playthroughs/${run.id}`).expect(404);

    await post(`/playthroughs/${run.id}/choices`, choiceBody(run)).expect(404);

    const library = await reader.get(`${prefix}/me/library?section=progress`).expect(200);

    assert.ok(library.body.data.every((entry) => entry.story.id !== storyId));
  } finally {
    await pool.query(
      `
      UPDATE stories
      SET hidden_at = NULL,
          moderation_reason = NULL,
          moderated_by = NULL
      WHERE id = $1
      `,
      [storyId],
    );
  }
});

test('the fate map shows one reader the way without giving away the rest', async () => {
  const run = await createRun();
  const getMap = (agent = reader) => agent.get(`${prefix}/playthroughs/${run.id}/map`);

  await request(app).get(`${prefix}/playthroughs/${run.id}/map`).expect(401);
  await getMap(owner).expect(404);
  await reader.get(`${prefix}/playthroughs/not-an-id/map`).expect(400);

  const next = (await post(`/playthroughs/${run.id}/choices`, choiceBody(run)).expect(200)).body
    .data;
  const { data: map } = (await getMap().expect(200)).body;

  assert.equal(map.currentChapterId, next.currentChapter.id);
  const taken = map.edges.filter((edge) => edge.taken);
  assert.deepEqual(
    taken.map((edge) => edge.id),
    [run.choices[0].id],
  );
  assert.equal(map.nodes.filter((node) => node.visited).length, 2);
  for (const node of map.nodes) assert.equal(node.title === null, !node.known);
  const known = new Set(map.nodes.filter((node) => node.known).map((node) => node.id));
  for (const edge of map.edges) assert.equal(edge.label === null, !known.has(edge.from));
});

test('path shares count each reader once and need at least five of them', async () => {
  const run = await createRun();
  await post(`/playthroughs/${run.id}/choices`, choiceBody(run)).expect(200);
  const share = async () => {
    const response = await reader.get(`${prefix}/playthroughs/${run.id}/map`).expect(200);
    return response.body.data.edges.find((edge) => edge.id === run.choices[0].id).share;
  };
  assert.equal(await share(), null);

  const others = Array.from({ length: 4 }, () => randomUUID());
  try {
    for (const [index, id] of others.entries()) {
      await pool.query(
        `INSERT INTO users (id, email, display_name, password_hash)
         SELECT $1, $2, 'Reader', password_hash FROM users WHERE id = $3`,
        [id, `${id}@example.test`, demoIds.memberB],
      );
      // The first of them reads twice, which must not weigh more.
      for (let count = 0; count < (index === 0 ? 2 : 1); count += 1) {
        const inserted = await pool.query(
          `INSERT INTO playthroughs (user_id, story_id, current_chapter_id)
           SELECT $1, $2, start_chapter_id FROM stories WHERE id = $2 RETURNING id`,
          [id, storyId],
        );
        await pool.query(
          `INSERT INTO playthrough_choices (playthrough_id, step, choice_id, reached_chapter_id)
           SELECT $1, 1, id, target_chapter_id FROM choices WHERE id = $2`,
          [inserted.rows[0].id, run.choices[1].id],
        );
      }
    }
    assert.equal(await share(), 20);
  } finally {
    await pool.query(
      'DELETE FROM playthrough_choices USING playthroughs p WHERE p.id = playthrough_id AND p.user_id = ANY($1)',
      [others],
    );
    await pool.query('DELETE FROM playthroughs WHERE user_id = ANY($1)', [others]);
    await pool.query('DELETE FROM users WHERE id = ANY($1)', [others]);
  }
});

test('a new release of a story leaves earlier journeys as they were', async () => {
  const run = await createRun();
  const [choice] = run.choices;
  const { rows } = await pool.query('SELECT target_chapter_id FROM choices WHERE id = $1', [
    choice.id,
  ]);
  const newTarget = rows[0].target_chapter_id;
  // The release before this one, in which the same choice led to another chapter.
  const older = await pool.query(
    `SELECT id FROM chapters
     WHERE story_id = $1 AND NOT is_ending AND id <> $2
       AND id NOT IN (SELECT target_chapter_id FROM choices WHERE chapter_id = $2)
     ORDER BY id LIMIT 1`,
    [storyId, run.currentChapter.id],
  );
  const oldTarget = older.rows[0].id;
  await pool.query('UPDATE choices SET target_chapter_id = $2 WHERE id = $1', [
    choice.id,
    oldTarget,
  ]);
  const before = (await post(`/playthroughs/${run.id}/choices`, choiceBody(run)).expect(200)).body
    .data;
  assert.equal(before.currentChapter.id, oldTarget);

  await seedDemo(pool, credentials);

  const after = (await reader.get(`${prefix}/playthroughs/${run.id}`).expect(200)).body.data;
  assert.deepEqual(after, before);
  const edgeOf = async (id) => {
    const { body } = await reader.get(`${prefix}/playthroughs/${id}/map`).expect(200);
    return body.data.edges.find((edge) => edge.id === choice.id);
  };
  assert.equal((await edgeOf(run.id)).to, oldTarget);

  const next = await createRun();
  assert.equal((await edgeOf(next.id)).to, newTarget);
  const moved = (await post(`/playthroughs/${next.id}/choices`, choiceBody(next)).expect(200)).body
    .data;
  assert.equal(moved.currentChapter.id, newTarget);
});

test('every ending of every bundled story can be reached through the API', async (t) => {
  let endings = 0;
  let submitted = 0;
  for (const story of bundledStories) {
    // The shortest way to each chapter, as a list of choices.
    const routes = new Map([[0, []]]);
    for (const [source, route] of routes) {
      for (const choice of story.choices)
        if (choice.source === source && !routes.has(choice.target))
          routes.set(choice.target, [...route, choice]);
    }
    for (const [index, chapter] of story.chapters.entries()) {
      if (!chapter.isEnding) continue;
      let run = (
        await post(`/stories/${story.id}/playthroughs`, { clientRequestId: randomUUID() }).expect(
          201,
        )
      ).body.data;
      for (const choice of routes.get(index)) {
        assert.equal(run.status, 'active');
        run = (
          await post(`/playthroughs/${run.id}/choices`, choiceBody(run, choice.id)).expect(200)
        ).body.data;
        submitted += 1;
      }
      assert.equal(run.status, 'completed', `${story.title}: ${chapter.title}`);
      assert.equal(run.endingChapterId, chapter.id);
      assert.ok(run.history.length >= 15);
      endings += 1;
    }
  }
  t.diagnostic(`${endings} endings reached with ${submitted} choices`);
  assert.equal(endings, 37);
});
