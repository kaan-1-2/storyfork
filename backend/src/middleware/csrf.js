import { timingSafeEqual } from 'node:crypto';
import { AppError } from './errors.js';
import { requireAuth } from './access.js';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(publicOrigin) {
  return (req, _res, next) => {
    if (safeMethods.has(req.method)) return next();
    const token = req.get('X-CSRF-Token');
    const expected = req.session?.csrfToken;
    if (
      req.get('Origin') !== publicOrigin ||
      typeof token !== 'string' ||
      typeof expected !== 'string' ||
      Buffer.byteLength(token) !== Buffer.byteLength(expected) ||
      !timingSafeEqual(Buffer.from(token), Buffer.from(expected))
    ) {
      return next(
        new AppError(
          403,
          'CSRF_INVALID',
          'Your session could not be verified. Refresh the session and try again.',
        ),
      );
    }
    next();
  };
}

export function authenticatedWrites(csrf) {
  return (req, res, next) => {
    if (safeMethods.has(req.method)) return next();
    if (!req.user) return requireAuth(req, res, next);
    csrf(req, res, next);
  };
}
