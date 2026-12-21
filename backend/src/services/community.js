import { AppError } from '../middleware/errors.js';
import { isGenre } from '../catalogue.js';
import { createCommunityRepository } from '../repositories/community.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function validateId(id) {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof id !== 'string' || !pattern.test(id)) {
    invalid('Invalid resource ID.');
  }

  return id;
}

function parseInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    invalid('Invalid pagination value.');
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < min || number > max) {
    invalid('Pagination value is out of range.');
  }

  return number;
}

function parsePagination(query) {
  return {
    page: parseInteger(query.page, 1, 1, Number.MAX_SAFE_INTEGER),
    pageSize: parseInteger(query.pageSize, 12, 1, 50),
  };
}

function parseSearch(query) {
  if (query.q !== undefined && typeof query.q !== 'string') {
    invalid('Invalid search query.');
  }

  const q = query.q?.trim() ?? '';

  if (q.length > 120) {
    invalid('Search query must not exceed 120 characters.');
  }

  return q;
}

function parseGenre(query) {
  const genre = query.genre ?? null;

  if (genre !== null && !isGenre(genre)) {
    invalid('Invalid genre.');
  }

  return genre;
}

function parseSort(query) {
  const sort = query.sort ?? 'newest';

  if (!['newest', 'title'].includes(sort)) {
    invalid('Invalid sort option.');
  }

  return sort;
}

export function createCommunityService(pool) {
  const repository = createCommunityRepository(pool);

  async function listOpenings(query) {
    return repository.listPublicOpenings({
      ...parsePagination(query),
      q: parseSearch(query),
      genre: parseGenre(query),
      sort: parseSort(query),
    });
  }

  async function getOpening(id) {
    validateId(id);

    const opening = await repository.getPublicOpening(id);

    if (!opening) notFound();

    return opening;
  }

  return {
    listOpenings,
    getOpening,
  };
}
