import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient } from '../../frontend/src/api/client.js';
import { safeReturnPath } from '../../frontend/src/api/return-path.js';

const anonymous = { user: null, csrfToken: 'anonymous-token' };
const signed = { user: { id: 'member-id', role: 'member' }, csrfToken: 'signed-token' };

test('concurrent mutations bootstrap once and send cookies plus CSRF in the shared client', async () => {
  const calls = [];
  const api = createApiClient({
    fetchImpl: async (path, options) => {
      calls.push({ path, options });
      return Response.json({ data: path.endsWith('/session') ? anonymous : { saved: true } });
    },
  });
  await Promise.all([
    api.request('/api/v1/me/one', { method: 'POST', body: { text: 'first' } }),
    api.request('/api/v1/me/two', { method: 'PUT', body: { text: 'second' } }),
  ]);
  assert.equal(calls.filter((call) => call.path.endsWith('/session')).length, 1);
  for (const call of calls.filter((call) => !call.path.endsWith('/session'))) {
    assert.equal(call.options.headers['X-CSRF-Token'], 'anonymous-token');
    assert.equal(call.options.credentials, 'include');
  }
});

test('login replaces the in-memory token and failed protected writes are never replayed automatically', async () => {
  const calls = [],
    events = [];
  const api = createApiClient({
    fetchImpl: async (path, options) => {
      calls.push({ path, options });
      if (path.endsWith('/session')) return Response.json({ data: anonymous });
      if (path.endsWith('/login')) return Response.json({ data: signed });
      return Response.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Sign in.', details: [] } },
        { status: 401 },
      );
    },
  });
  api.subscribe((event) => events.push(event.type));
  await api.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'member@example.test', password: 'test-password' },
  });
  await assert.rejects(
    api.request('/api/v1/me/save', { method: 'POST', body: { text: 'Keep my text' } }),
    (error) => error.code === 'AUTH_REQUIRED',
  );
  assert.equal(calls.at(-1).options.headers['X-CSRF-Token'], 'signed-token');
  assert.equal(calls.filter((call) => call.path.endsWith('/save')).length, 1);
  assert.ok(events.includes('expired'));
});

test('credential failures do not expire the account UI; CSRF failure only triggers a safe refresh on the next explicit attempt', async () => {
  let bootstraps = 0,
    writes = 0;
  const events = [];
  const api = createApiClient({
    fetchImpl: async (path) => {
      if (path.endsWith('/session')) {
        bootstraps++;
        return Response.json({ data: anonymous });
      }
      writes++;
      return Response.json(
        {
          error: {
            code: writes === 1 ? 'INVALID_CREDENTIALS' : 'CSRF_INVALID',
            message: 'Try again.',
            details: [],
          },
        },
        { status: writes === 1 ? 401 : 403 },
      );
    },
  });
  api.subscribe((event) => events.push(event.type));
  await assert.rejects(api.request('/api/v1/auth/login', { method: 'POST', body: {} }));
  assert.ok(!events.includes('expired'));
  await assert.rejects(api.request('/api/v1/me/save', { method: 'POST', body: {} }));
  assert.equal(writes, 2);
  assert.equal(bootstraps, 1);
  await api.getSession();
  assert.equal(bootstraps, 2);
});

test('logout clears memory and accepts an empty 204 response', async () => {
  const events = [];
  const api = createApiClient({
    fetchImpl: async (path) =>
      path.endsWith('/session')
        ? Response.json({ data: signed })
        : new Response(null, { status: 204 }),
  });
  api.subscribe((event) => events.push(event.type));
  await api.request('/api/v1/auth/logout', { method: 'POST' });
  assert.equal(events.at(-1), 'logout');
});

test('return paths reject external, encoded, control-character, and authentication-loop redirects', () => {
  for (const value of [
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/%2f%2fevil.example',
    '/%5cevil',
    '/login',
    '/%6cogin',
    '/register?returnTo=/login',
    '/\t/evil',
    null,
  ])
    assert.equal(safeReturnPath(value), '/library');
  assert.equal(safeReturnPath('/stories/abc?q=two#chapter'), '/stories/abc?q=two#chapter');
  assert.equal(safeReturnPath(null, '/admin'), '/admin');
});
