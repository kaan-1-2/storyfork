import { AppError } from '../middleware/errors.js';
import { createCommunityRepository } from '../repositories/community.js';
import { createCommunityPartRepository, toPart } from '../repositories/community-parts.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function notFound() {
  throw new AppError(404, 'NOT_FOUND', 'The requested resource was not found.');
}

function validateId(id, label = 'resource ID') {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof id !== 'string' || !pattern.test(id)) {
    invalid(`Invalid ${label}.`);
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

// Omitting parentPartId lists the opening's own children; otherwise it must be a UUID.
function parseParentPartId(query) {
  if (query.parentPartId === undefined) return null;

  return validateId(query.parentPartId, 'parent part ID');
}

export function createCommunityPartService(pool) {
  const repository = createCommunityPartRepository(pool);
  const openings = createCommunityRepository(pool);

  async function listChildren(openingId, query, viewerId) {
    validateId(openingId, 'community story ID');

    const parentPartId = parseParentPartId(query);
    const result = await repository.listChildren(openingId, parentPartId, parsePagination(query));

    // An unavailable opening and a parent from another opening look the same: not found.
    if (!result) notFound();

    return {
      data: result.rows.map((row) => toPart(row, viewerId)),
      pagination: result.pagination,
    };
  }

  async function getPath(partId, viewerId) {
    validateId(partId, 'part ID');

    const rows = await repository.listAncestry(partId);

    if (!rows.length) notFound();

    // A hidden, draft, or deleted opening makes every path under it unavailable.
    const story = await openings.getPublicOpening(rows[0].communityStoryId);

    if (!story) notFound();

    return {
      story,
      parts: rows.map((row) => toPart(row, viewerId)),
      currentPartId: rows[rows.length - 1].id,
    };
  }

  return {
    listChildren,
    getPath,
  };
}
