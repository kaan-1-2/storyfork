import { AppError } from '../middleware/errors.js';
import { createChoiceRepository } from '../repositories/choices.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function validateId(id) {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof id !== 'string' || !pattern.test(id)) {
    invalid('Invalid resource ID.');
  }

  return id.toLowerCase();
}

function validateBody(body, creating = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('A JSON object is required.');
  }

  const allowed = ['label', 'targetChapterId', 'position'];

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

  if ('label' in body) {
    if (typeof body.label !== 'string') {
      invalid('Label must be a string.');
    }

    const label = body.label.trim();

    if ([...label].length < 1 || [...label].length > 120) {
      invalid('Label must contain 1-120 characters.');
    }

    input.label = label;
  }

  if ('targetChapterId' in body) {
    input.targetChapterId = validateId(body.targetChapterId);
  }

  if ('position' in body) {
    if (!Number.isInteger(body.position) || body.position < 1 || body.position > 3) {
      invalid('Position must be an integer between 1 and 3.');
    }

    input.position = body.position;
  }

  return input;
}

export function createChoiceService(pool) {
  const repository = createChoiceRepository(pool);

  return {
    create(chapterId, userId, body) {
      return repository.create(validateId(chapterId), userId, validateBody(body, true));
    },

    update(choiceId, userId, body) {
      return repository.update(validateId(choiceId), userId, validateBody(body));
    },

    remove(choiceId, userId) {
      return repository.remove(validateId(choiceId), userId);
    },
  };
}
