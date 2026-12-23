import { AppError } from '../middleware/errors.js';
import { createPersonalRepository } from '../repositories/personal.js';
import { createReadingProgressService } from './reading-progress.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function validateId(value, label) {
  if (typeof value !== 'string' || !UUID.test(value)) invalid(`Invalid ${label}.`);

  return value.toLowerCase();
}

function parseInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) invalid('Invalid pagination value.');

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < min || number > max)
    invalid('Pagination value is out of range.');

  return number;
}

function paging(query) {
  return {
    page: parseInteger(query.page, 1, 1, Number.MAX_SAFE_INTEGER),
    pageSize: parseInteger(query.pageSize, 12, 1, 50),
  };
}

export function createPersonalService(pool) {
  const repository = createPersonalRepository(pool);
  const progress = createReadingProgressService(pool);

  return {
    addFavorite: (userId, storyId) =>
      repository.addFavorite(userId, validateId(storyId, 'story ID')),
    removeFavorite: (userId, storyId) =>
      repository.removeFavorite(userId, validateId(storyId, 'story ID')),

    setBookmark(userId, openingId, body) {
      const id = validateId(openingId, 'community story ID');

      if (!body || typeof body !== 'object' || Array.isArray(body))
        invalid('A JSON body is required.');
      if (Object.keys(body).some((key) => key !== 'partId')) invalid('Unknown bookmark field.');
      if (!('partId' in body)) invalid('partId is required (use null for the opening).');

      const partId = body.partId === null ? null : validateId(body.partId, 'part ID');

      return repository.setBookmark(userId, id, partId);
    },
    removeBookmark: (userId, openingId) =>
      repository.removeBookmark(userId, validateId(openingId, 'community story ID')),

    listLibrary(userId, query) {
      if (query.section === 'progress') return progress.listProgress(userId, query);
      if (query.section === 'favorites') return repository.listFavorites(userId, paging(query));
      if (query.section === 'bookmarks') return repository.listBookmarks(userId, paging(query));

      return invalid('Invalid library section.');
    },
    listContributions: (userId, query) => repository.listContributions(userId, paging(query)),
  };
}
