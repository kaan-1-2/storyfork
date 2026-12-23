import { api } from './client.js';

const BASE = '/api/v1';

function encodeId(id) {
  return encodeURIComponent(id);
}

function page(path, params) {
  return `${path}?${new URLSearchParams(
    Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
  ).toString()}`;
}

export const personalApi = {
  addFavorite(storyId) {
    return api.request(`${BASE}/me/favorites/${encodeId(storyId)}`, { method: 'PUT' });
  },

  removeFavorite(storyId) {
    return api.request(`${BASE}/me/favorites/${encodeId(storyId)}`, { method: 'DELETE' });
  },

  setBookmark(communityStoryId, partId) {
    return api.request(`${BASE}/me/bookmarks/${encodeId(communityStoryId)}`, {
      method: 'PUT',
      body: { partId: partId ?? null },
    });
  },

  removeBookmark(communityStoryId) {
    return api.request(`${BASE}/me/bookmarks/${encodeId(communityStoryId)}`, {
      method: 'DELETE',
    });
  },

  listLibrary(section, { page: pageNumber = 1, pageSize = 6 } = {}, options) {
    return api.getPage(
      page(`${BASE}/me/library`, { section, page: pageNumber, pageSize }),
      options,
    );
  },

  listContributions({ page: pageNumber = 1, pageSize = 12 } = {}, options) {
    return api.getPage(page(`${BASE}/me/contributions`, { page: pageNumber, pageSize }), options);
  },
};
