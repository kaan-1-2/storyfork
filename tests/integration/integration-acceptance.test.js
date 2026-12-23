import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { migrate } from '../../database/migrate.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { demoIds } from '../../database/seeds/content.js';
import { testConfig } from '../helpers/config.js';
import { createApiClient } from '../../frontend/src/api/client.js';
import { createCommunityApi } from '../../frontend/src/api/community.js';
import { createPersonalAreaApi } from '../../frontend/src/api/personal-area.js';

const schema = `sf10_${randomUUID().replaceAll('-', '')}`;
const password = randomBytes(24).toString('hex');
const origin = 'http://localhost:5173';
const text =
  'A traveler followed a lantern across a quiet river. At the bridge, a letter offered two different paths through the trees. Each path could lead to a new ending, and another voice was ready to continue the story.';
let basePool, pool, app, server, baseUrl, a, b, admin, guest;

function actor() {
  let cookie = '';
  const client = createApiClient({
    fetchImpl: async (path, options) => {
      const response = await fetch(baseUrl + path, {
        ...options,
        headers: { ...options.headers, Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
      });
      const cookies = response.headers.getSetCookie();
      if (cookies.length) cookie = cookies.at(-1).split(';')[0];
      return response;
    },
  });
  return {
    client,
    community: createCommunityApi(client),
    personal: createPersonalAreaApi(client),
    cookie: () => cookie,
  };
}
const send = (who, path, method, body) =>
  who.client.request('/api/v1' + path, { method, ...(body === undefined ? {} : { body }) });
const get = (who, path) => who.client.getJson('/api/v1' + path);
const rejected = (operation, status) =>
  assert.rejects(operation, (error) => error.status === status);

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
    config: testConfig(),
    authOptions: {
      schemaName: schema,
      limits: { session: { limit: 1000, windowMs: 60000 }, login: { limit: 100, windowMs: 60000 } },
    },
  });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  a = actor();
  b = actor();
  admin = actor();
  guest = actor();
  for (const [who, email] of [
    [a, 'mira@example.test'],
    [b, 'rowan@example.test'],
    [admin, 'admin@example.test'],
  ])
    await send(who, '/auth/login', 'POST', { email, password });
});
after(async () => {
  app?.locals.closeAuthentication();
  if (server)
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeIdleConnections();
    });
  await pool?.end();
  if (basePool) {
    try {
      await basePool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await basePool.end();
    }
  }
});

test('A03-A11: both integrated journeys agree across actual frontend clients, public API, library and database', async () => {
  const story = await send(a, '/stories', 'POST', {
    title: 'A lantern at the crossroads',
    description: text,
    genre: 'fantasy',
  });
  const start = await send(a, `/stories/${story.id}/chapters`, 'POST', {
    title: 'A choice at the river',
    body: text,
    isEnding: false,
  });
  const endings = [];
  for (const title of ['The letters arrive', 'The lantern returns'])
    endings.push(
      await send(a, `/stories/${story.id}/chapters`, 'POST', { title, body: text, isEnding: true }),
    );
  await send(a, `/stories/${story.id}`, 'PATCH', { startChapterId: start.id });
  await rejected(send(a, `/stories/${story.id}/publish`, 'POST'), 400);
  const choices = [];
  for (let i = 0; i < 2; i++)
    choices.push(
      await send(a, `/chapters/${start.id}/choices`, 'POST', {
        label: `Follow route ${i + 1}`,
        targetChapterId: endings[i].id,
        position: i + 1,
      }),
    );
  await send(a, `/stories/${story.id}/publish`, 'POST');
  const publicStory = await get(guest, `/stories/${story.id}`);
  assert.equal(publicStory.chapterCount, 3);
  assert.equal(Object.hasOwn(publicStory, 'chapters'), false);
  await b.personal.saveFavorite(story.id);
  for (let route = 0; route < 2; route++) {
    const run = await send(b, `/stories/${story.id}/playthroughs`, 'POST', {
      clientRequestId: randomUUID(),
    });
    const payload = { choiceId: choices[route].id, expectedStep: 0, clientRequestId: randomUUID() };
    const completed = await send(b, `/playthroughs/${run.id}/choices`, 'POST', payload);
    assert.equal(completed.currentChapter.id, endings[route].id);
    assert.equal(completed.status, 'completed');
    const retry = await send(b, `/playthroughs/${run.id}/choices`, 'POST', payload);
    assert.deepEqual(retry, completed);
    const reloaded = await get(b, `/playthroughs/${run.id}`);
    assert.equal(reloaded.endingChapterId, endings[route].id);
    const progress = await b.personal.listLibrary('progress');
    assert.equal(progress.data.find((row) => row.story.id === story.id).playthroughId, run.id);
  }
  const stats = await get(a, `/stories/${story.id}/stats`);
  const rows = (
    await pool.query(
      "SELECT count(*)::int starts,count(*) FILTER(WHERE status='completed')::int completions FROM playthroughs WHERE story_id=$1",
      [story.id],
    )
  ).rows[0];
  assert.equal(stats.starts, rows.starts);
  assert.equal(stats.completions, rows.completions);
  assert.deepEqual(
    stats.endings.map((row) => row.count),
    [1, 1],
  );
  assert.equal(
    (await a.personal.listLibrary('favorites')).data.some((row) => row.id === story.id),
    false,
  );
  assert.equal(
    (await b.personal.listLibrary('favorites')).data.some((row) => row.id === story.id),
    true,
  );
  await rejected(
    send(a, `/chapters/${start.id}`, 'PATCH', { title: 'An impermissible rewrite' }),
    409,
  );

  const opening = await send(admin, '/admin/community-stories', 'POST', {
    title: 'The shared river opening',
    description: text,
    genre: 'mystery',
    openingBody: text,
  });
  await rejected(get(guest, `/community-stories/${opening.id}`), 404);
  await send(admin, `/admin/community-stories/${opening.id}`, 'PATCH', { status: 'published' });
  const input = {
    parentPartId: null,
    title: 'The first voice',
    body: text,
    isEnding: false,
    clientRequestId: randomUUID(),
  };
  const parent = await a.community.createPart(opening.id, input);
  await a.community.updatePart(parent.id, { title: 'The first voice revised' });
  const next = {
    ...input,
    parentPartId: parent.id,
    title: 'The second voice',
    clientRequestId: randomUUID(),
  };
  const replies = await Promise.all([
    b.community.createPart(opening.id, next),
    b.community.createPart(opening.id, next),
  ]);
  assert.equal(replies[0].id, replies[1].id);
  const child = replies[0];
  const sibling = await b.community.createPart(opening.id, {
    ...input,
    title: 'Another beginning',
    clientRequestId: randomUUID(),
  });
  await rejected(
    a.community.updatePart(parent.id, { title: 'Cannot overwrite a continued part' }),
    409,
  );
  await b.personal.saveBookmark(opening.id, child.id);
  const path = await guest.community.getPath(child.id);
  assert.deepEqual(
    path.parts.map((part) => part.author.id),
    [demoIds.memberA, demoIds.memberB],
  );
  const sql = (
    await pool.query(
      'SELECT id,parent_part_id FROM community_parts WHERE starter_id=$1 ORDER BY depth,id',
      [opening.id],
    )
  ).rows;
  assert.equal(sql.length, 3);
  assert.equal(sql.find((row) => row.id === child.id).parent_part_id, parent.id);
  assert.equal(sql.find((row) => row.id === sibling.id).parent_part_id, null);
  await send(admin, `/admin/moderation/community-part/${parent.id}`, 'PATCH', {
    hidden: true,
    reason: 'Acceptance placeholder verification.',
  });
  const hidden = await guest.community.getPath(child.id);
  assert.equal(hidden.parts[0].title, null);
  assert.equal(hidden.parts[1].body, text);
  await a.community.deletePart(parent.id);
  assert.equal((await guest.community.getPath(child.id)).parts[0].status, 'deleted');
  const bookmarks = await b.personal.listLibrary('bookmarks');
  assert.equal(bookmarks.data.find((row) => row.story.id === opening.id).partId, child.id);
  await send(admin, `/admin/moderation/community-story/${opening.id}`, 'PATCH', {
    hidden: true,
    reason: 'Acceptance opening redaction verification.',
  });
  await rejected(guest.community.getPath(child.id), 404);
  assert.equal(
    (await b.personal.listLibrary('bookmarks')).data.some((row) => row.story.id === opening.id),
    false,
  );
  const contribution = (await a.personal.listContributions()).data.find(
    (row) => row.part.id === parent.id,
  );
  assert.equal(contribution.openingAvailable, false);
  assert.equal(contribution.story.title, null);
  assert.equal(contribution.part.body, null);
  await send(admin, `/admin/moderation/community-story/${opening.id}`, 'PATCH', { hidden: false });
});

async function domainSnapshot() {
  const tables = [
    'stories',
    'chapters',
    'choices',
    'playthroughs',
    'playthrough_choices',
    'favorites',
    'community_starters',
    'community_parts',
    'community_bookmarks',
    'idempotency_requests',
  ];
  const result = {};
  for (const table of tables) {
    const rows = await pool.query(
      `SELECT to_jsonb(t) value FROM ${table} t ORDER BY to_jsonb(t)::text`,
    );
    result[table] = rows.rows.map((row) => row.value);
  }
  return result;
}

test('A15: every mutation family rejects anonymous, invalid CSRF/origin and cross-owner writes without domain changes', async () => {
  const published = await send(a, '/stories', 'POST', {
    title: 'A published security fixture',
    description: text,
    genre: 'fantasy',
  });
  const first = await send(a, `/stories/${published.id}/chapters`, 'POST', {
    title: 'Security fixture start',
    body: text,
    isEnding: false,
  });
  const last = await send(a, `/stories/${published.id}/chapters`, 'POST', {
    title: 'Security fixture ending',
    body: text,
    isEnding: true,
  });
  await send(a, `/chapters/${first.id}/choices`, 'POST', {
    label: 'Complete this fixture',
    targetChapterId: last.id,
    position: 1,
  });
  await send(a, `/stories/${published.id}`, 'PATCH', { startChapterId: first.id });
  await send(a, `/stories/${published.id}/publish`, 'POST');
  const opening = await send(admin, '/admin/community-stories', 'POST', {
    title: 'A security opening fixture',
    description: text,
    genre: 'mystery',
    openingBody: text,
  });
  await send(admin, `/admin/community-stories/${opening.id}`, 'PATCH', { status: 'published' });
  const flow = { story: published, opening };
  const draft = await send(a, '/stories', 'POST', {
    title: 'A private acceptance draft',
    description: text,
    genre: 'fantasy',
  });
  const chapter = await send(a, `/stories/${draft.id}/chapters`, 'POST', {
    title: 'Private start',
    body: text,
    isEnding: false,
  });
  const ending = await send(a, `/stories/${draft.id}/chapters`, 'POST', {
    title: 'Private ending',
    body: text,
    isEnding: true,
  });
  const choice = await send(a, `/chapters/${chapter.id}/choices`, 'POST', {
    label: 'A private choice',
    targetChapterId: ending.id,
    position: 1,
  });
  const run = await send(a, `/stories/${flow.story.id}/playthroughs`, 'POST', {
    clientRequestId: randomUUID(),
  });
  const part = await a.community.createPart(flow.opening.id, {
    parentPartId: null,
    title: 'A private ownership fixture',
    body: text,
    isEnding: false,
    clientRequestId: randomUUID(),
  });
  const operations = [
    ['POST', '/stories', { title: 'Unauthorized story', description: text, genre: 'fantasy' }, a],
    ['PATCH', `/stories/${draft.id}`, { title: 'Unauthorized title' }, a],
    ['DELETE', `/stories/${draft.id}`, undefined, a],
    [
      'POST',
      `/stories/${draft.id}/chapters`,
      { title: 'Unauthorized chapter', body: text, isEnding: true },
      a,
    ],
    ['PATCH', `/chapters/${chapter.id}`, { title: 'Unauthorized chapter title' }, a],
    ['DELETE', `/chapters/${ending.id}`, undefined, a],
    [
      'POST',
      `/chapters/${chapter.id}/choices`,
      { label: 'Unauthorized choice', targetChapterId: ending.id, position: 2 },
      a,
    ],
    ['PATCH', `/choices/${choice.id}`, { label: 'Unauthorized label' }, a],
    ['DELETE', `/choices/${choice.id}`, undefined, a],
    ['POST', `/stories/${flow.story.id}/playthroughs`, { clientRequestId: randomUUID() }, a],
    [
      'POST',
      `/playthroughs/${run.id}/choices`,
      { choiceId: run.choices[0].id, expectedStep: 0, clientRequestId: randomUUID() },
      a,
    ],
    [
      'POST',
      `/community-stories/${flow.opening.id}/parts`,
      {
        parentPartId: null,
        title: 'Unauthorized part',
        body: text,
        isEnding: false,
        clientRequestId: randomUUID(),
      },
      a,
    ],
    ['PATCH', `/community-parts/${part.id}`, { title: 'Unauthorized part title' }, a],
    ['DELETE', `/community-parts/${part.id}`, undefined, a],
    ['PUT', `/me/favorites/${flow.story.id}`, undefined, a],
    ['DELETE', `/me/favorites/${flow.story.id}`, undefined, a],
    ['PUT', `/me/bookmarks/${flow.opening.id}`, { partId: null }, a],
    ['DELETE', `/me/bookmarks/${flow.opening.id}`, undefined, a],
    [
      'POST',
      '/admin/community-stories',
      { title: 'Unauthorized opening', description: text, genre: 'fantasy', openingBody: text },
      admin,
    ],
    [
      'PATCH',
      `/admin/moderation/story/${flow.story.id}`,
      { hidden: true, reason: 'Unauthorized moderation.' },
      admin,
    ],
  ];
  const before = await domainSnapshot();
  for (const [method, path, body, who] of operations) {
    for (const scenario of ['anonymous', 'missing-token', 'wrong-token', 'wrong-origin']) {
      const token = (await who.client.getSession()).csrfToken;
      const response = await fetch(baseUrl + '/api/v1' + path, {
        method,
        headers: {
          Origin: scenario === 'wrong-origin' ? 'https://untrusted.example' : origin,
          ...(scenario === 'anonymous' ? {} : { Cookie: who.cookie() }),
          ...(scenario === 'missing-token'
            ? {}
            : { 'X-CSRF-Token': scenario === 'wrong-token' ? 'invalid-token' : token }),
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      assert.equal(
        response.status,
        scenario === 'anonymous' ? 401 : 403,
        `${scenario}: ${method} ${path}`,
      );
    }
  }
  for (const path of [
    `/stories/${draft.id}/editor`,
    `/playthroughs/${run.id}`,
    `/stories/${flow.story.id}/stats`,
  ])
    await rejected(get(b, path), 404);
  for (const [method, path, body] of operations.filter(([, path]) =>
    /^\/(stories\/[^/]+($|\/chapters)|chapters\/|choices\/|playthroughs\/|community-parts\/)/.test(
      path,
    ),
  )) {
    if (path.endsWith('/playthroughs')) continue;
    await rejected(send(b, path, method, body), 404);
  }
  await rejected(
    send(b, '/admin/community-stories', 'POST', {
      title: 'Role spoofing attempt',
      description: text,
      genre: 'fantasy',
      openingBody: text,
      role: 'admin',
    }),
    403,
  );
  await rejected(
    send(b, `/me/bookmarks/${flow.opening.id}`, 'PUT', { partId: null, userId: demoIds.memberA }),
    400,
  );
  assert.deepEqual(await domainSnapshot(), before);
});
