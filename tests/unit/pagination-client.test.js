import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createApiClient } from '../../frontend/src/api/client.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

const pagination = {
  page: 1,
  pageSize: 12,
  total: 25,
  totalPages: 3,
};

test('getPage preserves data and pagination metadata', async () => {
  const data = [{ id: 'story-1', title: 'The Bell at Dusk' }];

  const client = createApiClient({
    fetchImpl: async (path, options) => {
      assert.equal(path, '/api/v1/stories?page=1');
      assert.equal(options.method, 'GET');
      assert.equal(options.credentials, 'include');

      return jsonResponse({ data, pagination });
    },
  });

  const result = await client.getPage('/api/v1/stories?page=1');

  assert.deepEqual(result, { data, pagination });
});

test('getJson remains backward compatible with paginated envelopes', async () => {
  const data = [{ id: 'story-1' }];

  const client = createApiClient({
    fetchImpl: async () => jsonResponse({ data, pagination }),
  });

  const result = await client.getJson('/api/v1/stories');

  assert.deepEqual(result, data);
});

test('getPage accepts empty results and zero total pages', async () => {
  const envelope = {
    data: [],
    pagination: {
      page: 1,
      pageSize: 12,
      total: 0,
      totalPages: 0,
    },
  };

  const client = createApiClient({
    fetchImpl: async () => jsonResponse(envelope),
  });

  assert.deepEqual(await client.getPage('/api/v1/stories'), envelope);
});

test('getPage rejects missing or malformed pagination metadata', async () => {
  const invalidResponses = [
    { data: [] },
    { data: {}, pagination },
    {
      data: [],
      pagination: { ...pagination, page: 0 },
    },
    {
      data: [],
      pagination: { ...pagination, pageSize: 51 },
    },
    {
      data: [],
      pagination: { ...pagination, total: -1 },
    },
    {
      data: [],
      pagination: { ...pagination, totalPages: 1.5 },
    },
  ];

  for (const body of invalidResponses) {
    const client = createApiClient({
      fetchImpl: async () => jsonResponse(body),
    });

    await assert.rejects(
      client.getPage('/api/v1/stories'),
      (error) => error instanceof ApiError && error.code === 'INVALID_RESPONSE',
    );
  }
});

test('getPage preserves structured API errors', async () => {
  const client = createApiClient({
    fetchImpl: async () =>
      jsonResponse(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid page number.',
            details: [],
          },
        },
        400,
      ),
  });

  await assert.rejects(
    client.getPage('/api/v1/stories?page=0'),
    (error) =>
      error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR',
  );
});

test('getPage forwards cancellation signals', async () => {
  const controller = new AbortController();

  const client = createApiClient({
    fetchImpl: async (_path, options) => {
      assert.equal(options.signal, controller.signal);

      throw new DOMException('Request aborted', 'AbortError');
    },
  });

  controller.abort();

  await assert.rejects(
    client.getPage('/api/v1/stories', {
      signal: controller.signal,
    }),
    { name: 'AbortError' },
  );
});
