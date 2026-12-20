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
import { demoIds } from '../../database/seeds/content.js';
import { testConfig } from '../helpers/config.js';

const origin = 'http://localhost:5173';
const schema = `sf06a_${randomUUID().replaceAll('-', '')}`;
const prefix = '/api/v1';

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

const openingBody =
  'The lighthouse lamp went dark at midnight, and for the first time in forty years someone knocked on the tower door.';

let basePool;
let pool;
let app;
let admin;
let member;
let anonymous;
let adminToken;
let memberToken;
let anonymousToken;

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

  admin = request.agent(app);
  member = request.agent(app);
  anonymous = request.agent(app);

  adminToken = await login(admin, credentials.adminEmail, credentials.adminPassword);
  memberToken = await login(member, 'mira@example.test', credentials.memberPassword);

  const session = await anonymous.get(`${prefix}/auth/session`).expect(200);

  anonymousToken = session.body.data.csrfToken;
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

function write(method, path, body, agent = admin, token = adminToken) {
  const req = agent[method](`${prefix}${path}`).set('Origin', origin).set('X-CSRF-Token', token);

  return body === undefined ? req : req.send(body);
}

function validOpening(overrides = {}) {
  return {
    title: 'The Lighthouse Keeper',
    description: 'A lighthouse keeper hears a knock that should be impossible.',
    genre: 'adventure',
    coverKey: 'midnight-station',
    openingBody,
    ...overrides,
  };
}

async function createOpening(overrides = {}) {
  const response = await write('post', '/admin/community-stories', validOpening(overrides)).expect(
    201,
  );

  return response.body.data;
}

async function addContribution(openingId) {
  await pool.query(
    `
    INSERT INTO community_parts (starter_id, author_id, title, body, depth)
    VALUES ($1, $2, 'A First Reply', $3, 1)
    `,
    [openingId, demoIds.memberA, openingBody],
  );
}

test('anonymous requests return 401 and members return 403 on admin routes', async () => {
  const anonymousList = await anonymous.get(`${prefix}/admin/community-stories`).expect(401);

  assert.equal(anonymousList.body.error.code, 'AUTH_REQUIRED');

  const anonymousCreate = await write(
    'post',
    '/admin/community-stories',
    validOpening(),
    anonymous,
    anonymousToken,
  ).expect(401);

  assert.equal(anonymousCreate.body.error.code, 'AUTH_REQUIRED');

  const memberList = await member.get(`${prefix}/admin/community-stories`).expect(403);

  assert.equal(memberList.body.error.code, 'FORBIDDEN');

  for (const [method, path, body] of [
    ['post', '/admin/community-stories', validOpening()],
    ['patch', `/admin/community-stories/${demoIds.stationOpening}`, { title: 'Taken Over' }],
    ['delete', `/admin/community-stories/${demoIds.stationOpening}`, undefined],
  ]) {
    const response = await write(method, path, body, member, memberToken).expect(403);

    assert.equal(response.body.error.code, 'FORBIDDEN');
  }
});

test('a member cannot gain admin access by claiming a role in the body', async () => {
  const response = await write(
    'post',
    '/admin/community-stories',
    { ...validOpening(), role: 'admin' },
    member,
    memberToken,
  ).expect(403);

  assert.equal(response.body.error.code, 'FORBIDDEN');
});

test('admin writes still require a valid CSRF token and the trusted origin', async () => {
  const before = await admin.get(`${prefix}/admin/community-stories?pageSize=50`).expect(200);

  const missingToken = await admin
    .post(`${prefix}/admin/community-stories`)
    .set('Origin', origin)
    .send(validOpening({ title: 'No Token Opening' }))
    .expect(403);

  assert.equal(missingToken.body.error.code, 'CSRF_INVALID');

  const foreignOrigin = await admin
    .post(`${prefix}/admin/community-stories`)
    .set('Origin', 'http://attacker.example')
    .set('X-CSRF-Token', adminToken)
    .send(validOpening({ title: 'Foreign Origin Opening' }))
    .expect(403);

  assert.equal(foreignOrigin.body.error.code, 'CSRF_INVALID');

  const after = await admin.get(`${prefix}/admin/community-stories?pageSize=50`).expect(200);

  assert.equal(after.body.pagination.total, before.body.pagination.total);
});

test('admin creates a private draft that only appears in management views', async () => {
  const draft = await createOpening({ title: '  Draft Lighthouse  ' });

  assert.equal(draft.status, 'draft');
  assert.equal(draft.title, 'Draft Lighthouse');
  assert.equal(draft.publishedAt, null);
  assert.equal(draft.hasContributions, false);
  assert.equal(draft.openingBody, openingBody);
  assert.equal(draft.author.id, demoIds.admin);

  const managed = await admin.get(`${prefix}/admin/community-stories?status=draft`).expect(200);

  assert.ok(managed.body.data.some((item) => item.id === draft.id));
  assert.ok(managed.body.data.every((item) => item.status === 'draft'));

  const publicList = await anonymous.get(`${prefix}/community-stories?pageSize=50`).expect(200);

  assert.equal(
    publicList.body.data.some((item) => item.id === draft.id),
    false,
  );

  await anonymous.get(`${prefix}/community-stories/${draft.id}`).expect(404);
});

test('create rejects invalid and unknown fields', async () => {
  const invalidBodies = [
    { ...validOpening(), title: 'ab' },
    { ...validOpening(), description: 'Too short.' },
    { ...validOpening(), genre: 'horror' },
    { ...validOpening(), coverKey: 'https://example.com/cover.png' },
    { ...validOpening(), openingBody: 'Too short to be an opening.' },
    { ...validOpening(), openingBody: 'x'.repeat(5001) },
    { ...validOpening(), status: 'published' },
    { ...validOpening(), authorId: demoIds.memberA },
    (({ openingBody: _omitted, ...rest }) => rest)(validOpening()),
  ];

  for (const body of invalidBodies) {
    const response = await write('post', '/admin/community-stories', body).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  }
});

test('admin edits and publishes an opening; publication is one-way', async () => {
  const opening = await createOpening({ title: 'Publish Me' });

  const edited = await write('patch', `/admin/community-stories/${opening.id}`, {
    description: 'An updated description for the lighthouse opening.',
    coverKey: null,
  }).expect(200);

  assert.equal(edited.body.data.description, 'An updated description for the lighthouse opening.');
  assert.equal(edited.body.data.coverKey, null);

  const published = await write('patch', `/admin/community-stories/${opening.id}`, {
    status: 'published',
  }).expect(200);

  assert.equal(published.body.data.status, 'published');
  assert.ok(published.body.data.publishedAt);

  const publicDetail = await anonymous.get(`${prefix}/community-stories/${opening.id}`).expect(200);

  assert.equal(publicDetail.body.data.title, 'Publish Me');

  const unpublish = await write('patch', `/admin/community-stories/${opening.id}`, {
    status: 'draft',
  }).expect(400);

  assert.equal(unpublish.body.error.code, 'VALIDATION_ERROR');

  const emptyPatch = await write('patch', `/admin/community-stories/${opening.id}`, {}).expect(400);

  assert.equal(emptyPatch.body.error.code, 'VALIDATION_ERROR');
});

test('opening body is editable only before the first contribution', async () => {
  const opening = await createOpening({ title: 'Lock Me' });
  const newBody = `${openingBody} The knocking stopped, and a letter slid under the door.`;

  const edited = await write('patch', `/admin/community-stories/${opening.id}`, {
    openingBody: newBody,
  }).expect(200);

  assert.equal(edited.body.data.openingBody, newBody);

  await write('patch', `/admin/community-stories/${opening.id}`, { status: 'published' }).expect(
    200,
  );

  await addContribution(opening.id);

  const locked = await write('patch', `/admin/community-stories/${opening.id}`, {
    openingBody: `${newBody} Another sentence.`,
  }).expect(409);

  assert.equal(locked.body.error.code, 'OPENING_LOCKED');

  const unchanged = await write('patch', `/admin/community-stories/${opening.id}`, {
    title: 'Locked But Renamed',
    openingBody: newBody,
  }).expect(200);

  assert.equal(unchanged.body.data.title, 'Locked But Renamed');
  assert.equal(unchanged.body.data.openingBody, newBody);
  assert.equal(unchanged.body.data.hasContributions, true);
});

test('a body edit racing the first contribution waits for the opening lock', async () => {
  const opening = await createOpening({ title: 'Race Me' });

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM community_starters WHERE id = $1 FOR UPDATE', [opening.id]);

    const pendingEdit = write('patch', `/admin/community-stories/${opening.id}`, {
      openingBody: `${openingBody} A competing edit.`,
    }).then((response) => response);

    await delay(150);

    await client.query(
      `
      INSERT INTO community_parts (starter_id, author_id, title, body, depth)
      VALUES ($1, $2, 'Racing Reply', $3, 1)
      `,
      [opening.id, demoIds.memberA, openingBody],
    );
    await client.query('COMMIT');

    const response = await pendingEdit;

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'OPENING_LOCKED');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

test('logical deletion hides the opening everywhere and is repeatable', async () => {
  const opening = await createOpening({ title: 'Delete Me' });

  await write('patch', `/admin/community-stories/${opening.id}`, { status: 'published' }).expect(
    200,
  );

  await write('delete', `/admin/community-stories/${opening.id}`).expect(204);
  await write('delete', `/admin/community-stories/${opening.id}`).expect(204);

  await admin.get(`${prefix}/admin/community-stories/${opening.id}`).expect(404);
  await anonymous.get(`${prefix}/community-stories/${opening.id}`).expect(404);

  const patch = await write('patch', `/admin/community-stories/${opening.id}`, {
    title: 'Back From The Dead',
  }).expect(404);

  assert.equal(patch.body.error.code, 'NOT_FOUND');

  const row = await pool.query('SELECT status FROM community_starters WHERE id = $1', [opening.id]);

  assert.equal(row.rows[0].status, 'deleted');

  await write('delete', `/admin/community-stories/${randomUUID()}`).expect(404);
  await write('delete', '/admin/community-stories/not-a-uuid').expect(400);
});

test('management list includes hidden openings with their moderation state', async () => {
  await pool.query(
    `
    UPDATE community_starters
    SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
    WHERE id = $1
    `,
    [demoIds.forestOpening, demoIds.admin],
  );

  try {
    const response = await admin
      .get(`${prefix}/admin/community-stories?status=published&pageSize=50`)
      .expect(200);

    const forest = response.body.data.find((item) => item.id === demoIds.forestOpening);

    assert.ok(forest.hiddenAt);
    assert.equal(forest.moderationReason, 'Hidden by an integration test.');

    const invalidFilter = await admin
      .get(`${prefix}/admin/community-stories?status=deleted`)
      .expect(400);

    assert.equal(invalidFilter.body.error.code, 'VALIDATION_ERROR');
  } finally {
    await pool.query(
      `
      UPDATE community_starters
      SET hidden_at = NULL, moderation_reason = NULL, moderated_by = NULL
      WHERE id = $1
      `,
      [demoIds.forestOpening],
    );
  }
});
