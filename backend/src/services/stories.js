import { AppError } from '../middleware/errors.js';
import { isGenre, isCoverKey } from '../catalogue.js';
import { createStoryRepository } from '../repositories/stories.js';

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

  const allowed = ['title', 'description', 'genre', 'coverKey'];

  if (!creating) allowed.push('startChapterId');

  const keys = Object.keys(body);

  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    invalid('Invalid or missing fields.');
  }

  if (creating) {
    for (const field of ['title', 'description', 'genre']) {
      if (!Object.hasOwn(body, field)) {
        invalid(`${field} is required.`);
      }
    }
  }

  const input = {};

  if ('title' in body) {
    input.title = text(body.title, 'Title', 3, 120);
  }

  if ('description' in body) {
    input.description = text(body.description, 'Description', 20, 1000);
  }

  if ('genre' in body) {
    if (!isGenre(body.genre)) invalid('Invalid genre.');
    input.genre = body.genre;
  }

  if ('coverKey' in body) {
    if (!isCoverKey(body.coverKey)) {
      invalid('Invalid cover key.');
    }

    input.coverKey = body.coverKey;
  }

  if ('startChapterId' in body) {
    input.startChapterId = body.startChapterId === null ? null : validateId(body.startChapterId);
  }

  return input;
}

export function createStoryService(pool) {
  const repository = createStoryRepository(pool);

  return {
    create(userId, body) {
      return repository.create(userId, validateBody(body, true));
    },

    update(id, userId, body) {
      return repository.update(validateId(id), userId, validateBody(body));
    },

    remove(id, userId) {
      return repository.remove(validateId(id), userId);
    },

    getEditor(id, userId) {
      return repository.getEditor(validateId(id), userId);
    },
  };
}
