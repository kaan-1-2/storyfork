import { AppError } from '../middleware/errors.js';
import { createModerationRepository } from '../repositories/moderation.js';

const resourceTypes = ['story', 'community-story', 'community-part'];

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function validateId(id) {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof id !== 'string' || !pattern.test(id)) {
    invalid('Invalid resource ID.');
  }

  return id;
}

function parseResourceType(value) {
  if (!resourceTypes.includes(value)) invalid('Invalid resource type.');

  return value;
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

function parseHiddenFilter(value) {
  if (value === undefined) return null;
  if (value === 'true') return true;
  if (value === 'false') return false;

  return invalid('Invalid hidden filter.');
}

function parseSearch(value) {
  if (value !== undefined && typeof value !== 'string') {
    invalid('Invalid search query.');
  }

  const q = value?.trim() ?? '';

  if (q.length > 120) {
    invalid('Search query must not exceed 120 characters.');
  }

  return q;
}

function validateBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('A JSON object is required.');
  }

  const keys = Object.keys(body);

  if (!keys.includes('hidden') || keys.some((key) => !['hidden', 'reason'].includes(key))) {
    invalid('Invalid or missing fields.');
  }

  if (typeof body.hidden !== 'boolean') invalid('hidden must be true or false.');

  if (!body.hidden) {
    if ('reason' in body) invalid('A reason is only accepted when hiding content.');

    return { hidden: false };
  }

  if (typeof body.reason !== 'string') invalid('A reason is required to hide content.');

  const reason = body.reason.trim();
  const length = [...reason].length;

  if (length < 5 || length > 500) {
    invalid('The reason must contain 5-500 characters.');
  }

  return { hidden: true, reason };
}

export function createModerationService(pool) {
  const repository = createModerationRepository(pool);

  return {
    list(query) {
      return repository.list({
        resourceType: parseResourceType(query.resourceType),
        hidden: parseHiddenFilter(query.hidden),
        q: parseSearch(query.q),
        page: parseInteger(query.page, 1, 1, Number.MAX_SAFE_INTEGER),
        pageSize: parseInteger(query.pageSize, 12, 1, 50),
      });
    },

    setHidden(resourceType, id, moderatorId, body) {
      const type = parseResourceType(resourceType);

      validateId(id);

      return repository.setHidden(type, id, moderatorId, validateBody(body));
    },
  };
}
