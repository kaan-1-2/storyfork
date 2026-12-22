import { AppError } from '../middleware/errors.js';
import { createPersonalAreaRepository } from '../repositories/personal-area.js';
import { createReadingProgressService } from './reading-progress.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}
function id(value) {
  if (
    typeof value !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  )
    invalid('Invalid resource ID.');
  return value.toLowerCase();
}
function fields(value, allowed) {
  if (Object.keys(value).some((key) => !allowed.includes(key))) invalid('Unsupported fields.');
}
function integer(value, fallback, max) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) invalid('Invalid pagination value.');
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) invalid('Pagination value is out of range.');
  return n;
}
function pagination(query, allowed = []) {
  fields(query, ['page', 'pageSize', ...allowed]);
  return {
    page: integer(query.page, 1, Number.MAX_SAFE_INTEGER),
    pageSize: integer(query.pageSize, 12, 50),
  };
}
function empty(body) {
  if (body !== undefined) invalid('This operation does not accept a body.');
}

export function createPersonalAreaService(pool) {
  const repository = createPersonalAreaRepository(pool);
  const progress = createReadingProgressService(pool);
  return {
    saveFavorite(userId, storyId, body) {
      empty(body);
      return repository.saveFavorite(userId, id(storyId));
    },
    removeFavorite(userId, storyId, body) {
      empty(body);
      return repository.removeFavorite(userId, id(storyId));
    },
    saveBookmark(userId, openingId, body) {
      const opening = id(openingId);
      if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        !Object.hasOwn(body, 'partId')
      )
        invalid('Send partId as a UUID or null.');
      fields(body, ['partId']);
      return repository.saveBookmark(
        userId,
        opening,
        body.partId === null ? null : id(body.partId),
      );
    },
    removeBookmark(userId, openingId, body) {
      empty(body);
      return repository.removeBookmark(userId, id(openingId));
    },
    listLibrary(userId, query) {
      const page = pagination(query, ['section']);
      if (!['favorites', 'progress', 'bookmarks'].includes(query.section))
        invalid('Invalid library section.');
      if (query.section === 'progress') return progress.listProgress(userId, query);
      return query.section === 'favorites'
        ? repository.listFavorites(userId, page)
        : repository.listBookmarks(userId, page);
    },
    listContributions(userId, query) {
      return repository.listContributions(userId, pagination(query));
    },
  };
}
