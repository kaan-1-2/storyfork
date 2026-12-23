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

export const storiesApi = {
  // Catalogue

  getCatalogue(options) {
    return api.getJson(`${BASE}/catalogue`, options);
  },

  // Public discovery

  listStories(filters = {}, options) {
    return api.getPage(withQuery(`${BASE}/stories`, filters), options);
  },

  getStory(storyId, options) {
    return api.getJson(`${BASE}/stories/${resourceId(storyId)}`, options);
  },

  // Author management

  listMyStories(filters = {}, options) {
    return api.getPage(withQuery(`${BASE}/me/stories`, filters), options);
  },

  createStory(body) {
    return api.request(`${BASE}/stories`, {
      method: 'POST',
      body,
    });
  },

  updateStory(storyId, body) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}`, {
      method: 'PATCH',
      body,
    });
  },

  uploadCover(storyId, picture) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}/cover`, {
      method: 'PUT',
      body: picture,
    });
  },

  removeCover(storyId) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}/cover`, { method: 'DELETE' });
  },

  deleteStory(storyId) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}`, {
      method: 'DELETE',
    });
  },

  getEditor(storyId, options) {
    return api.getJson(`${BASE}/stories/${resourceId(storyId)}/editor`, options);
  },

  // Chapter management

  createChapter(storyId, body) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}/chapters`, {
      method: 'POST',
      body,
    });
  },

  updateChapter(chapterId, body) {
    return api.request(`${BASE}/chapters/${resourceId(chapterId)}`, {
      method: 'PATCH',
      body,
    });
  },

  deleteChapter(chapterId) {
    return api.request(`${BASE}/chapters/${resourceId(chapterId)}`, {
      method: 'DELETE',
    });
  },

  // Choice management

  createChoice(chapterId, body) {
    return api.request(`${BASE}/chapters/${resourceId(chapterId)}/choices`, {
      method: 'POST',
      body,
    });
  },

  updateChoice(choiceId, body) {
    return api.request(`${BASE}/choices/${resourceId(choiceId)}`, {
      method: 'PATCH',
      body,
    });
  },

  deleteChoice(choiceId) {
    return api.request(`${BASE}/choices/${resourceId(choiceId)}`, {
      method: 'DELETE',
    });
  },

  // Validation and publication

  validateStory(storyId) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}/validate`, {
      method: 'POST',
    });
  },

  publishStory(storyId) {
    return api.request(`${BASE}/stories/${resourceId(storyId)}/publish`, {
      method: 'POST',
    });
  },
};
