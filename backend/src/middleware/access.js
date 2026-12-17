import { AppError } from './errors.js';

export function requireAuth(req, _res, next) {
  if (!req.user) return next(new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'));
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return requireAuth(req, res, next);
  if (req.user.role !== 'admin')
    return next(new AppError(403, 'FORBIDDEN', 'Administrator access is required.'));
  next();
}

// loadResource must scope nested IDs together and return { ownerId, ... } or null.
export function requireOwner(loadResource) {
  return async (req, res, next) => {
    if (!req.user) return requireAuth(req, res, next);
    try {
      const resource = await loadResource(req);
      if (!resource || resource.ownerId !== req.user.id)
        return next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
      res.locals.resource = resource;
      next();
    } catch (error) {
      next(error);
    }
  };
}
