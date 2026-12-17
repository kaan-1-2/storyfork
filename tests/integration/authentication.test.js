import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import request from 'supertest';
import { loadEnvironment } from '../../backend/src/config.js';
import { createPool } from '../../backend/src/repositories/database.js';
import { createApp } from '../../backend/src/app.js';
import { requireOwner } from '../../backend/src/middleware/access.js';
import { verifyPassword } from '../../backend/src/services/passwords.js';
import { migrate } from '../../database/migrate.js';
import { assertSafeTestDatabase } from '../../database/test-safety.js';
import { seedDemo } from '../../database/seeds/demo.js';
import { demoIds } from '../../database/seeds/content.js';
import { testConfig } from '../helpers/config.js';
import { removeTemporaryDirectory } from '../helpers/temporary-directory.js';

const origin = 'http://localhost:5173';
const { Router } = createRequire(new URL('../../backend/package.json', import.meta.url))('express');
const schema = `sf02_${randomUUID().replaceAll('-', '')}`;
const credentials = {
  adminEmail: 'admin@example.test',
  adminPassword: randomBytes(18).toString('hex'),
  memberPassword: randomBytes(18).toString('hex'),
};
const config = testConfig();
const applications = [];
let basePool, pool;

before(async () => {
  loadEnvironment();
  const url = assertSafeTestDatabase();
  basePool = createPool(url);
  await basePool.query(`CREATE SCHEMA "${schema}"`);
  pool = createPool(url, { options: `-c search_path=${schema},public` });
  await migrate(pool);
  await seedDemo(pool, credentials);
});
after(async () => {
  for (const app of applications) app.locals.closeAuthentication();
  await pool?.end();
  if (basePool) {
    try {
      await basePool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await basePool.end();
    }
  }
});

function application(overrides = {}, authOptions = {}, appOptions = {}) {
  const probes = Router();
  probes.get('/me/probe', (req, res) => res.json({ data: { userId: req.user.id } }));
  probes.post('/me/probe', (req, res) => res.json({ data: { userId: req.user.id } }));
  probes.get('/admin/probe', (_req, res) => res.json({ data: { admin: true } }));
  probes.get(
    '/owned/:id',
    requireOwner(async (req) => {
      const { rows } = await pool.query('SELECT id,author_id FROM stories WHERE id=$1', [
        req.params.id,
      ]);
      return rows[0] ? { id: rows[0].id, ownerId: rows[0].author_id } : null;
    }),
    (_req, res) => res.json({ data: { id: res.locals.resource.id } }),
  );
  const app = createApp({
    pool,
    config: { ...config, ...overrides },
    authOptions: {
      schemaName: schema,
      limits: {
        session: { limit: 500, windowMs: 60000 },
        register: { limit: 100, windowMs: 60000 },
        login: { limit: 100, windowMs: 60000 },
      },
      ...authOptions,
    },
    featureRoutes: [probes],
    frontendDist: appOptions.frontendDist,
  });
  applications.push(app);
  return app;
}
async function bootstrap(agent) {
  const response = await agent.get('/api/v1/auth/session').expect(200);
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.match(response.body.data.csrfToken, /^[a-f0-9]{64}$/);
  return response;
}
function post(agent, path, token, body) {
  const req = agent.post(`/api/v1${path}`).set('Origin', origin).set('X-CSRF-Token', token);
  return body === undefined ? req : req.send(body);
}
async function login(agent, email = 'mira@example.test', password = credentials.memberPassword) {
  const session = await bootstrap(agent);
  return post(agent, '/auth/login', session.body.data.csrfToken, { email, password }).expect(200);
}
function cookie(response) {
  return response.headers['set-cookie']
    .find((value) => value.startsWith('storyfork.sid='))
    .split(';')[0];
}
function sid(value) {
  return decodeURIComponent(value.slice(value.indexOf('=') + 1))
    .slice(2)
    .split('.')[0];
}

test('registration normalizes identity, hashes a non-trimmed password, and rotates the anonymous session', async () => {
  const app = application(),
    agent = request.agent(app);
  const initial = await bootstrap(agent),
    oldCookie = cookie(initial);
  const email = `reader-${randomUUID()}@example.test`,
    password = ` ${randomBytes(12).toString('hex')} `;
  const result = await post(agent, '/auth/register', initial.body.data.csrfToken, {
    displayName: '  A New Reader  ',
    email: ` ${email.toUpperCase()} `,
    password,
  }).expect(201);
  assert.equal(result.body.data.user.role, 'member');
  assert.equal(result.body.data.user.email, email);
  assert.equal(result.body.data.user.displayName, 'A New Reader');
  assert.notEqual(cookie(result), oldCookie);
  assert.notEqual(result.body.data.csrfToken, initial.body.data.csrfToken);
  const row = (
    await pool.query('SELECT password_hash FROM users WHERE id=$1', [result.body.data.user.id])
  ).rows[0];
  assert.ok(await verifyPassword(password, row.password_hash));
  assert.equal(await verifyPassword(password.trim(), row.password_hash), false);
  assert.ok(!JSON.stringify(result.body).includes('password'));
  await agent.get('/api/v1/me/probe').expect(200);
  const replay = await request(app)
    .get('/api/v1/auth/session')
    .set('Cookie', oldCookie)
    .expect(200);
  assert.equal(replay.body.data.user, null);
  assert.match(result.headers['set-cookie'][0], /HttpOnly/);
  assert.match(result.headers['set-cookie'][0], /SameSite=Lax/);
  assert.match(result.headers['set-cookie'][0], /Path=\//);
});

test('login rejects bad credentials generically, rotates tokens, and refuses login while signed in', async () => {
  const app = application(),
    agent = request.agent(app),
    initial = await bootstrap(agent);
  const unknown = await post(agent, '/auth/login', initial.body.data.csrfToken, {
    email: 'nobody@example.test',
    password: 'incorrect-password',
  }).expect(401);
  const wrong = await post(agent, '/auth/login', initial.body.data.csrfToken, {
    email: 'mira@example.test',
    password: 'incorrect-password',
  }).expect(401);
  assert.deepEqual(unknown.body, wrong.body);
  const success = await post(agent, '/auth/login', initial.body.data.csrfToken, {
    email: 'MIRA@EXAMPLE.TEST',
    password: credentials.memberPassword,
  }).expect(200);
  assert.equal(success.body.data.user.id, demoIds.memberA);
  assert.notEqual(success.body.data.csrfToken, initial.body.data.csrfToken);
  await post(agent, '/me/probe', initial.body.data.csrfToken, {}).expect(403);
  await post(agent, '/auth/login', success.body.data.csrfToken, {
    email: 'mira@example.test',
    password: credentials.memberPassword,
  }).expect(409);
});

test('registration rejects privilege fields, oversized UTF-8 passwords, and malformed bodies without user writes', async () => {
  const app = application(),
    agent = request.agent(app),
    initial = await bootstrap(agent),
    token = initial.body.data.csrfToken;
  const before = (await pool.query('SELECT count(*)::int AS count FROM users')).rows[0].count;
  const input = {
    displayName: 'Reader',
    email: `invalid-${randomUUID()}@example.test`,
    password: 'valid-test-password',
  };
  for (const field of ['role', 'passwordHash', 'userId'])
    await post(agent, '/auth/register', token, { ...input, [field]: 'admin' }).expect(400);
  await post(agent, '/auth/register', token, { ...input, password: '🔑'.repeat(19) }).expect(400);
  await post(agent, '/auth/register', token, []).expect(400);
  await post(agent, '/auth/register', token, { ...input, email: { address: 'bad' } }).expect(400);
  assert.equal(
    (await pool.query('SELECT count(*)::int AS count FROM users')).rows[0].count,
    before,
  );
});

test('duplicate normalized email races create exactly one member', async () => {
  const app = application(),
    a = request.agent(app),
    b = request.agent(app);
  const [sa, sb] = await Promise.all([bootstrap(a), bootstrap(b)]);
  const email = `race-${randomUUID()}@example.test`,
    data = { displayName: 'Race Reader', email, password: 'race-test-password' };
  const responses = await Promise.all([
    post(a, '/auth/register', sa.body.data.csrfToken, data),
    post(b, '/auth/register', sb.body.data.csrfToken, { ...data, email: email.toUpperCase() }),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await pool.query('SELECT id FROM users WHERE email=$1', [email])).rowCount, 1);
  assert.equal(responses.find((r) => r.status === 409).body.error.code, 'EMAIL_IN_USE');
});

test('CSRF rejects absent or malformed tokens and untrusted or absent origins without writes', async () => {
  const app = application(),
    agent = request.agent(app),
    initial = await bootstrap(agent);
  const before = (await pool.query('SELECT count(*)::int AS count FROM users')).rows[0].count;
  const body = {
    displayName: 'CSRF Reader',
    email: `csrf-${randomUUID()}@example.test`,
    password: 'csrf-test-password',
  };
  await agent.post('/api/v1/auth/register').set('Origin', origin).send(body).expect(403);
  await agent
    .post('/api/v1/auth/register')
    .set('X-CSRF-Token', initial.body.data.csrfToken)
    .send(body)
    .expect(403);
  await agent
    .post('/api/v1/auth/register')
    .set('Origin', 'https://untrusted.example')
    .set('X-CSRF-Token', initial.body.data.csrfToken)
    .send(body)
    .expect(403);
  await post(agent, '/auth/register', 'a'.repeat(64), body).expect(403);
  await post(agent, '/auth/register', 'z'.repeat(200), body).expect(403);
  await post(agent, '/auth/register', 'é'.repeat(64), body).expect(403);
  assert.equal(
    (await pool.query('SELECT count(*)::int AS count FROM users')).rows[0].count,
    before,
  );
});

test('protected routes enforce authentication before CSRF, administrator role, and ownership', async () => {
  const app = application(),
    member = request.agent(app),
    admin = request.agent(app),
    other = request.agent(app);
  await request(app).get('/api/v1/me/probe').expect(401);
  await request(app).get('/api/v1/admin/probe').expect(401);
  await request(app).post('/api/v1/me/probe').send({}).expect(401);
  await request(app).get(`/api/v1/owned/${demoIds.publishedStory}`).expect(401);
  const signed = await login(member);
  await member.get('/api/v1/admin/probe').expect(403);
  await member.get(`/api/v1/owned/${demoIds.publishedStory}`).expect(200);
  await login(other, 'rowan@example.test');
  await other.get(`/api/v1/owned/${demoIds.publishedStory}`).expect(404);
  await member.post('/api/v1/me/probe').set('Origin', origin).send({}).expect(403);
  await post(member, '/me/probe', signed.body.data.csrfToken, {}).expect(200);
  await login(admin, credentials.adminEmail, credentials.adminPassword);
  await admin.get('/api/v1/admin/probe').expect(200);
  await admin.get(`/api/v1/owned/${demoIds.publishedStory}`).expect(404);
});

test('database role changes take effect without trusting a cached session role', async () => {
  const app = application(),
    admin = request.agent(app);
  await login(admin, credentials.adminEmail, credentials.adminPassword);
  try {
    await pool.query("UPDATE users SET role='member' WHERE id=$1", [demoIds.admin]);
    await admin.get('/api/v1/admin/probe').expect(403);
    assert.equal((await bootstrap(admin)).body.data.user.role, 'member');
  } finally {
    await pool.query("UPDATE users SET role='admin' WHERE id=$1", [demoIds.admin]);
  }
});

test('sessions do not slide; absolute expiry and expired database rows reject access', async () => {
  const app = application(),
    agent = request.agent(app);
  const signed = await login(agent),
    key = sid(cookie(signed));
  const first = (await pool.query('SELECT expire,sess FROM sessions WHERE sid=$1', [key])).rows[0];
  await bootstrap(agent);
  const second = (await pool.query('SELECT expire,sess FROM sessions WHERE sid=$1', [key])).rows[0];
  assert.equal(second.expire.getTime(), first.expire.getTime());
  assert.equal(second.sess.absoluteExpiresAt, first.sess.absoluteExpiresAt);
  assert.ok(first.sess.absoluteExpiresAt > Date.now() + 6 * 24 * 60 * 60 * 1000);
  await pool.query(
    "UPDATE sessions SET sess=jsonb_set(sess::jsonb,'{absoluteExpiresAt}','0'::jsonb)::json WHERE sid=$1",
    [key],
  );
  await agent.get('/api/v1/me/probe').expect(401);
  const expired = request.agent(app),
    loginAgain = await login(expired);
  await pool.query("UPDATE sessions SET expire=now()-interval '1 second' WHERE sid=$1", [
    sid(cookie(loginAgain)),
  ]);
  await expired.get('/api/v1/me/probe').expect(401);
});

test('logout destroys server state, clears the cookie, and safely repeats with a fresh session', async () => {
  const app = application(),
    agent = request.agent(app),
    signed = await login(agent),
    oldCookie = cookie(signed);
  const result = await post(agent, '/auth/logout', signed.body.data.csrfToken).expect(204);
  assert.match(result.headers['set-cookie'][0], /Expires=Thu, 01 Jan 1970/);
  assert.equal(
    (await pool.query('SELECT sid FROM sessions WHERE sid=$1', [sid(oldCookie)])).rowCount,
    0,
  );
  await request(app).get('/api/v1/me/probe').set('Cookie', oldCookie).expect(401);
  const fresh = await bootstrap(agent);
  assert.equal(fresh.body.data.user, null);
  await post(agent, '/auth/logout', fresh.body.data.csrfToken).expect(204);
});

test('auth limits reject repeated attempts with Retry-After and ignore spoofed forwarded IPs', async () => {
  const app = application(
    {},
    {
      limits: {
        session: { limit: 30, windowMs: 60000 },
        login: { limit: 2, windowMs: 60000 },
        register: { limit: 1, windowMs: 60000 },
      },
    },
  );
  const agent = request.agent(app),
    session = await bootstrap(agent),
    token = session.body.data.csrfToken;
  for (let i = 0; i < 2; i++)
    await post(agent, '/auth/login', token, {
      email: 'nobody@example.test',
      password: 'wrong-test-password',
    })
      .set('X-Forwarded-For', `203.0.113.${i + 1}`)
      .expect(401);
  const result = await post(agent, '/auth/login', token, {
    email: 'nobody@example.test',
    password: 'wrong-test-password',
  })
    .set('X-Forwarded-For', '203.0.113.88')
    .expect(429);
  assert.equal(result.body.error.code, 'RATE_LIMITED');
  assert.ok(Number(result.headers['retry-after']) > 0);
  const one = await post(agent, '/auth/register', token, {
    displayName: 'Limit Reader',
    email: `limit-${randomUUID()}@example.test`,
    password: 'limit-test-password',
  }).expect(201);
  const second = request.agent(app),
    other = await bootstrap(second);
  await post(second, '/auth/register', other.body.data.csrfToken, {
    displayName: 'Other Reader',
    email: `limit-${randomUUID()}@example.test`,
    password: 'limit-test-password',
  }).expect(429);
  assert.equal(one.body.data.user.role, 'member');
});

test('production cookies require Secure and an explicitly trusted TLS proxy', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'storyfork-auth-static-'));
  try {
    await writeFile(
      path.join(directory, 'index.html'),
      '<!doctype html><title>Authentication test fixture</title>',
    );
    const app = application(
      {
        nodeEnv: 'production',
        publicOrigin: 'https://storyfork.example.test',
        trustProxy: 1,
      },
      {},
      { frontendDist: directory },
    );
    const response = await request(app)
      .get('/api/v1/auth/session')
      .set('X-Forwarded-Proto', 'https')
      .expect(200);
    assert.match(cookie(response), /^storyfork.sid=/);
    assert.match(response.headers['set-cookie'][0], /; Secure/);
    assert.match(response.headers['set-cookie'][0], /; HttpOnly/);
    const untrusted = application(
      {
        nodeEnv: 'production',
        publicOrigin: 'https://storyfork.example.test',
        trustProxy: false,
      },
      {},
      { frontendDist: directory },
    );
    const plain = await request(untrusted)
      .get('/api/v1/auth/session')
      .set('X-Forwarded-Proto', 'https')
      .expect(200);
    assert.equal(plain.headers['set-cookie'], undefined);
  } finally {
    await removeTemporaryDirectory(directory);
  }
});

test('a real backend process restart preserves a PostgreSQL-backed authenticated session', async () => {
  let child;
  async function start() {
    child = fork(new URL('../helpers/auth-server.js', import.meta.url), [], {
      env: {
        ...process.env,
        STORYFORK_TEST_SCHEMA: schema,
        STORYFORK_TEST_SECRET: config.sessionSecret,
      },
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    const [message] = await Promise.race([
      once(child, 'message'),
      once(child, 'exit').then(() => {
        throw new Error('Authentication test server exited before startup.');
      }),
    ]);
    return `http://127.0.0.1:${message.port}`;
  }
  async function stop() {
    if (child && child.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
  try {
    const first = await start(),
      session = await fetch(first + '/api/v1/auth/session'),
      data = await session.json();
    const signed = await fetch(first + '/api/v1/auth/login', {
      method: 'POST',
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        'X-CSRF-Token': data.data.csrfToken,
        Cookie: session.headers.getSetCookie()[0].split(';')[0],
      },
      body: JSON.stringify({ email: 'mira@example.test', password: credentials.memberPassword }),
    });
    assert.equal(signed.status, 200);
    const authCookie = signed.headers.getSetCookie()[0].split(';')[0];
    await stop();
    const second = await start(),
      restored = await fetch(second + '/api/v1/auth/session', { headers: { Cookie: authCookie } });
    assert.equal(restored.status, 200);
    assert.equal((await restored.json()).data.user.id, demoIds.memberA);
  } finally {
    await stop();
  }
});
