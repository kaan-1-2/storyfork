import { AppError } from '../middleware/errors.js';
import { isGenre, isCoverKey } from '../catalogue.js';
import { createCommunityAdminRepository } from '../repositories/community-admin.js';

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

function text(value, field, min, max) {
  if (typeof value !== 'string') {
    invalid(`${field} must be a string.`);
  }

  const trimmed = value.trim();
  const length = [...trimmed].length;

  if (length < min || length > max) {
    invalid(`${field} must contain ${min}-${max} characters.`);
  }

  return trimmed;
}

function validateBody(body, creating = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('A JSON object is required.');
  }

  const allowed = ['title', 'description', 'genre', 'coverKey', 'openingBody'];

  if (!creating) allowed.push('status');

  const keys = Object.keys(body);

  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    invalid('Invalid or missing fields.');
  }

  if (creating) {
    for (const field of ['title', 'description', 'genre', 'openingBody']) {
      if (!Object.hasOwn(body, field)) {
        invalid(`${field} is required.`);
      }
    }
  }

  const input = {};

  if ('title' in body) input.title = text(body.title, 'Title', 3, 120);

  if ('description' in body) {
    input.description = text(body.description, 'Description', 20, 1000);
  }

  if ('genre' in body) {
    if (!isGenre(body.genre)) invalid('Invalid genre.');
    input.genre = body.genre;
  }

  if ('coverKey' in body) {
    if (!isCoverKey(body.coverKey)) invalid('Invalid cover key.');
    input.coverKey = body.coverKey;
  }

  if ('openingBody' in body) {
    input.openingBody = text(body.openingBody, 'Opening text', 80, 5000);
  }

  if ('status' in body) {
    // Publication is one-way: the only accepted status change is to "published".
    if (body.status !== 'published') invalid('Only publishing is supported.');
    input.status = body.status;
  }

  return input;
}

export function createCommunityAdminService(pool) {
  const repository = createCommunityAdminRepository(pool);

  return {
    list(query) {
      const status = query.status ?? null;

      if (status !== null && !['draft', 'published'].includes(status)) {
        invalid('Invalid status filter.');
      }

      return repository.list({
        status,
        page: parseInteger(query.page, 1, 1, Number.MAX_SAFE_INTEGER),
        pageSize: parseInteger(query.pageSize, 12, 1, 50),
      });
    },

    get(id) {
      return repository.get(validateId(id));
    },

    create(adminId, body) {
      return repository.create(adminId, validateBody(body, true));
    },

    update(id, body) {
      validateId(id);

      return repository.update(id, validateBody(body));
    },

    remove(id) {
      return repository.remove(validateId(id));
    },
  };
}
