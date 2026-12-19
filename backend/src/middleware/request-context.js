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
