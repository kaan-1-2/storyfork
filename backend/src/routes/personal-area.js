import { Router } from 'express';
import { requireAuth } from '../middleware/access.js';
import { personalAreaControllers } from '../controllers/personal-area.js';

export function personalAreaRoutes(pool) {
  const router = Router();
  const c = personalAreaControllers(pool);
  router.use('/me', requireAuth);
  router.use('/me', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  router.put('/me/favorites/:id', c.saveFavorite);
  router.delete('/me/favorites/:id', c.removeFavorite);
  router.put('/me/bookmarks/:id', c.saveBookmark);
  router.delete('/me/bookmarks/:id', c.removeBookmark);
  router.get('/me/library', c.listLibrary);
  router.get('/me/contributions', c.listContributions);
  return router;
}
