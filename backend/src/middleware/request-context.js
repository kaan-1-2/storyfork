import { randomUUID } from 'node:crypto';
import { AppError } from './errors.js';

export function requestContext(_req, res, next) {
  res.locals.requestId = randomUUID();
  res.set('X-Request-Id', res.locals.requestId);
  next();
}

export function rejectSafeMethodBodies(req, _res, next) {
  if (
    ['GET', 'DELETE'].includes(req.method) &&
    (Number(req.headers['content-length']) > 0 || req.headers['transfer-encoding'])
  ) {
    return next(
      new AppError(400, 'VALIDATION_ERROR', 'This method does not accept a request body.'),
    );
  }
  next();
}

function containsNull(value) {
  if (typeof value === 'string') return value.includes('\0');
  if (value && typeof value === 'object') return Object.values(value).some(containsNull);
  return false;
}

// PostgreSQL text cannot hold the NUL character, so no field of any feature may contain it.
export function rejectNullCharacters(req, _res, next) {
  if (/%00/.test(req.originalUrl) || containsNull(req.body)) {
    return next(
      new AppError(
        400,
        'VALIDATION_ERROR',
        'The request contains a character that is not allowed.',
      ),
    );
  }
  next();
}
