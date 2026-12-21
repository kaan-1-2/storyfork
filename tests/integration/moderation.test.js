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
const schema = `sf06m_${randomUUID().replaceAll('-', '')}`;
const prefix = '/api/v1';

const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};

const parts = {
  conductor: '60000000-0000-4000-8000-000000000002',
  stationHome: '60000000-0000-4000-8000-000000000003',
  letTrainPass: '60000000-0000-4000-8000-000000000004',
};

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

function moderate(resourceType, id, body, agent = admin, token = adminToken) {
  return agent
    .patch(`${prefix}/admin/moderation/${resourceType}/${id}`)
    .set('Origin', origin)
    .set('X-CSRF-Token', token)
    .send(body);
}

function list(query) {
  return admin.get(`${prefix}/admin/moderation?${query}`);
}

async function auditRow(table, id) {
  const result = await pool.query(
    `
    SELECT status, hidden_at, moderation_reason, moderated_by, updated_at,
      updated_at::text AS updated_text
    FROM ${table}
    WHERE id = $1
    `,
    [id],
  );

  return result.rows[0];
}

// Compares in PostgreSQL so microsecond timestamps are not rounded to JavaScript milliseconds.
async function updatedAfter(table, id, previousText) {
  const result = await pool.query(
    `SELECT updated_at > $2::timestamptz AS later FROM ${table} WHERE id = $1`,
    [id, previousText],
  );

  return result.rows[0].later;
}

async function partCount(openingId) {
  const response = await anonymous.get(`${prefix}/community-stories/${openingId}`).expect(200);

  return response.body.data.partCount;
}

test('moderation routes require an admin and a valid CSRF token', async () => {
  const anonymousList = await anonymous
    .get(`${prefix}/admin/moderation?resourceType=story`)
    .expect(401);

  assert.equal(anonymousList.body.error.code, 'AUTH_REQUIRED');

  const anonymousHide = await moderate(
    'story',
    demoIds.publishedStory,
    { hidden: true, reason: 'Anonymous attempt' },
    anonymous,
    anonymousToken,
  ).expect(401);

  assert.equal(anonymousHide.body.error.code, 'AUTH_REQUIRED');

  const memberList = await member.get(`${prefix}/admin/moderation?resourceType=story`).expect(403);

  assert.equal(memberList.body.error.code, 'FORBIDDEN');

  const memberHide = await moderate(
    'story',
    demoIds.publishedStory,
    { hidden: true, reason: 'Member attempt' },
    member,
    memberToken,
  ).expect(403);

  assert.equal(memberHide.body.error.code, 'FORBIDDEN');

  const missingToken = await admin
    .patch(`${prefix}/admin/moderation/story/${demoIds.publishedStory}`)
    .set('Origin', origin)
    .send({ hidden: true, reason: 'No token attempt' })
    .expect(403);

  assert.equal(missingToken.body.error.code, 'CSRF_INVALID');

  const row = await auditRow('stories', demoIds.publishedStory);

  assert.equal(row.hidden_at, null);
});

test('the moderation list validates its query', async () => {
  const invalidQueries = [
    '',
    'resourceType=chapter',
    'resourceType=story&resourceType=story',
    'resourceType=story&hidden=yes',
    `resourceType=story&q=${'x'.repeat(121)}`,
    'resourceType=story&page=0',
    'resourceType=story&pageSize=51',
  ];

  for (const query of invalidQueries) {
    const response = await list(query).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR', query);
  }
});

test('the story list shows published stories with their moderation fields', async () => {
  const response = await list('resourceType=story').expect(200);

  const bell = response.body.data.find((row) => row.id === demoIds.publishedStory);

  assert.deepEqual(bell, {
    id: demoIds.publishedStory,
    resourceType: 'story',
    title: 'The Bell at Dusk',
    status: 'published',
    hiddenAt: null,
    author: { id: demoIds.memberA, displayName: 'Mira Vale' },
    reason: null,
  });

  assert.equal(
    response.body.data.some((row) => row.id === demoIds.draftStory),
    false,
  );

  const search = await list('resourceType=story&q=%20bELL%20').expect(200);

  assert.deepEqual(
    search.body.data.map((row) => row.id),
    [demoIds.publishedStory],
  );

  const none = await list('resourceType=story&q=zzz').expect(200);

  assert.equal(none.body.pagination.total, 0);
  assert.equal(none.body.pagination.totalPages, 0);
});

test('hiding a story records the audit fields and removes it from public routes', async () => {
  const before = await auditRow('stories', demoIds.publishedStory);

  try {
    const hidden = await moderate('story', demoIds.publishedStory, {
      hidden: true,
      reason: '  Contains a spoiler for another story.  ',
    }).expect(200);

    assert.equal(hidden.body.data.id, demoIds.publishedStory);
    assert.equal(hidden.body.data.resourceType, 'story');
    assert.equal(hidden.body.data.reason, 'Contains a spoiler for another story.');
    assert.ok(hidden.body.data.hiddenAt);

    const audit = await auditRow('stories', demoIds.publishedStory);

    assert.equal(audit.status, 'published');
    assert.equal(audit.moderated_by, demoIds.admin);
    assert.equal(audit.moderation_reason, 'Contains a spoiler for another story.');
    assert.equal(await updatedAfter('stories', demoIds.publishedStory, before.updated_text), true);

    await anonymous.get(`${prefix}/stories/${demoIds.publishedStory}`).expect(404);

    const publicList = await anonymous.get(`${prefix}/stories?pageSize=50`).expect(200);

    assert.equal(
      publicList.body.data.some((story) => story.id === demoIds.publishedStory),
      false,
    );

    const hiddenRows = await list('resourceType=story&hidden=true').expect(200);
    const row = hiddenRows.body.data.find((item) => item.id === demoIds.publishedStory);

    assert.equal(row.status, 'hidden');
    assert.equal(row.reason, 'Contains a spoiler for another story.');

    const visibleRows = await list('resourceType=story&hidden=false').expect(200);

    assert.equal(
      visibleRows.body.data.some((item) => item.id === demoIds.publishedStory),
      false,
    );

    const rehidden = await moderate('story', demoIds.publishedStory, {
      hidden: true,
      reason: 'Updated moderation reason.',
    }).expect(200);

    assert.equal(rehidden.body.data.reason, 'Updated moderation reason.');
    assert.equal(rehidden.body.data.hiddenAt, hidden.body.data.hiddenAt);

    const rehiddenAudit = await auditRow('stories', demoIds.publishedStory);

    assert.equal(await updatedAfter('stories', demoIds.publishedStory, audit.updated_text), true);

    const unhidden = await moderate('story', demoIds.publishedStory, { hidden: false }).expect(200);

    assert.deepEqual(unhidden.body.data, {
      id: demoIds.publishedStory,
      resourceType: 'story',
      hiddenAt: null,
      reason: null,
    });

    const cleared = await auditRow('stories', demoIds.publishedStory);

    assert.equal(cleared.hidden_at, null);
    assert.equal(cleared.moderation_reason, null);
    assert.equal(cleared.moderated_by, demoIds.admin);

    // Regression: the time of the last moderation action survives the unhide.
    assert.equal(
      await updatedAfter('stories', demoIds.publishedStory, rehiddenAudit.updated_text),
      true,
    );

    await anonymous.get(`${prefix}/stories/${demoIds.publishedStory}`).expect(200);

    // Unhiding content that is already visible is not a moderation action.
    await moderate('story', demoIds.publishedStory, { hidden: false }).expect(200);

    assert.equal(
      (await auditRow('stories', demoIds.publishedStory)).updated_text,
      cleared.updated_text,
    );
  } finally {
    await pool.query(
      `
      UPDATE stories
      SET hidden_at = NULL, moderation_reason = NULL
      WHERE id = $1
      `,
      [demoIds.publishedStory],
    );
  }
});

test('the hide reason and body are validated', async () => {
  const invalidBodies = [
    {},
    { hidden: true },
    { hidden: true, reason: '   bad   ' },
    { hidden: true, reason: 'x'.repeat(501) },
    { hidden: true, reason: 12345 },
    { hidden: 'true', reason: 'A valid reason' },
    { hidden: false, reason: 'A valid reason' },
    { hidden: true, reason: 'A valid reason', moderatorId: demoIds.memberA },
  ];

  for (const body of invalidBodies) {
    const response = await moderate('story', demoIds.publishedStory, body).expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR', JSON.stringify(body));
  }

  assert.equal((await auditRow('stories', demoIds.publishedStory)).hidden_at, null);

  const shortest = await moderate('story', demoIds.publishedStory, {
    hidden: true,
    reason: 'Spam!',
  }).expect(200);

  assert.equal(shortest.body.data.reason, 'Spam!');

  await moderate('story', demoIds.publishedStory, { hidden: false }).expect(200);
});

test('drafts, deleted content, and unknown targets cannot be moderated', async () => {
  const draft = await moderate('story', demoIds.draftStory, {
    hidden: true,
    reason: 'Drafts are private',
  }).expect(404);

  assert.equal(draft.body.error.code, 'NOT_FOUND');

  const deleted = await pool.query(
    `
    INSERT INTO stories (author_id, title, description, genre, status, published_at)
    VALUES ($1, 'A Deleted Story', 'A story that its author has already deleted.', 'mystery',
      'deleted', now())
    RETURNING id
    `,
    [demoIds.memberA],
  );

  await moderate('story', deleted.rows[0].id, {
    hidden: true,
    reason: 'Deleted content',
  }).expect(404);

  await moderate('story', randomUUID(), { hidden: true, reason: 'Unknown story' }).expect(404);

  const malformed = await moderate('story', 'not-a-uuid', {
    hidden: true,
    reason: 'Malformed id',
  }).expect(400);

  assert.equal(malformed.body.error.code, 'VALIDATION_ERROR');

  const unknownType = await moderate('chapter', randomUUID(), {
    hidden: true,
    reason: 'Unknown resource type',
  }).expect(400);

  assert.equal(unknownType.body.error.code, 'VALIDATION_ERROR');
});

test('official openings can be hidden and unhidden', async () => {
  try {
    await moderate('community-story', demoIds.stationOpening, {
      hidden: true,
      reason: 'Opening under review.',
    }).expect(200);

    await anonymous.get(`${prefix}/community-stories/${demoIds.stationOpening}`).expect(404);

    const publicList = await anonymous.get(`${prefix}/community-stories`).expect(200);

    assert.equal(
      publicList.body.data.some((item) => item.id === demoIds.stationOpening),
      false,
    );

    const rows = await list('resourceType=community-story&hidden=true').expect(200);
    const row = rows.body.data.find((item) => item.id === demoIds.stationOpening);

    assert.equal(row.title, 'The Last Train at 03:17');
    assert.equal(row.author.displayName, 'StoryFork Admin');
    assert.equal(row.reason, 'Opening under review.');

    const audit = await auditRow('community_starters', demoIds.stationOpening);

    assert.equal(audit.moderated_by, demoIds.admin);

    await moderate('community-story', demoIds.stationOpening, { hidden: false }).expect(200);

    await anonymous.get(`${prefix}/community-stories/${demoIds.stationOpening}`).expect(200);

    const draft = await pool.query(
      `
      INSERT INTO community_starters (author_id, title, description, genre, opening_body)
      VALUES ($1, 'A Draft Opening', 'A draft opening that moderation must not reach.',
        'fantasy', $2)
      RETURNING id
      `,
      [
        demoIds.admin,
        'This draft opening body is long enough to satisfy the opening constraint. '.repeat(2),
      ],
    );

    await moderate('community-story', draft.rows[0].id, {
      hidden: true,
      reason: 'Drafts are private',
    }).expect(404);
  } finally {
    await pool.query(
      `
      UPDATE community_starters
      SET hidden_at = NULL, moderation_reason = NULL
      WHERE id = $1
      `,
      [demoIds.stationOpening],
    );
  }
});

test('continuations can be hidden and leave the available part count', async () => {
  assert.equal(await partCount(demoIds.stationOpening), 4);

  try {
    await moderate('community-part', parts.letTrainPass, {
      hidden: true,
      reason: 'Contains offensive language',
    }).expect(200);

    assert.equal(await partCount(demoIds.stationOpening), 3);

    const audit = await auditRow('community_parts', parts.letTrainPass);

    assert.equal(audit.status, 'published');
    assert.equal(audit.moderated_by, demoIds.admin);
    assert.ok(audit.hidden_at);

    const rows = await list('resourceType=community-part&hidden=true').expect(200);
    const row = rows.body.data.find((item) => item.id === parts.letTrainPass);

    assert.deepEqual(
      { ...row, hiddenAt: Boolean(row.hiddenAt) },
      {
        id: parts.letTrainPass,
        resourceType: 'community-part',
        title: 'Let the Train Pass',
        status: 'hidden',
        hiddenAt: true,
        author: { id: demoIds.memberB, displayName: 'Rowan Ash' },
        reason: 'Contains offensive language',
        communityStory: { id: demoIds.stationOpening, title: 'The Last Train at 03:17' },
      },
    );

    const forestRows = await list('resourceType=community-part&q=footbridge').expect(200);

    assert.deepEqual(forestRows.body.data[0].communityStory, {
      id: demoIds.forestOpening,
      title: 'The Map That Remembered',
    });

    const openingRows = await list('resourceType=community-story').expect(200);

    assert.ok(openingRows.body.data.length > 0);
    assert.ok(openingRows.body.data.every((item) => !('communityStory' in item)));

    const hiddenAudit = await auditRow('community_parts', parts.letTrainPass);

    await moderate('community-part', parts.letTrainPass, { hidden: false }).expect(200);

    assert.equal(await partCount(demoIds.stationOpening), 4);
    assert.equal(
      await updatedAfter('community_parts', parts.letTrainPass, hiddenAudit.updated_text),
      true,
    );
    assert.equal(
      (await auditRow('community_parts', parts.letTrainPass)).moderated_by,
      demoIds.admin,
    );
  } finally {
    await pool.query(
      `
      UPDATE community_parts
      SET hidden_at = NULL, moderation_reason = NULL
      WHERE id = $1
      `,
      [parts.letTrainPass],
    );
  }
});

test('the continuation list is paginated', async () => {
  const firstPage = await list('resourceType=community-part&pageSize=2').expect(200);

  assert.equal(firstPage.body.data.length, 2);
  assert.equal(firstPage.body.pagination.total, 5);
  assert.equal(firstPage.body.pagination.totalPages, 3);

  const lastPage = await list('resourceType=community-part&pageSize=2&page=3').expect(200);

  assert.equal(lastPage.body.data.length, 1);
});

test('parts of a deleted opening are neither listed nor moderated', async () => {
  const opening = await pool.query(
    `
    INSERT INTO community_starters
      (author_id, title, description, genre, opening_body, status, published_at)
    VALUES ($1, 'A Removed Opening', 'An opening that the admin removed later on.',
      'mystery', $2, 'published', now())
    RETURNING id
    `,
    [
      demoIds.admin,
      'This opening body is long enough to satisfy the opening length constraint. '.repeat(2),
    ],
  );

  const part = await pool.query(
    `
    INSERT INTO community_parts (starter_id, author_id, title, body, depth)
    VALUES ($1, $2, 'Orphaned Reply', $3, 1)
    RETURNING id
    `,
    [
      opening.rows[0].id,
      demoIds.memberA,
      'This continuation belongs to an opening that the admin removed afterwards. '.repeat(2),
    ],
  );

  await pool.query("UPDATE community_starters SET status = 'deleted' WHERE id = $1", [
    opening.rows[0].id,
  ]);

  const rows = await list('resourceType=community-part&pageSize=50').expect(200);

  assert.equal(
    rows.body.data.some((item) => item.id === part.rows[0].id),
    false,
  );

  await moderate('community-part', part.rows[0].id, {
    hidden: true,
    reason: 'Orphaned content',
  }).expect(404);
});

test('author-deleted continuations are never restored by moderation', async () => {
  await moderate('community-part', parts.conductor, {
    hidden: true,
    reason: 'Hidden before the author deleted it',
  }).expect(200);

  await pool.query("UPDATE community_parts SET status = 'deleted' WHERE id = $1", [
    parts.conductor,
  ]);

  const unhide = await moderate('community-part', parts.conductor, { hidden: false }).expect(404);

  assert.equal(unhide.body.error.code, 'NOT_FOUND');

  await moderate('community-part', parts.conductor, {
    hidden: true,
    reason: 'Trying again after deletion',
  }).expect(404);

  const audit = await auditRow('community_parts', parts.conductor);

  assert.equal(audit.status, 'deleted');
  assert.equal(audit.moderation_reason, 'Hidden before the author deleted it');

  const rows = await list('resourceType=community-part&pageSize=50').expect(200);
  const ids = rows.body.data.map((item) => item.id);

  assert.equal(ids.includes(parts.conductor), false);
  assert.equal(ids.includes(parts.stationHome), true);

  const child = await auditRow('community_parts', parts.stationHome);

  assert.equal(child.status, 'published');
});
