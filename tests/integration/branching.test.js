import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import request from 'supertest';

import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { migrate } from '../../database/migrate.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { testConfig } from '../helpers/config.js';

const origin = 'http://localhost:5173';
const schema = `sf03_${randomUUID().replaceAll('-', '')}`;

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

const prefix = '/api/v1';

let basePool;
let pool;
let app;
let owner;
let other;
let ownerToken;
let otherToken;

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
  other = request.agent(app);

  ownerToken = await login(owner, 'mira@example.test');
  otherToken = await login(other, 'rowan@example.test');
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

function write(method, path, body, agent = owner, token = ownerToken) {
  const req = agent[method](`${prefix}${path}`).set('Origin', origin).set('X-CSRF-Token', token);

  return body === undefined ? req : req.send(body);
}

async function createStory(title = 'Integration Test Story') {
  const response = await write('post', '/stories', {
    title,
    description: 'A branching story created to verify the authoring API.',
    genre: 'mystery',
    coverKey: null,
  }).expect(201);

  return response.body.data;
}

async function createChapter(storyId, title, isEnding = false) {
  const response = await write('post', `/stories/${storyId}/chapters`, {
    title,
    body: 'This is a complete chapter body used to verify branching story behavior. '.repeat(2),
    isEnding,
  }).expect(201);

  return response.body.data;
}

async function createChoice(chapterId, targetChapterId, position, label = 'Continue') {
  const response = await write('post', `/chapters/${chapterId}/choices`, {
    label,
    targetChapterId,
    position,
  }).expect(201);

  return response.body.data;
}

async function setStart(storyId, chapterId) {
  await write('patch', `/stories/${storyId}`, {
    startChapterId: chapterId,
  }).expect(200);
}

async function editor(storyId) {
  const response = await owner.get(`${prefix}/stories/${storyId}/editor`).expect(200);

  return response.body.data;
}

async function validStory(title) {
  const story = await createStory(title);

  const start = await createChapter(story.id, 'Beginning');
  const endingA = await createChapter(story.id, 'Ending A', true);
  const endingB = await createChapter(story.id, 'Ending B', true);

  await setStart(story.id, start.id);

  const choiceA = await createChoice(start.id, endingA.id, 1, 'First path');

  const choiceB = await createChoice(start.id, endingB.id, 2, 'Second path');

  return {
    story,
    start,
    endingA,
    endingB,
    choiceA,
    choiceB,
  };
}

async function waitForBlockedTransactions(blockerPid, expectedCount) {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    const result = await basePool.query(
      `WITH RECURSIVE blocked(pid) AS (
         SELECT $1::integer

         UNION

         SELECT activity.pid
         FROM pg_stat_activity AS activity
         JOIN blocked
           ON blocked.pid = ANY(pg_blocking_pids(activity.pid))
         WHERE activity.datname = current_database()
       )
       SELECT count(*)::int AS count
       FROM blocked
       WHERE pid <> $1`,
      [blockerPid],
    );

    if (result.rows[0].count >= expectedCount) {
      return;
    }

    await delay(20);
  }

  assert.fail(`Expected ${expectedCount} transaction(s) to wait for the story lock.`);
}

async function runOrderedRace(storyId, firstRequest, secondRequest) {
  const blocker = await pool.connect();

  const pending = [];
  let transactionOpen = false;

  try {
    await blocker.query('BEGIN');
    transactionOpen = true;

    const pidResult = await blocker.query('SELECT pg_backend_pid() AS pid');

    const blockerPid = pidResult.rows[0].pid;

    const locked = await blocker.query('SELECT id FROM stories WHERE id = $1 FOR UPDATE', [
      storyId,
    ]);

    assert.equal(locked.rowCount, 1);

    const first = firstRequest().then(
      (response) => ({ response }),
      (error) => ({ error }),
    );

    pending.push(first);

    await waitForBlockedTransactions(blockerPid, 1);

    const second = secondRequest().then(
      (response) => ({ response }),
      (error) => ({ error }),
    );

    pending.push(second);

    await waitForBlockedTransactions(blockerPid, 2);

    await blocker.query('COMMIT');
    transactionOpen = false;

    const results = await Promise.all(pending);

    for (const result of results) {
      if (result.error) {
        throw result.error;
      }
    }

    return results.map((result) => result.response);
  } finally {
    try {
      if (transactionOpen) {
        await blocker.query('ROLLBACK');
      }
    } finally {
      blocker.release();
      await Promise.allSettled(pending);
    }
  }
}

async function assertPublishedGraph(fixture, expectedChapterIds, expectedChoiceIds) {
  const { story, start } = fixture;

  const storedStory = await pool.query(
    `SELECT status, start_chapter_id, published_at
     FROM stories
     WHERE id = $1`,
    [story.id],
  );

  assert.equal(storedStory.rowCount, 1);
  assert.equal(storedStory.rows[0].status, 'published');
  assert.equal(storedStory.rows[0].start_chapter_id, start.id);
  assert.ok(storedStory.rows[0].published_at);

  const storedChapters = await pool.query(
    `SELECT id, is_ending
     FROM chapters
     WHERE story_id = $1`,
    [story.id],
  );

  assert.deepEqual(
    storedChapters.rows.map((chapter) => chapter.id).sort(),
    [...expectedChapterIds].sort(),
  );

  const storedChoices = await pool.query(
    `SELECT id, chapter_id, target_chapter_id, position
     FROM choices
     WHERE story_id = $1
     ORDER BY position`,
    [story.id],
  );

  assert.deepEqual(
    storedChoices.rows.map((choice) => choice.id),
    expectedChoiceIds,
  );

  const chaptersById = new Map(storedChapters.rows.map((chapter) => [chapter.id, chapter]));

  for (const [index, choice] of storedChoices.rows.entries()) {
    assert.equal(choice.chapter_id, start.id);
    assert.equal(Number(choice.position), index + 1);
    assert.ok(chaptersById.has(choice.target_chapter_id));
    assert.equal(chaptersById.get(choice.target_chapter_id).is_ending, true);
  }

  const graph = await editor(story.id);

  assert.equal(graph.story.status, 'published');
  assert.equal(graph.chapters.length, expectedChapterIds.length);
  assert.equal(graph.choices.length, expectedChoiceIds.length);

  const validation = await write('post', `/stories/${story.id}/validate`).expect(200);

  assert.equal(validation.body.data.valid, true);
  assert.deepEqual(validation.body.data.issues, []);

  await request(app).get(`${prefix}/stories/${story.id}`).expect(200);
}

test('draft creation, ownership, metadata updates and deletion', async () => {
  const story = await createStory();

  assert.equal(story.status, 'draft');

  await request(app).get(`${prefix}/stories/${story.id}`).expect(404);

  await request(app).get(`${prefix}/stories/${story.id}/editor`).expect(401);

  await other.get(`${prefix}/stories/${story.id}/editor`).expect(404);

  await write(
    'patch',
    `/stories/${story.id}`,
    { title: 'Unauthorized update' },
    other,
    otherToken,
  ).expect(404);

  const updated = await write('patch', `/stories/${story.id}`, {
    title: 'Updated Test Story',
  }).expect(200);

  assert.equal(updated.body.data.title, 'Updated Test Story');

  await write('delete', `/stories/${story.id}`).expect(204);
  await write('delete', `/stories/${story.id}`).expect(204);

  await owner.get(`${prefix}/stories/${story.id}/editor`).expect(404);
});

test('invalid graphs return diagnostics and cannot publish', async () => {
  const story = await createStory('Invalid Graph');

  const start = await createChapter(story.id, 'Beginning');

  const response = await write('post', `/stories/${story.id}/validate`).expect(200);

  assert.equal(response.body.data.valid, false);

  const codes = response.body.data.issues.map((issue) => issue.code);

  assert.ok(codes.includes('MISSING_START'));
  assert.ok(codes.includes('NO_ENDING'));

  await setStart(story.id, start.id);

  const publication = await write('post', `/stories/${story.id}/publish`).expect(400);

  assert.ok(publication.body.error.details.length > 0);

  const graph = await editor(story.id);

  assert.equal(graph.story.status, 'draft');
});

test('cycles and unreachable chapters are detected', async () => {
  const story = await createStory('Cyclic Story');

  const a = await createChapter(story.id, 'Chapter A');
  const b = await createChapter(story.id, 'Chapter B');

  await createChapter(story.id, 'Disconnected Ending', true);

  await setStart(story.id, a.id);
  await createChoice(a.id, b.id, 1);
  await createChoice(b.id, a.id, 1);

  const response = await write('post', `/stories/${story.id}/validate`).expect(200);

  const codes = response.body.data.issues.map((issue) => issue.code);

  assert.equal(response.body.data.valid, false);
  assert.ok(codes.includes('CYCLE'));
  assert.ok(codes.includes('UNREACHABLE_CHAPTER'));
  assert.ok(codes.includes('PATH_WITHOUT_ENDING'));
});

test('valid two-ending story publishes and locks graph content', async () => {
  const { story, start, choiceA } = await validStory('Published Integration Story');

  const validation = await write('post', `/stories/${story.id}/validate`).expect(200);

  assert.equal(validation.body.data.valid, true);

  const published = await write('post', `/stories/${story.id}/publish`).expect(200);

  assert.equal(published.body.data.status, 'published');

  await write('post', `/stories/${story.id}/publish`).expect(200);

  const detail = await request(app).get(`${prefix}/stories/${story.id}`).expect(200);

  assert.equal(detail.body.data.id, story.id);
  assert.equal(detail.body.data.chapters, undefined);
  assert.equal(detail.body.data.choices, undefined);

  await write('patch', `/chapters/${start.id}`, {
    title: 'Locked Chapter',
  }).expect(409);

  await write('patch', `/choices/${choiceA.id}`, {
    label: 'Locked Choice',
  }).expect(409);

  await write('patch', `/stories/${story.id}`, {
    startChapterId: null,
  }).expect(409);

  await write('patch', `/stories/${story.id}`, {
    title: 'Updated Published Story',
  }).expect(200);
});

test('choice ordering and chapter deletion preserve graph integrity', async () => {
  const { story, start, endingA, choiceA, choiceB } = await validStory('Choice Ordering Story');

  await write('patch', `/choices/${choiceB.id}`, {
    position: 1,
  }).expect(200);

  let graph = await editor(story.id);

  assert.equal(graph.choices.find((c) => c.id === choiceB.id).position, 1);

  assert.equal(graph.choices.find((c) => c.id === choiceA.id).position, 2);

  await write('delete', `/chapters/${endingA.id}`).expect(204);

  graph = await editor(story.id);

  assert.equal(graph.choices.length, 1);
  assert.equal(graph.choices[0].position, 1);

  await write('delete', `/chapters/${start.id}`).expect(204);

  graph = await editor(story.id);

  assert.equal(graph.story.startChapterId, null);
  assert.equal(graph.choices.length, 0);
});

test('invalid input, foreign targets and nested ownership are rejected', async () => {
  const { story, start, endingA, choiceA } = await validStory('Ownership Story');

  const foreignStory = await createStory('Foreign Story');

  const foreignChapter = await createChapter(foreignStory.id, 'Foreign Ending', true);

  await write('post', `/chapters/${start.id}/choices`, {
    label: 'Foreign target',
    targetChapterId: foreignChapter.id,
    position: 3,
  }).expect(400);

  await write('post', `/chapters/${start.id}/choices`, {
    label: 'Self target',
    targetChapterId: start.id,
    position: 3,
  }).expect(400);

  await write('post', `/chapters/${endingA.id}/choices`, {
    label: 'Invalid ending choice',
    targetChapterId: start.id,
    position: 1,
  }).expect(400);

  await write('patch', `/chapters/${start.id}`, {
    isEnding: true,
  }).expect(400);

  await write(
    'patch',
    `/chapters/${start.id}`,
    { title: 'Unauthorized' },
    other,
    otherToken,
  ).expect(404);

  await write('delete', `/choices/${choiceA.id}`, undefined, other, otherToken).expect(404);

  await write('patch', `/stories/${story.id}`, {
    status: 'published',
  }).expect(400);
});

test('concurrent publication before chapter deletion locks the published graph', async () => {
  const fixture = await validStory('Publication First Story');

  const { story, start, endingA, endingB, choiceA, choiceB } = fixture;

  const secondOwner = request.agent(app);
  const secondToken = await login(secondOwner, 'mira@example.test');

  const [publication, deletion] = await runOrderedRace(
    story.id,
    () => write('post', `/stories/${story.id}/publish`),
    () => write('delete', `/chapters/${endingA.id}`, undefined, secondOwner, secondToken),
  );

  assert.equal(publication.status, 200);
  assert.equal(publication.body.data.status, 'published');

  assert.equal(deletion.status, 409);
  assert.equal(deletion.body.error.code, 'PUBLISHED_CONTENT_LOCKED');

  await assertPublishedGraph(fixture, [start.id, endingA.id, endingB.id], [choiceA.id, choiceB.id]);
});

test('concurrent chapter deletion before publication preserves a valid remaining graph', async () => {
  const fixture = await validStory('Deletion First Story');

  const { story, start, endingA, endingB, choiceB } = fixture;

  const secondOwner = request.agent(app);
  const secondToken = await login(secondOwner, 'mira@example.test');

  const [deletion, publication] = await runOrderedRace(
    story.id,
    () => write('delete', `/chapters/${endingA.id}`),
    () => write('post', `/stories/${story.id}/publish`, undefined, secondOwner, secondToken),
  );

  assert.equal(deletion.status, 204);

  assert.equal(publication.status, 200);
  assert.equal(publication.body.data.status, 'published');

  await assertPublishedGraph(fixture, [start.id, endingB.id], [choiceB.id]);

  const deletedChapter = await pool.query('SELECT id FROM chapters WHERE id = $1', [endingA.id]);

  assert.equal(deletedChapter.rowCount, 0);

  const remainingReferences = await pool.query(
    `SELECT id
     FROM choices
     WHERE chapter_id = $1 OR target_chapter_id = $1`,
    [endingA.id],
  );

  assert.equal(remainingReferences.rowCount, 0);
});

test('public discovery supports filters and excludes unavailable stories', async () => {
  const { story } = await validStory('Unique Discovery Test');

  await write('post', `/stories/${story.id}/publish`).expect(200);

  const response = await request(app)
    .get(`${prefix}/stories`)
    .query({
      q: 'Unique Discovery Test',
      genre: 'mystery',
      sort: 'title',
      page: 1,
      pageSize: 12,
    })
    .expect(200);

  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, story.id);

  await write('delete', `/stories/${story.id}`).expect(204);

  await request(app).get(`${prefix}/stories/${story.id}`).expect(404);
});

test('a bundled story is found by its Turkish title, whatever the accents', async () => {
  for (const q of ['Alacakaranlık', 'alacakaranlik', 'ALACAKARANLIK ÇANI']) {
    const { body } = await request(app).get(`${prefix}/stories`).query({ q }).expect(200);
    assert.deepEqual(
      body.data.map((item) => item.title),
      ['The Bell at Dusk'],
    );
  }
});

test('hidden stories cannot become public through republishing', async () => {
  const { story } = await validStory('Hidden Story Test');

  await write('post', `/stories/${story.id}/publish`).expect(200);

  await pool.query(
    `UPDATE stories
     SET hidden_at = now(),
         moderation_reason = 'Integration test moderation',
         moderated_by = (
           SELECT id FROM users WHERE email = $2
         )
     WHERE id = $1`,
    [story.id, credentials.adminEmail],
  );

  await request(app).get(`${prefix}/stories/${story.id}`).expect(404);

  await write('post', `/stories/${story.id}/publish`).expect(404);

  const graph = await editor(story.id);

  assert.ok(graph.story.hiddenAt);
});

test('invalid publication returns the documented error code', async () => {
  const story = await createStory('Publication Error Test');

  const response = await write('post', `/stories/${story.id}/publish`).expect(400);

  assert.equal(response.body.error.code, 'STORY_NOT_PUBLISHABLE');

  assert.ok(response.body.error.details.length > 0);
});

test('an author can upload, replace and remove a cover picture, and only the author', async () => {
  const story = await createStory('Story With My Own Cover');
  assert.equal(story.coverUrl, null);
  const jpeg = (fill) =>
    Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, fill)]);
  const put = (body, type = 'image/jpeg', agent = owner, token = ownerToken) =>
    write('put', `/stories/${story.id}/cover`, undefined, agent, token)
      .set('Content-Type', type)
      .send(body);

  const saved = await put(jpeg(1)).expect(200);
  const { coverUrl } = saved.body.data;
  assert.match(coverUrl, new RegExp(`^/api/v1/stories/${story.id}/cover\\?v=`));
  const picture = await owner.get(coverUrl).expect(200).expect('Content-Type', 'image/jpeg');
  assert.deepEqual(picture.body, jpeg(1));

  // A draft is private, and nobody else may change its cover.
  await other.get(coverUrl).expect(404);
  await request(app).get(coverUrl).expect(404);
  await put(jpeg(2), 'image/jpeg', other, otherToken).expect(404);
  await write('delete', `/stories/${story.id}/cover`, undefined, other, otherToken).expect(404);
  await request(app).put(`${prefix}/stories/${story.id}/cover`).send(jpeg(2)).expect(401);

  // The declared type is not trusted, and size and kind are limited.
  await put(Buffer.from(`<svg onload="alert(1)">${' '.repeat(300)}</svg>`)).expect(400);
  await put(jpeg(1), 'image/svg+xml').expect(400);
  await put(Buffer.concat([jpeg(1), Buffer.alloc(1024 * 1024)])).expect(413);

  const replaced = await put(jpeg(3)).expect(200);
  assert.notEqual(replaced.body.data.coverUrl, coverUrl);
  const listed = await owner.get(`${prefix}/me/stories?pageSize=50`).expect(200);
  const own = listed.body.data.find((item) => item.id === story.id);
  assert.equal(own.coverUrl, replaced.body.data.coverUrl);

  const removed = await write('delete', `/stories/${story.id}/cover`).expect(200);
  assert.equal(removed.body.data.coverUrl, null);
  await owner.get(coverUrl).expect(404);
});
