import { api } from './client.js';

export function createPersonalAreaApi(client = api) {
  return {
    listLibrary(section, { page = 1, pageSize = 12 } = {}, options) {
      return client.getPage(
        `/api/v1/me/library?${new URLSearchParams({ section, page: String(page), pageSize: String(pageSize) })}`,
        options,
      );
    },
    listContributions({ page = 1, pageSize = 12 } = {}, options) {
      return client.getPage(
        `/api/v1/me/contributions?${new URLSearchParams({ page: String(page), pageSize: String(pageSize) })}`,
        options,
      );
    },
    saveFavorite(storyId) {
      return client.request(`/api/v1/me/favorites/${encodeURIComponent(storyId)}`, {
        method: 'PUT',
      });
    },
    removeFavorite(storyId) {
      return client.request(`/api/v1/me/favorites/${encodeURIComponent(storyId)}`, {
        method: 'DELETE',
      });
    },
    saveBookmark(storyId, partId) {
      return client.request(`/api/v1/me/bookmarks/${encodeURIComponent(storyId)}`, {
        method: 'PUT',
        body: { partId },
      });
    },
    removeBookmark(storyId) {
      return client.request(`/api/v1/me/bookmarks/${encodeURIComponent(storyId)}`, {
        method: 'DELETE',
      });
    },
  };
}

export const personalAreaApi = createPersonalAreaApi();
