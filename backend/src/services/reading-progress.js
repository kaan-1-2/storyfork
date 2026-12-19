
import { AppError } from '../middleware/errors.js';
import { createReadingProgressRepository } from '../repositories/reading-progress.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function validateId(value) {
  const pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (typeof value !== 'string' || !pattern.test(value)) {
    invalid('Invalid story ID.');
  }

  return value.toLowerCase();
}

function parseInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    invalid('Invalid pagination value.');
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    invalid('Pagination value is out of range.');
  }

  return number;
}

export function createReadingProgressService(pool) {
  const repository = createReadingProgressRepository(pool);

  async function listProgress(userId, query) {
    if (query.section !== 'progress') {
      invalid('Invalid library section.');
    }

    const page = parseInteger(
      query.page,
      1,
      1,
      Number.MAX_SAFE_INTEGER,
    );

    const pageSize = parseInteger(
      query.pageSize,
      12,
      1,
      50,
    );

    return repository.listProgress(userId, {
      page,
      pageSize,
    });
  }

  async function getStatistics(userId, storyId) {
    return repository.getStatistics(
      userId,
      validateId(storyId),
    );
  }

  return { listProgress, getStatistics };
}
