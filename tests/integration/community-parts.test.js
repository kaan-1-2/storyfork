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
import { partColumns, toPart } from '../../backend/src/repositories/community-parts.js';
import { availableOpening } from '../../backend/src/repositories/community-availability.js';
import { testConfig } from '../helpers/config.js';

const origin = 'http://localhost:5173';
const schema = `sf07p_${randomUUID().replaceAll('-', '')}`;
const prefix = '/api/v1';

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

const parts = {
  ticket: '60000000-0000-4000-8000-000000000001',
  conductor: '60000000-0000-4000-8000-000000000002',
  home: '60000000-0000-4000-8000-000000000003',
  letPass: '60000000-0000-4000-8000-000000000004',
  footbridge: '60000000-0000-4000-8000-000000000005',
};

const partKeys = [
  'id',
  'communityStoryId',
  'parentPartId',
  'title',
  'body',
  'author',
  'isEnding',
  'depth',
  'status',
  'createdAt',
  'updatedAt',
  'hasChildren',
  'availableChildCount',
  'canEdit',
  'canDelete',
  'canContinue',
];

let basePool;
let pool;
let app;
let anonymous;
let mira;
let rowan;
let admin;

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

  await login(mira, 'mira@example.test', credentials.memberPassword);
  await login(rowan, 'rowan@example.test', credentials.memberPassword);
  await login(admin, credentials.adminEmail, credentials.adminPassword);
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

  await agent
    .post(`${prefix}/auth/login`)
    .set('Origin', origin)
    .set('X-CSRF-Token', session.body.data.csrfToken)
    .send({ email, password })
    .expect(200);
}

function children(agent, openingId, query = '') {
  return agent.get(`${prefix}/community-stories/${openingId}/parts${query}`);
}

function path(agent, partId) {
  return agent.get(`${prefix}/community-parts/${partId}/path`);
}

function longText(label) {
  return `${label} text written for the SF-07 reading tests. It is long enough to satisfy the minimum length rule.`;
}

async function insertOpening({ status = 'published' } = {}) {
  const result = await pool.query(
    `
    INSERT INTO community_starters
      (author_id, title, description, genre, opening_body, status, published_at)
    VALUES ($1, 'Reading Test Opening', 'An opening used only by the SF-07 reading tests.',
      'mystery', $2, $3::varchar, CASE WHEN $3::varchar = 'published' THEN now() END)
    RETURNING id
    `,
    [demoIds.admin, longText('Opening'), status],
  );

  return result.rows[0].id;
}

async function insertPart({
  openingId,
  parentPartId = null,
  authorId,
  title,
  depth,
  isEnding = false,
  createdAt = null,
}) {
  const result = await pool.query(
    `
    INSERT INTO community_parts
      (starter_id, parent_part_id, author_id, title, body, depth, is_ending, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::timestamptz, now()))
    RETURNING id
    `,
    [openingId, parentPartId, authorId, title, longText(title), depth, isEnding, createdAt],
  );

  return result.rows[0].id;
}

async function hidePart(id) {
  await pool.query(
    `
    UPDATE community_parts
    SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
    WHERE id = $1
    `,
    [id, demoIds.admin],
  );
}

async function deletePart(id) {
  await pool.query("UPDATE community_parts SET status = 'deleted' WHERE id = $1", [id]);
}

function flags(part) {
  return {
    canEdit: part.canEdit,
    canDelete: part.canDelete,
    canContinue: part.canContinue,
  };
}

test('the opening children list is public, oldest first, and uses the Part shape', async () => {
  const response = await children(anonymous, demoIds.stationOpening).expect(200);

  assert.deepEqual(
    response.body.data.map((part) => part.id),
    [parts.ticket, parts.letPass],
  );

  assert.deepEqual(response.body.pagination, { page: 1, pageSize: 12, total: 2, totalPages: 1 });

  const ticket = response.body.data[0];

  assert.deepEqual(Object.keys(ticket).sort(), [...partKeys].sort());
  assert.equal(ticket.communityStoryId, demoIds.stationOpening);
  assert.equal(ticket.parentPartId, null);
  assert.equal(ticket.title, 'A Name on the Ticket');
  assert.ok(ticket.body.length >= 80);
  assert.deepEqual(ticket.author, { id: demoIds.memberA, displayName: 'Mira Vale' });
  assert.equal(ticket.depth, 1);
  assert.equal(ticket.isEnding, false);
  assert.equal(ticket.status, 'published');
  assert.equal(ticket.hasChildren, true);
  assert.equal(ticket.availableChildCount, 1);
  assert.deepEqual(flags(ticket), { canEdit: false, canDelete: false, canContinue: false });

  assert.equal(JSON.stringify(response.body).includes('@example.test'), false);
});

test('a part children list and pagination are deterministic', async () => {
  const response = await children(
    anonymous,
    demoIds.stationOpening,
    `?parentPartId=${parts.ticket}`,
  ).expect(200);

  assert.deepEqual(
    response.body.data.map((part) => part.id),
    [parts.conductor],
  );
  assert.equal(response.body.data[0].parentPartId, parts.ticket);

  const openingId = await insertOpening();
  const base = Date.parse('2026-01-01T10:00:00Z');
  const created = [];

  // The last two share a timestamp, so their order comes from the ID tie-breaker.
  for (const [index, minutes] of [0, 1, 2, 3, 3].entries()) {
    const createdAt = new Date(base + minutes * 60000).toISOString();
    const id = await insertPart({
      openingId,
      authorId: demoIds.memberA,
      title: `Sibling ${index + 1}`,
      depth: 1,
      createdAt,
    });

    created.push({ id, createdAt });
  }

  const expected = created
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    .map((part) => part.id);

  const pages = [];

  for (const page of [1, 2, 3]) {
    const pageResponse = await children(anonymous, openingId, `?page=${page}&pageSize=2`).expect(
      200,
    );

    assert.equal(pageResponse.body.pagination.total, 5);
    assert.equal(pageResponse.body.pagination.totalPages, 3);
    pages.push(...pageResponse.body.data.map((part) => part.id));
  }

  assert.deepEqual(pages, expected);
});

test('invalid identifiers and queries are rejected', async () => {
  const station = demoIds.stationOpening;
  const invalidPaths = [
    '/community-stories/not-a-uuid/parts',
    `/community-stories/${station}/parts?parentPartId=not-a-uuid`,
    `/community-stories/${station}/parts?parentPartId=`,
    `/community-stories/${station}/parts?parentPartId=${parts.ticket}&parentPartId=${parts.conductor}`,
    `/community-stories/${station}/parts?pageSize=51`,
    `/community-stories/${station}/parts?page=0`,
    '/community-parts/not-a-uuid/path',
  ];

  for (const invalidPath of invalidPaths) {
    const response = await anonymous.get(`${prefix}${invalidPath}`).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR', invalidPath);
  }
});

test('unavailable openings, unknown parts, and foreign parents return 404', async () => {
  const draft = await insertOpening({ status: 'draft' });
  const deleted = await insertOpening({ status: 'deleted' });

  for (const openingId of [draft, deleted, randomUUID()]) {
    const response = await children(anonymous, openingId).expect(404);

    assert.equal(response.body.error.code, 'NOT_FOUND');
  }

  await children(anonymous, demoIds.stationOpening, `?parentPartId=${parts.footbridge}`).expect(
    404,
  );
  await children(anonymous, demoIds.stationOpening, `?parentPartId=${randomUUID()}`).expect(404);
  await path(anonymous, randomUUID()).expect(404);

  const draftPart = await insertPart({
    openingId: draft,
    authorId: demoIds.memberA,
    title: 'Draft child',
    depth: 1,
  });

  await path(anonymous, draftPart).expect(404);

  try {
    await pool.query(
      `
      UPDATE community_starters
      SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
      WHERE id = $1
      `,
      [demoIds.stationOpening, demoIds.admin],
    );

    await children(anonymous, demoIds.stationOpening).expect(404);
    await path(anonymous, parts.home).expect(404);
    await path(mira, parts.home).expect(404);
  } finally {
    await pool.query(
      `
      UPDATE community_starters
      SET hidden_at = NULL, moderation_reason = NULL, moderated_by = NULL
      WHERE id = $1
      `,
      [demoIds.stationOpening],
    );
  }

  await path(anonymous, parts.home).expect(200);
});

test('the path runs from the opening to the requested part', async () => {
  const response = await path(anonymous, parts.home).expect(200);
  const { story, parts: chain, currentPartId } = response.body.data;

  assert.equal(story.id, demoIds.stationOpening);
  assert.equal(story.title, 'The Last Train at 03:17');
  assert.equal(typeof story.openingBody, 'string');
  assert.equal(story.partCount, 4);

  assert.deepEqual(
    chain.map((part) => part.id),
    [parts.ticket, parts.conductor, parts.home],
  );
  assert.deepEqual(
    chain.map((part) => part.depth),
    [1, 2, 3],
  );
  assert.equal(currentPartId, parts.home);
  assert.equal(chain[2].isEnding, true);

  const first = await path(anonymous, parts.ticket.toUpperCase()).expect(200);

  assert.deepEqual(
    first.body.data.parts.map((part) => part.id),
    [parts.ticket],
  );
  assert.equal(first.body.data.currentPartId, parts.ticket);
});

test('hidden and deleted parts become placeholders while descendants stay readable', async () => {
  const openingId = await insertOpening();
  const first = await insertPart({
    openingId,
    authorId: demoIds.memberA,
    title: 'First reading part',
    depth: 1,
  });
  const hiddenTitle = 'Second part with a secret title';
  const second = await insertPart({
    openingId,
    parentPartId: first,
    authorId: demoIds.memberB,
    title: hiddenTitle,
    depth: 2,
  });
  const third = await insertPart({
    openingId,
    parentPartId: second,
    authorId: demoIds.memberA,
    title: 'Third reading part',
    depth: 3,
    isEnding: true,
  });

  await hidePart(second);

  const hiddenPath = await path(anonymous, third).expect(200);
  const [firstPart, placeholder, thirdPart] = hiddenPath.body.data.parts;

  assert.equal(firstPart.hasChildren, true);
  assert.equal(firstPart.availableChildCount, 0);

  assert.equal(placeholder.id, second);
  assert.equal(placeholder.status, 'hidden');
  assert.equal(placeholder.title, null);
  assert.equal(placeholder.body, null);
  assert.equal(placeholder.depth, 2);
  assert.equal(placeholder.parentPartId, first);
  assert.deepEqual(placeholder.author, { id: demoIds.memberB, displayName: 'Rowan Ash' });
  assert.equal(placeholder.hasChildren, true);
  assert.equal(placeholder.availableChildCount, 1);

  assert.equal(thirdPart.status, 'published');
  assert.equal(thirdPart.title, 'Third reading part');

  const serialized = JSON.stringify(hiddenPath.body);

  assert.equal(serialized.includes(hiddenTitle), false);
  assert.equal(serialized.includes(longText(hiddenTitle)), false);

  const placeholderPath = await path(anonymous, second).expect(200);

  assert.equal(placeholderPath.body.data.currentPartId, second);
  assert.equal(placeholderPath.body.data.parts[1].title, null);

  const firstChildren = await children(anonymous, openingId, `?parentPartId=${first}`).expect(200);

  assert.deepEqual(
    firstChildren.body.data.map((part) => [part.id, part.status, part.title]),
    [[second, 'hidden', null]],
  );

  const secondChildren = await children(anonymous, openingId, `?parentPartId=${second}`).expect(
    200,
  );

  assert.deepEqual(
    secondChildren.body.data.map((part) => [part.id, part.title]),
    [[third, 'Third reading part']],
  );

  await deletePart(second);

  const deletedPath = await path(anonymous, third).expect(200);

  assert.equal(deletedPath.body.data.parts[1].status, 'deleted');
  assert.equal(deletedPath.body.data.parts[1].title, null);
  assert.equal(JSON.stringify(deletedPath.body).includes(hiddenTitle), false);
});

test('permission flags follow the signed-in viewer', async () => {
  const miraPath = await path(mira, parts.home).expect(200);

  assert.deepEqual(miraPath.body.data.parts.map(flags), [
    { canEdit: false, canDelete: true, canContinue: true },
    { canEdit: false, canDelete: false, canContinue: true },
    { canEdit: true, canDelete: true, canContinue: false },
  ]);

  const rowanChildren = await children(rowan, demoIds.stationOpening).expect(200);

  assert.deepEqual(rowanChildren.body.data.map(flags), [
    { canEdit: false, canDelete: false, canContinue: true },
    { canEdit: true, canDelete: true, canContinue: false },
  ]);

  const adminPath = await path(admin, parts.home).expect(200);

  assert.deepEqual(adminPath.body.data.parts.map(flags), [
    { canEdit: false, canDelete: false, canContinue: true },
    { canEdit: false, canDelete: false, canContinue: true },
    { canEdit: false, canDelete: false, canContinue: false },
  ]);
});

test('authors keep delete rights on an own hidden part, and any child locks editing', async () => {
  const openingId = await insertOpening();
  const hiddenOwn = await insertPart({
    openingId,
    authorId: demoIds.memberB,
    title: 'Rowan hidden part',
    depth: 1,
  });
  const deletedOwn = await insertPart({
    openingId,
    authorId: demoIds.memberB,
    title: 'Rowan deleted part',
    depth: 1,
  });
  const locked = await insertPart({
    openingId,
    authorId: demoIds.memberA,
    title: 'Mira locked part',
    depth: 1,
  });
  const deletedChild = await insertPart({
    openingId,
    parentPartId: locked,
    authorId: demoIds.memberB,
    title: 'Deleted child',
    depth: 2,
  });

  await hidePart(hiddenOwn);
  await deletePart(deletedOwn);
  await deletePart(deletedChild);

  const asRowan = await path(rowan, hiddenOwn).expect(200);

  assert.equal(asRowan.body.data.parts[0].status, 'hidden');
  assert.deepEqual(flags(asRowan.body.data.parts[0]), {
    canEdit: false,
    canDelete: true,
    canContinue: false,
  });

  const asMira = await path(mira, hiddenOwn).expect(200);

  assert.equal(asMira.body.data.parts[0].canDelete, false);

  const deleted = await path(rowan, deletedOwn).expect(200);

  assert.deepEqual(flags(deleted.body.data.parts[0]), {
    canEdit: false,
    canDelete: false,
    canContinue: false,
  });

  const lockedPart = await path(mira, locked).expect(200);
  const lockedView = lockedPart.body.data.parts[0];

  assert.equal(lockedView.hasChildren, true);
  assert.equal(lockedView.availableChildCount, 0);
  assert.deepEqual(flags(lockedView), { canEdit: false, canDelete: true, canContinue: true });
});

test('the shared serializer redacts every part of a hidden or deleted opening', async () => {
  for (const state of ['hidden', 'deleted']) {
    const openingId = await insertOpening();
    const secretTitle = `A title inside a ${state} story`;
    const partId = await insertPart({
      openingId,
      authorId: demoIds.memberA,
      title: secretTitle,
      depth: 1,
    });
    const childId = await insertPart({
      openingId,
      parentPartId: partId,
      authorId: demoIds.memberB,
      title: 'A child part',
      depth: 2,
    });

    if (state === 'hidden') {
      await pool.query(
        `
        UPDATE community_starters
        SET hidden_at = now(), moderation_reason = 'Hidden by an integration test.', moderated_by = $2
        WHERE id = $1
        `,
        [openingId, demoIds.admin],
      );
    } else {
      await pool.query("UPDATE community_starters SET status = 'deleted' WHERE id = $1", [
        openingId,
      ]);
    }

    // The same query shape a personal list (SF-09) uses: parts joined to their opening.
    const result = await pool.query(
      `
      SELECT ${partColumns}, ${availableOpening('cs')} AS "openingAvailable"
      FROM community_parts p
      JOIN users u ON u.id = p.author_id
      JOIN community_starters cs ON cs.id = p.starter_id
      WHERE p.id = $1
      `,
      [partId],
    );
    const row = result.rows[0];

    assert.equal(row.openingAvailable, false, state);

    // Regression: even the author sees no title or body once the whole story is unavailable.
    const part = toPart(row, demoIds.memberA, { openingAvailable: row.openingAvailable });

    assert.equal(part.title, null, state);
    assert.equal(part.body, null, state);
    assert.equal(JSON.stringify(part).includes(secretTitle), false, state);
    assert.equal(part.id, partId);
    assert.equal(part.communityStoryId, openingId);
    assert.equal(part.parentPartId, null);
    assert.equal(part.depth, 1);
    assert.equal(part.status, 'published');
    assert.deepEqual(part.author, { id: demoIds.memberA, displayName: 'Mira Vale' });
    assert.equal(part.hasChildren, true);
    assert.deepEqual(flags(part), { canEdit: false, canDelete: false, canContinue: false });

    await path(anonymous, childId).expect(404);
    await children(anonymous, openingId).expect(404);
  }
});
