import { api } from './client.js';

const BASE = '/api/v1';

function encodeId(id) {
  return encodeURIComponent(id);
}

export const playthroughsApi = {
  start(storyId, clientRequestId) {
    return api.request(`${BASE}/stories/${encodeId(storyId)}/playthroughs`, {
      method: 'POST',
      body: { clientRequestId },
    });
  },

  get(playthroughId, options = {}) {
    return api.getJson(`${BASE}/playthroughs/${encodeId(playthroughId)}`, options);
  },

  getMap(playthroughId, options = {}) {
    return api.getJson(`${BASE}/playthroughs/${encodeId(playthroughId)}/map`, options);
  },

  choose(playthroughId, body) {
    return api.request(`${BASE}/playthroughs/${encodeId(playthroughId)}/choices`, {
      method: 'POST',
      body,
    });
  },

  listProgress({ page = 1, pageSize = 12 } = {}, options = {}) {
    const query = new URLSearchParams({
      section: 'progress',
      page: String(page),
      pageSize: String(pageSize),
    });

    return api.getPage(`${BASE}/me/library?${query.toString()}`, options);
  },

  getStatistics(storyId, options = {}) {
    return api.getJson(`${BASE}/stories/${encodeId(storyId)}/stats`, options);
  },
};
