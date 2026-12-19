import { AppError } from '../middleware/errors.js';
import { createChapterRepository } from '../repositories/chapters.js';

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

  const allowed = ['title', 'body', 'isEnding'];
  const keys = Object.keys(body);

  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    invalid('Invalid or missing fields.');
  }

  if (creating) {
    for (const field of allowed) {
      if (!Object.hasOwn(body, field)) {
        invalid(`${field} is required.`);
      }
    }
  }

  const input = {};

  if ('title' in body) {
    input.title = text(body.title, 'Title', 1, 120);
  }

  if ('body' in body) {
    input.body = text(body.body, 'Body', 80, 5000);
  }

  if ('isEnding' in body) {
    if (typeof body.isEnding !== 'boolean') {
      invalid('isEnding must be a boolean.');
    }

    input.isEnding = body.isEnding;
  }

  return input;
}

export function createChapterService(pool) {
  const repository = createChapterRepository(pool);

  return {
    create(storyId, userId, body) {
      return repository.create(validateId(storyId), userId, validateBody(body, true));
    },

    update(chapterId, userId, body) {
      return repository.update(validateId(chapterId), userId, validateBody(body));
    },

    remove(chapterId, userId) {
      return repository.remove(validateId(chapterId), userId);
    },
  };
}
