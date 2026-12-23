import { AppError } from '../middleware/errors.js';
import { isGenre } from '../catalogue.js';
import { createBranchingRepository } from '../repositories/branching.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

export function validateId(id) {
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

export function createBranchingService(pool) {
  const repository = createBranchingRepository(pool);

  async function listStories(query) {
    const pagination = parsePagination(query);

    if (query.q !== undefined && typeof query.q !== 'string') {
      invalid('Invalid search query.');
    }

    const q = query.q?.trim() ?? '';

    if (q.length > 120) {
      invalid('Search query must not exceed 120 characters.');
    }

    const genre = query.genre ?? null;

    if (genre !== null && !isGenre(genre)) {
      invalid('Invalid genre.');
    }

    const sort = query.sort ?? 'newest';

    if (!['newest', 'title'].includes(sort)) {
      invalid('Invalid sort option.');
    }

    return repository.listStories({
      ...pagination,
      q,
      genre,
      sort,
    });
  }

  async function getPublicStory(id) {
    validateId(id);

    const story = await repository.getPublicStory(id);

    if (!story) {
      throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
    }

    return story;
  }

  async function listOwnStories(userId, query) {
    const pagination = parsePagination(query);
    const status = query.status ?? null;

    if (status !== null && !['draft', 'published'].includes(status)) {
      invalid('Invalid story status.');
    }

    return repository.listOwnStories(userId, {
      ...pagination,
      status,
    });
  }

  return {
    listStories,
    getPublicStory,
    listOwnStories,
  };
}
