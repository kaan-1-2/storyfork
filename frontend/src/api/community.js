import { api } from './client.js';

const BASE = '/api/v1';

function encodeId(id) {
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

export const communityApi = {
  listOpenings(filters = {}, options) {
    return api.getPage(withQuery(`${BASE}/community-stories`, filters), options);
  },

  getOpening(storyId, options) {
    return api.getJson(`${BASE}/community-stories/${encodeId(storyId)}`, options);
  },

  listParts(storyId, { parentPartId = null, page = 1, pageSize = 6 } = {}, options) {
    return api.getPage(
      withQuery(`${BASE}/community-stories/${encodeId(storyId)}/parts`, {
        parentPartId,
        page,
        pageSize,
      }),
      options,
    );
  },

  getPath(partId, options) {
    return api.getJson(`${BASE}/community-parts/${encodeId(partId)}/path`, options);
  },

  createPart(storyId, body) {
    return api.request(`${BASE}/community-stories/${encodeId(storyId)}/parts`, {
      method: 'POST',
      body,
    });
  },

  updatePart(partId, body) {
    return api.request(`${BASE}/community-parts/${encodeId(partId)}`, {
      method: 'PATCH',
      body,
    });
  },

  deletePart(partId) {
    return api.request(`${BASE}/community-parts/${encodeId(partId)}`, {
      method: 'DELETE',
    });
  },
};
