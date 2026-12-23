import { translate } from '../i18n/translate.js';

// Messages are translated when the error is created, so every screen that shows
// error.message or a field detail gets the reader's language.
export class ApiError extends Error {
  constructor(
    message,
    { status = 0, code = 'NETWORK_ERROR', details = [], requestId = null } = {},
  ) {
    super(translate(message));
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = Array.isArray(details)
      ? details.map((detail) =>
          detail && typeof detail.message === 'string'
            ? { ...detail, message: translate(detail.message) }
            : detail,
        )
      : details;
    this.requestId = requestId;
  }
}

function validatePath(path) {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/api/v1/') ||
    path.includes('\\') ||
    !new URL(path, 'https://storyfork.invalid').pathname.startsWith('/api/v1/')
  ) {
    throw new ApiError('Use a relative StoryFork API path.', {
      code: 'INVALID_API_PATH',
    });
  }
}

export function createApiClient({ fetchImpl = globalThis.fetch } = {}) {
  let session = null;
  let bootstrap = null;
  const listeners = new Set();

  function publish(type, value) {
    session = value;

    for (const listener of listeners) {
      listener({ type, session: value });
    }
  }

  async function send(
    path,
    { method = 'GET', body: input, signal, csrfToken, paginated = false } = {},
  ) {
    validatePath(path);

    let response;

    try {
      response = await fetchImpl(path, {
        method,
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          ...(input !== undefined
            ? { 'Content-Type': input instanceof Blob ? input.type : 'application/json' }
            : {}),
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        ...(input !== undefined
          ? { body: input instanceof Blob ? input : JSON.stringify(input) }
          : {}),
        signal,
      });
    } catch (error) {
      if (error.name === 'AbortError') {
        throw error;
      }

      throw new ApiError('Unable to reach StoryFork. Please try again.');
    }

    const requestId = response.headers.get('X-Request-Id');

    if (response.status === 204) {
      return null;
    }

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
      if (response.status === 401 && !path.startsWith('/api/v1/auth/')) {
        publish('expired', null);
      }

      if (response.status === 403 && body?.error?.code === 'CSRF_INVALID') {
        session = null;
      }

      throw new ApiError(body?.error?.message || 'The request could not be completed.', {
        status: response.status,
        code: body?.error?.code || 'REQUEST_FAILED',
        details: body?.error?.details || [],
        requestId,
      });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.hasOwn(body, 'data')) {
      throw new ApiError('StoryFork returned an incomplete response.', {
        status: response.status,
        code: 'INVALID_RESPONSE',
        requestId,
      });
    }

    if (paginated) {
      const pagination = body.pagination;

      if (
        !Array.isArray(body.data) ||
        !pagination ||
        !Number.isInteger(pagination.page) ||
        pagination.page < 1 ||
        !Number.isInteger(pagination.pageSize) ||
        pagination.pageSize < 1 ||
        pagination.pageSize > 50 ||
        !Number.isInteger(pagination.total) ||
        pagination.total < 0 ||
        !Number.isInteger(pagination.totalPages) ||
        pagination.totalPages < 0
      ) {
        throw new ApiError('StoryFork returned an incomplete paginated response.', {
          status: response.status,
          code: 'INVALID_RESPONSE',
          requestId,
        });
      }

      return {
        data: body.data,
        pagination,
      };
    }

    return body.data;
  }

  function acceptSession(data, type = 'session') {
    if (!data || typeof data.csrfToken !== 'string' || !Object.hasOwn(data, 'user')) {
      throw new ApiError('StoryFork returned an incomplete session.', { code: 'INVALID_RESPONSE' });
    }

    publish(type, data);

    return data;
  }

  async function refreshSession() {
    if (!bootstrap) {
      bootstrap = send('/api/v1/auth/session')
        .then((data) => acceptSession(data))
        .finally(() => {
          bootstrap = null;
        });
    }

    return bootstrap;
  }

  async function request(path, options = {}) {
    validatePath(path);

    const method = (options.method || 'GET').toUpperCase();

    if (!['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      throw new ApiError('Unsupported request method.', { code: 'INVALID_METHOD' });
    }

    const unsafe = !['GET', 'HEAD'].includes(method);

    const current = unsafe ? session || (await refreshSession()) : null;

    const data = await send(path, {
      ...options,
      method,
      csrfToken: current?.csrfToken,
      paginated: false,
    });

    if (['/api/v1/auth/login', '/api/v1/auth/register'].includes(path)) {
      acceptSession(data, 'authenticated');
    }

    if (path === '/api/v1/auth/logout') {
      publish('logout', null);
    }

    return data;
  }

  return {
    request,

    getJson: (path, options) =>
      request(path, {
        ...options,
        method: 'GET',
      }),

    getPage: (path, { signal } = {}) =>
      send(path, {
        method: 'GET',
        signal,
        paginated: true,
      }),

    refreshSession,

    getSession: () => (session ? Promise.resolve(session) : refreshSession()),

    subscribe(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },

    leaveSession: () => publish('logout', null),
  };
}

export const api = createApiClient();

// The optional fetch implementation keeps read-only clients independently testable.
export function getJson(path, options = {}) {
  if (options.fetchImpl) {
    return createApiClient({
      fetchImpl: options.fetchImpl,
    }).getJson(path, options);
  }

  return api.getJson(path, options);
}
