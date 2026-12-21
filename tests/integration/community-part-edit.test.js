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

const origin = 'http://localhost:5173';
const schema = `sf07e_${randomUUID().replaceAll('-', '')}`;
const prefix = '/api/v1';

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

let basePool;
let pool;
let app;
let anonymous;
let mira;
let rowan;
let admin;
const tokens = {};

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

  anonymous = request.agent(app);
  mira = request.agent(app);
  rowan = request.agent(app);
  admin = request.agent(app);

  const session = await anonymous.get(`${prefix}/auth/session`).expect(200);

  tokens.anonymous = session.body.data.csrfToken;
  tokens.mira = await login(mira, 'mira@example.test', credentials.memberPassword);
  tokens.rowan = await login(rowan, 'rowan@example.test', credentials.memberPassword);
  tokens.admin = await login(admin, credentials.adminEmail, credentials.adminPassword);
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

async function login(agent, email, password) {
  const session = await agent.get(`${prefix}/auth/session`).expect(200);

  const response = await agent
    .post(`${prefix}/auth/login`)
    .set('Origin', origin)
    .set('X-CSRF-Token', session.body.data.csrfToken)
    .send({ email, password })
    .expect(200);

  return response.body.data.csrfToken;
}

function agentFor(who) {
  return { anonymous, mira, rowan, admin }[who];
}

function send(who, method, path, body) {
  const agent = agentFor(who);
  const pending = agent[method](`${prefix}${path}`)
    .set('Origin', origin)
    .set('X-CSRF-Token', tokens[who]);

  return body === undefined ? pending : pending.send(body);
}

const edit = (who, partId, body) => send(who, 'patch', `/community-parts/${partId}`, body);
const remove = (who, partId) => send(who, 'delete', `/community-parts/${partId}`);
const moderate = (type, id, body) =>
  send('admin', 'patch', `/admin/moderation/${type}/${id}`, body);
const readPath = (who, partId) => agentFor(who).get(`${prefix}/community-parts/${partId}/path`);

function longText(label) {
  return `${label} text written for the SF-07 editing tests. It is long enough to satisfy the minimum length rule.`;
}

function draft(overrides = {}) {
  return {
    parentPartId: null,
    title: 'Original title',
    body: longText('Original body'),
    isEnding: false,
    clientRequestId: randomUUID(),
    ...overrides,
  };
}

async function writePart(who, openingId, overrides = {}) {
  const response = await send(
    who,
    'post',
    `/community-stories/${openingId}/parts`,
    draft(overrides),
  ).expect(201);

  return response.body.data.id;
}

async function insertOpening() {
  const result = await pool.query(
    `
    INSERT INTO community_starters
      (author_id, title, description, genre, opening_body, status, published_at)
    VALUES ($1, 'Editing Test Opening', 'An opening used only by the SF-07 editing tests.',
      'mystery', $2, 'published', now())
    RETURNING id
    `,
    [demoIds.admin, longText('Opening')],
  );

  return result.rows[0].id;
}

async function partRow(id) {
  const result = await pool.query(
    `
    SELECT title, body, is_ending, status, hidden_at, moderated_by,
      updated_at > created_at AS "updatedLater"
    FROM community_parts
    WHERE id = $1
    `,
    [id],
  );

  return result.rows[0];
}

function flags(part) {
  return { canEdit: part.canEdit, canDelete: part.canDelete, canContinue: part.canContinue };
}

test('editing and deleting require a signed-in user and a valid CSRF token', async () => {
  const openingId = await insertOpening();
  const partId = await writePart('mira', openingId);

  const anonymousEdit = await edit('anonymous', partId, { title: 'Changed' }).expect(401);
  const anonymousDelete = await remove('anonymous', partId).expect(401);

  assert.equal(anonymousEdit.body.error.code, 'AUTH_REQUIRED');
  assert.equal(anonymousDelete.body.error.code, 'AUTH_REQUIRED');

  const noTokenEdit = await mira
    .patch(`${prefix}/community-parts/${partId}`)
    .set('Origin', origin)
    .send({ title: 'Changed' })
    .expect(403);
  const noTokenDelete = await mira
    .delete(`${prefix}/community-parts/${partId}`)
    .set('Origin', origin)
    .expect(403);

  assert.equal(noTokenEdit.body.error.code, 'CSRF_INVALID');
  assert.equal(noTokenDelete.body.error.code, 'CSRF_INVALID');

  const row = await partRow(partId);

  assert.equal(row.title, 'Original title');
  assert.equal(row.status, 'published');
});

test('an author edits an own leaf and gets the updated part back', async () => {
  const openingId = await insertOpening();
  const partId = await writePart('mira', openingId);

  const renamed = await edit('mira', partId, { title: '  A better title  ' }).expect(200);

  assert.equal(renamed.body.data.id, partId);
  assert.equal(renamed.body.data.title, 'A better title');
  assert.equal(renamed.body.data.body, longText('Original body'));
  assert.deepEqual(flags(renamed.body.data), { canEdit: true, canDelete: true, canContinue: true });

  const ended = await edit('mira', partId, {
    body: longText('Rewritten body'),
    isEnding: true,
  }).expect(200);

  assert.equal(ended.body.data.body, longText('Rewritten body'));
  assert.equal(ended.body.data.isEnding, true);
  assert.equal(ended.body.data.canContinue, false);

  await edit('mira', partId, { isEnding: false }).expect(200);

  const row = await partRow(partId);

  assert.equal(row.title, 'A better title');
  assert.equal(row.body, longText('Rewritten body'));
  assert.equal(row.is_ending, false);
  assert.equal(row.updatedLater, true);

  const path = await readPath('anonymous', partId).expect(200);

  assert.equal(path.body.data.parts[0].title, 'A better title');
});

test('edit bodies are validated and a part never moves', async () => {
  const openingId = await insertOpening();
  const partId = await writePart('mira', openingId);

  const invalidBodies = [
    {},
    [],
    { parentPartId: null },
    { authorId: demoIds.memberB },
    { depth: 2 },
    { status: 'deleted' },
    { title: '   ' },
    { title: 'x'.repeat(121) },
    { body: 'Too short.' },
    { isEnding: 'yes' },
    { title: 'Valid title', extra: true },
  ];

  for (const body of invalidBodies) {
    const response = await edit('mira', partId, body).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR', JSON.stringify(body));
  }

  await edit('mira', 'not-a-uuid', { title: 'Valid title' }).expect(400);
  await remove('mira', 'not-a-uuid').expect(400);

  assert.equal((await partRow(partId)).title, 'Original title');
});

test('nobody can edit or delete a contribution written by someone else', async () => {
  const openingId = await insertOpening();
  const partId = await writePart('mira', openingId);

  for (const who of ['rowan', 'admin']) {
    const editAttempt = await edit(who, partId, { title: 'Taken over' }).expect(404);
    const deleteAttempt = await remove(who, partId).expect(404);

    assert.equal(editAttempt.body.error.code, 'NOT_FOUND');
    assert.equal(deleteAttempt.body.error.code, 'NOT_FOUND');

    const view = await readPath(who, partId).expect(200);

    assert.deepEqual(flags(view.body.data.parts[0]), {
      canEdit: false,
      canDelete: false,
      canContinue: true,
    });
  }

  const owner = await readPath('mira', partId).expect(200);

  assert.deepEqual(flags(owner.body.data.parts[0]), {
    canEdit: true,
    canDelete: true,
    canContinue: true,
  });

  await edit('mira', randomUUID(), { title: 'Nothing here' }).expect(404);
  await remove('mira', randomUUID()).expect(404);

  const row = await partRow(partId);

  assert.equal(row.title, 'Original title');
  assert.equal(row.status, 'published');
});

test('any child, even a deleted or hidden one, locks editing', async () => {
  const openingId = await insertOpening();
  const withChild = await writePart('mira', openingId);
  const withDeletedChild = await writePart('mira', openingId);
  const withHiddenChild = await writePart('mira', openingId);

  await writePart('rowan', openingId, { parentPartId: withChild });

  const deletedChild = await writePart('rowan', openingId, { parentPartId: withDeletedChild });

  await remove('rowan', deletedChild).expect(204);

  const hiddenChild = await writePart('rowan', openingId, { parentPartId: withHiddenChild });

  await moderate('community-part', hiddenChild, {
    hidden: true,
    reason: 'Hidden by an integration test.',
  }).expect(200);

  for (const partId of [withChild, withDeletedChild, withHiddenChild]) {
    const response = await edit('mira', partId, { title: 'Too late' }).expect(409);

    assert.equal(response.body.error.code, 'PART_LOCKED');
    assert.equal((await partRow(partId)).title, 'Original title');

    const view = await readPath('mira', partId).expect(200);

    assert.equal(view.body.data.parts[0].canEdit, false);
    assert.equal(view.body.data.parts[0].canDelete, true);
  }
});

test('an edit racing the first continuation never changes a part that has a child', async () => {
  const openingId = await insertOpening();

  for (let round = 0; round < 3; round += 1) {
    const leaf = await writePart('mira', openingId, { title: `Leaf ${round}` });

    const [editResult, childResult] = await Promise.all([
      edit('mira', leaf, { title: `Edited in round ${round}` }),
      send('rowan', 'post', `/community-stories/${openingId}/parts`, draft({ parentPartId: leaf })),
    ]);

    assert.equal(childResult.status, 201);

    const row = await partRow(leaf);

    // Either the edit came first and still succeeded, or the child came first and the
    // edit was refused. There is never an edit after the first child exists.
    if (editResult.status === 200) {
      assert.equal(row.title, `Edited in round ${round}`);
    } else {
      assert.equal(editResult.status, 409);
      assert.equal(editResult.body.error.code, 'PART_LOCKED');
      assert.equal(row.title, `Leaf ${round}`);
    }

    await edit('mira', leaf, { title: 'After the child' }).expect(409);
  }
});

test('a part at depth 20 must stay an ending', async () => {
  const openingId = await insertOpening();
  let parentId = null;

  for (let depth = 1; depth <= 19; depth += 1) {
    const result = await pool.query(
      `
      INSERT INTO community_parts (starter_id, parent_part_id, author_id, title, body, depth)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
      `,
      [openingId, parentId, demoIds.memberB, `Level ${depth}`, longText(`Level ${depth}`), depth],
    );

    parentId = result.rows[0].id;
  }

  const last = await writePart('mira', openingId, { parentPartId: parentId, isEnding: true });

  const unended = await edit('mira', last, { isEnding: false }).expect(400);

  assert.equal(unended.body.error.code, 'MAX_DEPTH_REACHED');

  const renamed = await edit('mira', last, { title: 'Renamed last level' }).expect(200);

  assert.equal(renamed.body.data.isEnding, true);
  assert.equal(renamed.body.data.depth, 20);
});

test('deleting keeps descendants readable, and repeating it is safe', async () => {
  const openingId = await insertOpening();
  const first = await writePart('mira', openingId, { title: 'First' });
  const middle = await writePart('rowan', openingId, { parentPartId: first, title: 'Middle' });
  const last = await writePart('mira', openingId, { parentPartId: middle, title: 'Last' });

  await remove('rowan', middle).expect(204);
  await remove('rowan', middle).expect(204);

  assert.equal((await partRow(middle)).status, 'deleted');
  assert.equal((await partRow(first)).status, 'published');
  assert.equal((await partRow(last)).status, 'published');

  const path = await readPath('anonymous', last).expect(200);
  const [firstPart, placeholder, lastPart] = path.body.data.parts;

  assert.equal(firstPart.title, 'First');
  assert.equal(placeholder.status, 'deleted');
  assert.equal(placeholder.title, null);
  assert.equal(placeholder.body, null);
  assert.equal(lastPart.title, 'Last');
  assert.equal(JSON.stringify(path.body).includes(longText('Original body')), true);
  assert.equal(JSON.stringify(path.body).includes('"Middle"'), false);

  const ownView = await readPath('rowan', middle).expect(200);

  assert.deepEqual(flags(ownView.body.data.parts[1]), {
    canEdit: false,
    canDelete: false,
    canContinue: false,
  });

  await edit('rowan', middle, { title: 'Back again' }).expect(404);

  const underDeleted = await send(
    'mira',
    'post',
    `/community-stories/${openingId}/parts`,
    draft({ parentPartId: middle }),
  ).expect(404);

  assert.equal(underDeleted.body.error.code, 'NOT_FOUND');
});

test('an author may delete an own hidden part, and moderation cannot restore it', async () => {
  const openingId = await insertOpening();
  const hiddenPart = await writePart('rowan', openingId, { title: 'Rowan wrote this' });
  const child = await writePart('mira', openingId, { parentPartId: hiddenPart, title: 'Child' });

  await moderate('community-part', hiddenPart, {
    hidden: true,
    reason: 'Hidden by an integration test.',
  }).expect(200);

  const ownView = await readPath('rowan', hiddenPart).expect(200);

  assert.equal(ownView.body.data.parts[0].status, 'hidden');
  assert.deepEqual(flags(ownView.body.data.parts[0]), {
    canEdit: false,
    canDelete: true,
    canContinue: false,
  });

  await edit('rowan', hiddenPart, { title: 'Sneaky edit' }).expect(404);
  await remove('rowan', hiddenPart).expect(204);

  const row = await partRow(hiddenPart);

  assert.equal(row.status, 'deleted');
  assert.notEqual(row.hidden_at, null);
  assert.equal(row.moderated_by, demoIds.admin);

  const unhide = await moderate('community-part', hiddenPart, { hidden: false }).expect(404);

  assert.equal(unhide.body.error.code, 'NOT_FOUND');

  const childPath = await readPath('anonymous', child).expect(200);

  assert.equal(childPath.body.data.parts[0].status, 'deleted');
  assert.equal(childPath.body.data.parts[1].title, 'Child');
});

test('moderation hides text through the real admin flow while descendants stay readable', async () => {
  const openingId = await insertOpening();
  const first = await writePart('mira', openingId, { title: 'First' });
  const secretTitle = 'A title only moderators may know';
  const middle = await writePart('rowan', openingId, { parentPartId: first, title: secretTitle });
  const last = await writePart('mira', openingId, { parentPartId: middle, title: 'Last' });

  await moderate('community-part', middle, {
    hidden: true,
    reason: 'Hidden by an integration test.',
  }).expect(200);

  const hiddenPath = await readPath('anonymous', last).expect(200);

  assert.equal(hiddenPath.body.data.parts[1].status, 'hidden');
  assert.equal(hiddenPath.body.data.parts[1].title, null);
  assert.equal(hiddenPath.body.data.parts[2].title, 'Last');
  assert.equal(JSON.stringify(hiddenPath.body).includes(secretTitle), false);

  await moderate('community-part', middle, { hidden: false }).expect(200);

  const restored = await readPath('anonymous', last).expect(200);

  assert.equal(restored.body.data.parts[1].title, secretTitle);

  await moderate('community-story', openingId, {
    hidden: true,
    reason: 'Hidden by an integration test.',
  }).expect(200);

  await readPath('anonymous', last).expect(404);
  await anonymous.get(`${prefix}/community-stories/${openingId}/parts`).expect(404);
  await edit('mira', last, { title: 'Hidden story edit' }).expect(404);
  await remove('mira', last).expect(404);

  await moderate('community-story', openingId, { hidden: false }).expect(200);

  await readPath('anonymous', last).expect(200);
  assert.equal((await partRow(last)).status, 'published');
});
