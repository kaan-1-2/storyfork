import { api } from './client.js';

const BASE = '/api/v1';

function resourceId(id) {
  return encodeURIComponent(id);
}

function withQuery(path, filters = {}) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const query = params.toString();

  return query ? `${path}?${query}` : path;
}

// SF-06 admin endpoints. Every call goes through the shared client, so CSRF tokens,
// session expiry, and error normalization behave exactly as in the rest of the app.
export const adminApi = {
  // Official community openings

  listOpenings(filters = {}, options) {
    return api.getPage(withQuery(`${BASE}/admin/community-stories`, filters), options);
  },

  getOpening(openingId, options) {
    return api.getJson(`${BASE}/admin/community-stories/${resourceId(openingId)}`, options);
  },

  createOpening(body) {
    return api.request(`${BASE}/admin/community-stories`, {
      method: 'POST',
      body,
    });
  },

  updateOpening(openingId, body) {
    return api.request(`${BASE}/admin/community-stories/${resourceId(openingId)}`, {
      method: 'PATCH',
      body,
    });
  },

  publishOpening(openingId) {
    return api.request(`${BASE}/admin/community-stories/${resourceId(openingId)}`, {
      method: 'PATCH',
      body: { status: 'published' },
    });
  },

  deleteOpening(openingId) {
    return api.request(`${BASE}/admin/community-stories/${resourceId(openingId)}`, {
      method: 'DELETE',
    });
  },

  // Moderation

  listModeration(filters = {}, options) {
    return api.getPage(withQuery(`${BASE}/admin/moderation`, filters), options);
  },

  setHidden(resourceType, id, body) {
    return api.request(`${BASE}/admin/moderation/${resourceId(resourceType)}/${resourceId(id)}`, {
      method: 'PATCH',
      body,
    });
  },
};
