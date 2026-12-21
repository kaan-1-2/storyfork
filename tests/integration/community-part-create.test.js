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
const schema = `sf07c_${randomUUID().replaceAll('-', '')}`;
const prefix = '/api/v1';

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

const footbridge = '60000000-0000-4000-8000-000000000005';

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

function write(who, openingId, body) {
  const agent = { anonymous, mira, rowan, admin }[who];

  return agent
    .post(`${prefix}/community-stories/${openingId}/parts`)
    .set('Origin', origin)
    .set('X-CSRF-Token', tokens[who])
    .send(body);
}

function longText(label) {
  return `${label} text written for the SF-07 writing tests. It is long enough to satisfy the minimum length rule.`;
}

function draft(overrides = {}) {
  return {
    parentPartId: null,
    title: 'A New Continuation',
    body: longText('A new continuation'),
    isEnding: false,
    clientRequestId: randomUUID(),
    ...overrides,
  };
}

async function insertOpening({ status = 'published' } = {}) {
  const result = await pool.query(
    `
    INSERT INTO community_starters
      (author_id, title, description, genre, opening_body, status, published_at)
    VALUES ($1, 'Writing Test Opening', 'An opening used only by the SF-07 writing tests.',
      'mystery', $2, $3::varchar, CASE WHEN $3::varchar = 'published' THEN now() END)
    RETURNING id
    `,
    [demoIds.admin, longText('Opening'), status],
  );

  return result.rows[0].id;
}

async function countParts(openingId) {
  const result = await pool.query(
    'SELECT COUNT(*)::int AS total FROM community_parts WHERE starter_id = $1',
    [openingId],
  );

  return result.rows[0].total;
}

async function partRow(id) {
  const result = await pool.query(
    'SELECT starter_id, parent_part_id, author_id, depth, is_ending, status FROM community_parts WHERE id = $1',
    [id],
  );

  return result.rows[0];
}

async function setPartState(id, state) {
  if (state === 'hidden') {
    await pool.query(
      `
      UPDATE community_parts
      SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
      WHERE id = $1
      `,
      [id, demoIds.admin],
    );
  } else {
    await pool.query("UPDATE community_parts SET status = 'deleted' WHERE id = $1", [id]);
  }
}

test('only signed-in users with a valid CSRF token can write', async () => {
  const openingId = await insertOpening();

  const anonymousWrite = await write('anonymous', openingId, draft()).expect(401);

  assert.equal(anonymousWrite.body.error.code, 'AUTH_REQUIRED');

  const missingToken = await mira
    .post(`${prefix}/community-stories/${openingId}/parts`)
    .set('Origin', origin)
    .send(draft())
    .expect(403);

  assert.equal(missingToken.body.error.code, 'CSRF_INVALID');

  const foreignOrigin = await mira
    .post(`${prefix}/community-stories/${openingId}/parts`)
    .set('Origin', 'http://attacker.example')
    .set('X-CSRF-Token', tokens.mira)
    .send(draft())
    .expect(403);

  assert.equal(foreignOrigin.body.error.code, 'CSRF_INVALID');
  assert.equal(await countParts(openingId), 0);
});

test('the body is validated and client-controlled fields are rejected', async () => {
  const openingId = await insertOpening();
  const withoutParent = draft();
  const withoutKey = draft();

  delete withoutParent.parentPartId;
  delete withoutKey.clientRequestId;

  const invalidBodies = [
    {},
    [],
    withoutParent,
    withoutKey,
    draft({ authorId: demoIds.memberB }),
    draft({ depth: 1 }),
    draft({ status: 'published' }),
    draft({ title: '   ' }),
    draft({ title: 'x'.repeat(121) }),
    draft({ title: 42 }),
    draft({ title: 'Null\u0000byte' }),
    draft({ body: 'x'.repeat(79) }),
    draft({ body: 'x'.repeat(3001) }),
    draft({ isEnding: 'false' }),
    draft({ clientRequestId: 'not-a-uuid' }),
    draft({ parentPartId: 'not-a-uuid' }),
  ];

  for (const body of invalidBodies) {
    const response = await write('mira', openingId, body).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR', JSON.stringify(body));
  }

  await write('mira', 'not-a-uuid', draft()).expect(400);

  assert.equal(await countParts(openingId), 0);
});

test('members write from the opening, continue each other, and add siblings', async () => {
  const openingId = await insertOpening();

  const first = await write(
    'mira',
    openingId,
    draft({ title: '  Mira opens the door  ', body: `  ${longText('Mira')}  ` }),
  ).expect(201);

  const part = first.body.data;

  assert.equal(part.communityStoryId, openingId);
  assert.equal(part.parentPartId, null);
  assert.equal(part.title, 'Mira opens the door');
  assert.equal(part.body, longText('Mira'));
  assert.equal(part.depth, 1);
  assert.equal(part.status, 'published');
  assert.equal(part.isEnding, false);
  assert.deepEqual(part.author, { id: demoIds.memberA, displayName: 'Mira Vale' });
  assert.equal(part.hasChildren, false);
  assert.deepEqual(
    { canEdit: part.canEdit, canDelete: part.canDelete, canContinue: part.canContinue },
    { canEdit: true, canDelete: true, canContinue: true },
  );

  const rowanChild = await write(
    'rowan',
    openingId,
    draft({ parentPartId: part.id, title: 'Rowan continues' }),
  ).expect(201);
  const adminSibling = await write(
    'admin',
    openingId,
    draft({ parentPartId: part.id, title: 'Admin branches off' }),
  ).expect(201);
  const miraOwnChild = await write(
    'mira',
    openingId,
    draft({ parentPartId: part.id.toUpperCase(), title: 'Mira continues herself' }),
  ).expect(201);

  for (const [response, authorId] of [
    [rowanChild, demoIds.memberB],
    [adminSibling, demoIds.admin],
    [miraOwnChild, demoIds.memberA],
  ]) {
    assert.equal(response.body.data.parentPartId, part.id);
    assert.equal(response.body.data.depth, 2);

    const row = await partRow(response.body.data.id);

    assert.deepEqual(row, {
      starter_id: openingId,
      parent_part_id: part.id,
      author_id: authorId,
      depth: 2,
      is_ending: false,
      status: 'published',
    });
  }

  const children = await anonymous
    .get(`${prefix}/community-stories/${openingId}/parts?parentPartId=${part.id}`)
    .expect(200);

  assert.deepEqual(
    children.body.data.map((child) => child.title),
    ['Rowan continues', 'Admin branches off', 'Mira continues herself'],
  );

  const path = await mira.get(`${prefix}/community-parts/${part.id}/path`).expect(200);

  assert.equal(path.body.data.parts[0].hasChildren, true);
  assert.equal(path.body.data.parts[0].canEdit, false);
});

test('endings, unavailable or foreign parents, and unavailable openings write nothing', async () => {
  const openingId = await insertOpening();

  const ending = await write('rowan', openingId, draft({ isEnding: true })).expect(201);
  const hidden = await write('rowan', openingId, draft()).expect(201);
  const deleted = await write('rowan', openingId, draft()).expect(201);

  await setPartState(hidden.body.data.id, 'hidden');
  await setPartState(deleted.body.data.id, 'deleted');

  const before = await countParts(openingId);

  const underEnding = await write(
    'mira',
    openingId,
    draft({ parentPartId: ending.body.data.id }),
  ).expect(400);

  assert.equal(underEnding.body.error.code, 'ENDING_HAS_NO_CONTINUATIONS');

  await write('mira', openingId, draft({ parentPartId: hidden.body.data.id })).expect(404);
  await write('mira', openingId, draft({ parentPartId: deleted.body.data.id })).expect(404);
  await write('mira', openingId, draft({ parentPartId: randomUUID() })).expect(404);

  const foreign = await write('mira', openingId, draft({ parentPartId: footbridge })).expect(400);

  assert.equal(foreign.body.error.code, 'INVALID_PARENT');
  assert.equal(JSON.stringify(foreign.body).includes('Footbridge'), false);

  assert.equal(await countParts(openingId), before);

  const draftOpening = await insertOpening({ status: 'draft' });
  const deletedOpening = await insertOpening({ status: 'deleted' });

  for (const unavailable of [draftOpening, deletedOpening, randomUUID()]) {
    const response = await write('mira', unavailable, draft()).expect(404);

    assert.equal(response.body.error.code, 'NOT_FOUND');
  }

  await pool.query(
    `
    UPDATE community_starters
    SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
    WHERE id = $1
    `,
    [openingId, demoIds.admin],
  );

  await write('mira', openingId, draft()).expect(404);

  assert.equal(await countParts(openingId), before);
  assert.equal(await countParts(draftOpening), 0);
});

test('depth 20 must be an ending and nothing can follow it', async () => {
  const openingId = await insertOpening();
  let parentId = null;

  // Test-only extreme: build a 19-part chain directly in the database.
  for (let depth = 1; depth <= 19; depth += 1) {
    const result = await pool.query(
      `
      INSERT INTO community_parts (starter_id, parent_part_id, author_id, title, body, depth)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
      `,
      [openingId, parentId, demoIds.memberA, `Level ${depth}`, longText(`Level ${depth}`), depth],
    );

    parentId = result.rows[0].id;
  }

  const notEnding = await write('rowan', openingId, draft({ parentPartId: parentId })).expect(400);

  assert.equal(notEnding.body.error.code, 'MAX_DEPTH_REACHED');

  const last = await write(
    'rowan',
    openingId,
    draft({ parentPartId: parentId, isEnding: true, title: 'The last level' }),
  ).expect(201);

  assert.equal(last.body.data.depth, 20);
  assert.equal(last.body.data.isEnding, true);
  assert.equal(last.body.data.canContinue, false);

  const below = await write(
    'mira',
    openingId,
    draft({ parentPartId: last.body.data.id, isEnding: true }),
  ).expect(400);

  assert.equal(below.body.error.code, 'ENDING_HAS_NO_CONTINUATIONS');

  const path = await anonymous
    .get(`${prefix}/community-parts/${last.body.data.id}/path`)
    .expect(200);

  assert.equal(path.body.data.parts.length, 20);
  assert.deepEqual(
    path.body.data.parts.map((part) => part.depth),
    Array.from({ length: 20 }, (_, index) => index + 1),
  );
  assert.equal(await countParts(openingId), 20);
});

test('an exact retry returns the first result and creates only one part', async () => {
  const openingId = await insertOpening();
  const body = draft();

  const first = await write('mira', openingId, body).expect(201);
  const retry = await write('mira', openingId, body).expect(201);

  assert.deepEqual(retry.body, first.body);
  assert.equal(await countParts(openingId), 1);

  const changed = await write('mira', openingId, { ...body, title: 'A different title' }).expect(
    409,
  );

  assert.equal(changed.body.error.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal(await countParts(openingId), 1);

  // The same request ID from another member is a different request.
  const other = await write('rowan', openingId, body).expect(201);

  assert.notEqual(other.body.data.id, first.body.data.id);
  assert.deepEqual(other.body.data.author, { id: demoIds.memberB, displayName: 'Rowan Ash' });
  assert.equal(await countParts(openingId), 2);

  const stored = await pool.query(
    `
    SELECT response_status, resource_id
    FROM idempotency_requests
    WHERE user_id = $1 AND client_request_id = $2
    `,
    [demoIds.memberA, body.clientRequestId],
  );

  assert.deepEqual(stored.rows, [{ response_status: 201, resource_id: first.body.data.id }]);
});

test('simultaneous identical requests create exactly one part', async () => {
  const openingId = await insertOpening();
  const body = draft();

  const responses = await Promise.all(
    Array.from({ length: 5 }, () => write('mira', openingId, body)),
  );

  assert.deepEqual(
    responses.map((response) => response.status),
    [201, 201, 201, 201, 201],
  );
  assert.equal(new Set(responses.map((response) => response.body.data.id)).size, 1);
  assert.equal(await countParts(openingId), 1);
});

test('simultaneous different requests become separate branches', async () => {
  const openingId = await insertOpening();
  const parent = await write('mira', openingId, draft()).expect(201);

  const responses = await Promise.all([
    write('rowan', openingId, draft({ parentPartId: parent.body.data.id, title: 'Rowan branch' })),
    write('admin', openingId, draft({ parentPartId: parent.body.data.id, title: 'Admin branch' })),
    write('mira', openingId, draft({ parentPartId: parent.body.data.id, title: 'Mira branch' })),
  ]);

  assert.deepEqual(
    responses.map((response) => response.status),
    [201, 201, 201],
  );
  assert.equal(new Set(responses.map((response) => response.body.data.id)).size, 3);

  const children = await anonymous
    .get(`${prefix}/community-stories/${openingId}/parts?parentPartId=${parent.body.data.id}`)
    .expect(200);

  assert.deepEqual(children.body.data.map((child) => child.title).sort(), [
    'Admin branch',
    'Mira branch',
    'Rowan branch',
  ]);
  assert.equal(await countParts(openingId), 4);
});

test('a retry never revives a part that became unavailable', async () => {
  const openingId = await insertOpening();

  for (const state of ['deleted', 'hidden']) {
    const body = draft();
    const created = await write('mira', openingId, body).expect(201);

    await setPartState(created.body.data.id, state);

    const retry = await write('mira', openingId, body).expect(404);

    assert.equal(retry.body.error.code, 'NOT_FOUND');
    assert.equal(JSON.stringify(retry.body).includes(body.body), false);
  }

  assert.equal(await countParts(openingId), 2);
});

test('the first contribution locks the opening text, even when they race', async () => {
  for (let round = 0; round < 3; round += 1) {
    const openingId = await insertOpening();

    const [edit, contribution] = await Promise.all([
      admin
        .patch(`${prefix}/admin/community-stories/${openingId}`)
        .set('Origin', origin)
        .set('X-CSRF-Token', tokens.admin)
        .send({ openingBody: longText(`Edited opening ${round}`) }),
      write('mira', openingId, draft()),
    ]);

    assert.equal(contribution.status, 201);

    // Either the edit came first and still succeeded, or the contribution came first
    // and the edit was refused. The text never changes after a contribution exists.
    if (edit.status === 409) {
      assert.equal(edit.body.error.code, 'OPENING_LOCKED');
    } else {
      assert.equal(edit.status, 200);
    }

    const later = await admin
      .patch(`${prefix}/admin/community-stories/${openingId}`)
      .set('Origin', origin)
      .set('X-CSRF-Token', tokens.admin)
      .send({ openingBody: longText(`Too late ${round}`) })
      .expect(409);

    assert.equal(later.body.error.code, 'OPENING_LOCKED');
  }
});
