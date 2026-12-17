export class ApiError extends Error {
  constructor(
    message,
    { status = 0, code = 'NETWORK_ERROR', details = [], requestId = null } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

// SF-02 extends this read-only foundation with session bootstrap and CSRF writes.
export async function getJson(path, { signal, fetchImpl = globalThis.fetch } = {}) {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/api/v1/') ||
    path.includes('\\') ||
    !new URL(path, 'https://storyfork.invalid').pathname.startsWith('/api/v1/')
  ) {
    throw new ApiError('Use a relative StoryFork API path.', { code: 'INVALID_API_PATH' });
  }
  let response;
  try {
    response = await fetchImpl(path, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Unable to reach StoryFork. Please try again.');
  }
  const requestId = response.headers.get('X-Request-Id');
  if (response.status === 204) return null;
  let body;
  try {
    body = await response.json();
  } catch {
    throw new ApiError('StoryFork returned an unreadable response.', {
      status: response.status,
      code: 'INVALID_RESPONSE',
      requestId,
    });
  }
  if (!response.ok) {
    throw new ApiError(body?.error?.message || 'The request could not be completed.', {
      status: response.status,
      code: body?.error?.code || 'REQUEST_FAILED',
      details: body?.error?.details || [],
      requestId,
    });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.hasOwn(body, 'data'))
    throw new ApiError('StoryFork returned an incomplete response.', {
      status: response.status,
      code: 'INVALID_RESPONSE',
      requestId,
    });
  return body.data;
}
