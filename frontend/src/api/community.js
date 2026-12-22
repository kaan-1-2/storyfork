import { api } from './client.js';

const BASE = '/api/v1';
const id = (value) => encodeURIComponent(value);

function withQuery(path, filters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  return query.size ? `${path}?${query}` : path;
}

// The injectable shared client also lets the integration suite exercise these exact calls.
export function createCommunityApi(client = api) {
  return {
    listOpenings: (filters = {}, options) =>
      client.getPage(withQuery(`${BASE}/community-stories`, filters), options),
    getOpening: (storyId, options) =>
      client.getJson(`${BASE}/community-stories/${id(storyId)}`, options),
    getPath: (partId, options) =>
      client.getJson(`${BASE}/community-parts/${id(partId)}/path`, options),
    listChildren: (storyId, { parentPartId = null, ...filters } = {}, options) =>
      client.getPage(
        withQuery(`${BASE}/community-stories/${id(storyId)}/parts`, { ...filters, parentPartId }),
        options,
      ),
    createPart: (storyId, body) =>
      client.request(`${BASE}/community-stories/${id(storyId)}/parts`, { method: 'POST', body }),
    updatePart: (partId, body) =>
      client.request(`${BASE}/community-parts/${id(partId)}`, { method: 'PATCH', body }),
    deletePart: (partId) =>
      client.request(`${BASE}/community-parts/${id(partId)}`, { method: 'DELETE' }),
  };
}

export const communityApi = createCommunityApi();
