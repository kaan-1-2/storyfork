import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { migrate } from '../../database/migrate.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { demoIds } from '../../database/seeds/content.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { testConfig } from '../helpers/config.js';
import { createApiClient } from '../../frontend/src/api/client.js';
import { createCommunityApi } from '../../frontend/src/api/community.js';
import { createPartAttempt } from '../../frontend/src/features/community/community-state.js';

const schema = `sf08_${randomUUID().replaceAll('-', '')}`;
const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};
let basePool, pool, app, server, baseUrl, memberA, memberB, guest;

// A separate cookie jar per browser session, through the exact shared frontend client.
function browserClient() {
  let cookie = '';
  let loseCreateResponse = false;
  const client = createApiClient({
    fetchImpl: async (path, options) => {
      const response = await fetch(new URL(path, baseUrl), {
        ...options,
        headers: {
          ...options.headers,
          Origin: 'http://localhost:5173',
          ...(cookie ? { Cookie: cookie } : {}),
        },
      });
      const setCookie = response.headers.getSetCookie();
      if (setCookie.length) cookie = setCookie.at(-1).split(';')[0];
      if (loseCreateResponse && options.method === 'POST' && path.endsWith('/parts')) {
        loseCreateResponse = false;
        await response.text();
        throw new Error('Simulated lost response after the real server committed.');
      }
      return response;
    },
  });
  return {
    client,
    community: createCommunityApi(client),
    loseNextReply: () => {
      loseCreateResponse = true;
    },
  };
}

before(async () => {
  loadEnvironment();
  const url = assertSafeTestDatabase();
  basePool = createPool(url);
  await basePool.query(`CREATE SCHEMA "${schema}"`);
  pool = createPool(url, { options: `-c search_path=${schema},public` });
  await migrate(pool);
  await seedDemo(pool, credentials);
  app = createApp({ pool, config: testConfig(), authOptions: { schemaName: schema } });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  memberA = browserClient();
  memberB = browserClient();
  guest = browserClient();
  for (const [session, email] of [
    [memberA, 'mira@example.test'],
    [memberB, 'rowan@example.test'],
  ]) {
    await session.client.request('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password: credentials.memberPassword },
    });
  }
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

function values(title) {
  return {
    title,
    body: 'The station lights flickered as a second traveler unfolded the map. A new direction appeared, and the travelers decided to follow it together.',
    isEnding: false,
  };
}
async function opening() {
  return (
    await pool.query(
      "INSERT INTO community_starters(author_id,title,description,genre,opening_body,status,published_at) VALUES ($1,'Frontend client opening','A complete opening for validating the community frontend API.','mystery',$2,'published',now()) RETURNING id",
      [demoIds.admin, values('Opening').body],
    )
  ).rows[0].id;
}

test('two independent frontend sessions write a chain and a sibling, then reconstruct public paths', async () => {
  const id = await opening();
  const a = await memberA.community.createPart(id, createPartAttempt(values('First voice'), null));
  const b = await memberB.community.createPart(id, createPartAttempt(values('Second voice'), a.id));
  const sibling = await memberB.community.createPart(
    id,
    createPartAttempt(values('Another beginning'), null),
  );
  const path = await guest.community.getPath(b.id);
  assert.deepEqual(
    path.parts.map((part) => part.id),
    [a.id, b.id],
  );
  assert.deepEqual(
    path.parts.map((part) => part.author.id),
    [demoIds.memberA, demoIds.memberB],
  );
  const alternatives = await guest.community.listChildren(id);
  assert.deepEqual(
    alternatives.data.map((part) => part.id),
    [a.id, sibling.id],
  );
  assert.equal(path.currentPartId, b.id);
});

test('a response lost after commit can be retried through the frontend without duplicating a part', async () => {
  const id = await opening();
  const draft = values('A reply worth keeping');
  const attempt = createPartAttempt(draft, null);
  memberA.loseNextReply();
  await assert.rejects(
    memberA.community.createPart(id, attempt),
    (error) => error.code === 'NETWORK_ERROR',
  );
  const retried = await memberA.community.createPart(id, createPartAttempt(draft, null, attempt));
  const result = await guest.community.listChildren(id);
  assert.equal(result.pagination.total, 1);
  assert.equal(result.data[0].id, retried.id);
  const saved = await pool.query(
    'SELECT title,body,parent_part_id FROM community_parts WHERE id=$1',
    [retried.id],
  );
  assert.equal(saved.rows[0].title, draft.title);
  assert.equal(saved.rows[0].body, draft.body);
  assert.equal(saved.rows[0].parent_part_id, null);
  const count = await pool.query(
    'SELECT count(*)::int AS n FROM idempotency_requests WHERE client_request_id=$1',
    [attempt.clientRequestId],
  );
  assert.equal(count.rows[0].n, 1);
});

test('pagination keeps the selected parent and returns only its direct alternatives', async () => {
  const id = await opening();
  const parent = await memberA.community.createPart(id, createPartAttempt(values('Parent'), null));
  const first = await memberB.community.createPart(id, createPartAttempt(values('One'), parent.id));
  const second = await memberB.community.createPart(
    id,
    createPartAttempt(values('Two'), parent.id),
  );
  const pageOne = await guest.community.listChildren(id, {
    parentPartId: parent.id,
    page: 1,
    pageSize: 1,
  });
  const pageTwo = await guest.community.listChildren(id, {
    parentPartId: parent.id,
    page: 2,
    pageSize: 1,
  });
  assert.equal(pageOne.data[0].id, first.id);
  assert.equal(pageTwo.data[0].id, second.id);
  assert.equal(pageTwo.pagination.totalPages, 2);
  assert.equal((await guest.community.getPath(second.id)).parts[0].id, parent.id);
});

test('edit locks and deletion placeholders survive the frontend adapters without exposing hidden text', async () => {
  const id = await opening();
  const parent = await memberA.community.createPart(
    id,
    createPartAttempt(values('A private draft title'), null),
  );
  await memberA.community.updatePart(parent.id, { title: 'Updated before the child' });
  const child = await memberB.community.createPart(
    id,
    createPartAttempt(values('The child'), parent.id),
  );
  await assert.rejects(
    memberA.community.updatePart(parent.id, { title: 'Too late' }),
    (error) => error.code === 'PART_LOCKED',
  );
  const locked = await memberA.community.getPath(parent.id);
  assert.equal(locked.parts[0].canEdit, false);
  await memberA.community.deletePart(parent.id);
  const path = await guest.community.getPath(child.id);
  assert.equal(path.parts[0].title, null);
  assert.equal(path.parts[0].body, null);
  assert.equal(path.parts[1].id, child.id);
  assert.equal(JSON.stringify(path).includes('Updated before the child'), false);
});

test('guests read through the adapters but cannot write, and whole-opening hiding rejects every path', async () => {
  const id = await opening();
  const child = await memberA.community.createPart(
    id,
    createPartAttempt(values('A public contribution'), null),
  );
  await assert.rejects(
    guest.community.createPart(id, createPartAttempt(values('Guest attempt'), null)),
    (error) => error.status === 401,
  );
  await pool.query(
    'UPDATE community_starters SET hidden_at=now(),moderation_reason=$2,moderated_by=$3 WHERE id=$1',
    [id, 'Hidden for adapter verification.', demoIds.admin],
  );
  await assert.rejects(guest.community.getOpening(id), (error) => error.status === 404);
  await assert.rejects(memberA.community.getPath(child.id), (error) => error.status === 404);
  await assert.rejects(
    guest.community.listChildren(id, { parentPartId: child.id }),
    (error) => error.status === 404,
  );
});
