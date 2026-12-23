import { AppError } from '../middleware/errors.js';
import { createPlaythroughRepository } from '../repositories/playthroughs.js';
import { buildFateMap } from './fate-map.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function validateId(value, field) {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof value !== 'string' || !pattern.test(value)) {
    invalid(`Invalid ${field}.`);
  }

  return value.toLowerCase();
}

function validateBody(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('A valid request body is required.');
  }

  if (Object.keys(body).some((key) => !fields.includes(key))) {
    invalid('The request contains unsupported fields.');
  }

  if (fields.some((field) => !Object.hasOwn(body, field))) {
    invalid('Required fields are missing.');
  }
}

export function createPlaythroughService(pool) {
  const repository = createPlaythroughRepository(pool);

  async function start(userId, storyId, body) {
    storyId = validateId(storyId, 'story ID');

    validateBody(body, ['clientRequestId']);

    const clientRequestId = validateId(body.clientRequestId, 'client request ID');

    return repository.start(userId, storyId, clientRequestId);
  }

  async function get(userId, playthroughId) {
    playthroughId = validateId(playthroughId, 'playthrough ID');

    return repository.get(userId, playthroughId);
  }

  async function getMap(userId, playthroughId) {
    playthroughId = validateId(playthroughId, 'playthrough ID');

    return buildFateMap(await repository.readMap(userId, playthroughId));
  }

  async function choose(userId, playthroughId, body) {
    playthroughId = validateId(playthroughId, 'playthrough ID');

    validateBody(body, ['choiceId', 'expectedStep', 'clientRequestId']);

    const choiceId = validateId(body.choiceId, 'choice ID');

    const clientRequestId = validateId(body.clientRequestId, 'client request ID');

    if (
      !Number.isSafeInteger(body.expectedStep) ||
      body.expectedStep < 0 ||
      body.expectedStep > 2147483647
    ) {
      invalid('Invalid expected step.');
    }

    return repository.choose(userId, playthroughId, {
      choiceId,
      expectedStep: body.expectedStep,
      clientRequestId,
    });
  }

  return { start, get, getMap, choose };
}
