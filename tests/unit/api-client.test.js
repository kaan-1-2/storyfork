import test from 'node:test';
import assert from 'node:assert/strict';
import { getJson, ApiError } from '../../frontend/src/api/client.js';

test('client unwraps real envelopes and keeps cookies on same-origin requests', async () => {
  let options;
  const data = await getJson('/api/v1/health', {
    fetchImpl: async (_path, init) => {
      options = init;
      return Response.json({ data: { status: 'ok' } });
    },
  });
  assert.deepEqual(data, { status: 'ok' });
  assert.equal(options.credentials, 'include');
  assert.equal(options.method, 'GET');
  await assert.rejects(getJson('https://external.example/api/v1/health'), /relative/);
  await assert.rejects(getJson('/api/v1/../../outside'), /relative/);
});

test('client normalizes structured failures and unexpected HTML responses', async () => {
  await assert.rejects(
    getJson('/api/v1/health', {
      fetchImpl: async () =>
        Response.json(
          { error: { code: 'SERVICE_UNAVAILABLE', message: 'Please try again.', details: [] } },
          { status: 503, headers: { 'X-Request-Id': 'example' } },
        ),
    }),
    (error) => error instanceof ApiError && error.status === 503 && error.requestId === 'example',
  );
  await assert.rejects(
    getJson('/api/v1/health', { fetchImpl: async () => new Response('<html>proxy error</html>') }),
    (error) => error.code === 'INVALID_RESPONSE',
  );
  await assert.rejects(
    getJson('/api/v1/health', { fetchImpl: async () => Response.json({ unexpected: true }) }),
    (error) => error.code === 'INVALID_RESPONSE',
  );
  await assert.rejects(
    getJson('/api/v1/health', {
      fetchImpl: async () => {
        throw new Error('private infrastructure detail');
      },
    }),
    (error) => error.code === 'NETWORK_ERROR' && !error.message.includes('private'),
  );
});

test('client allows intentional cancellation and empty responses', async () => {
  const abort = new DOMException('Cancelled', 'AbortError');
  await assert.rejects(
    getJson('/api/v1/health', {
      fetchImpl: async () => {
        throw abort;
      },
    }),
    (error) => error === abort,
  );
  assert.equal(
    await getJson('/api/v1/health', { fetchImpl: async () => new Response(null, { status: 204 }) }),
    null,
  );
});

test('client rejects a null JSON envelope as a normalized response error', async () => {
  await assert.rejects(
    getJson('/api/v1/health', { fetchImpl: async () => Response.json(null) }),
    (error) => error instanceof ApiError && error.code === 'INVALID_RESPONSE',
  );
});
