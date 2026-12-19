import { AppError } from '../middleware/errors.js';
import { createPublicationRepository } from '../repositories/publication.js';

function validateRequest(id, body) {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof id !== 'string' || !pattern.test(id)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid resource ID.');
  }

  if (body !== undefined) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This action does not accept a request body.');
  }

  return id.toLowerCase();
}

export function createPublicationService(pool) {
  const repository = createPublicationRepository(pool);

  return {
    validate(id, userId, body) {
      return repository.validate(validateRequest(id, body), userId);
    },

    publish(id, userId, body) {
      return repository.publish(validateRequest(id, body), userId);
    },
  };
}
