import { Router } from 'express';
import { communityPartControllers } from '../controllers/community-parts.js';
import { requireAuth } from '../middleware/access.js';

export function communityPartRoutes(pool) {
  const router = Router();
  const controllers = communityPartControllers(pool);

  router.get('/community-stories/:id/parts', controllers.listChildren);
  router.get('/community-parts/:id/path', controllers.getPath);

  // app.js already requires a signed-in user and a CSRF token for every write;
  // requireAuth here keeps the route safe even if it is mounted elsewhere.
  router.post('/community-stories/:id/parts', requireAuth, controllers.create);
  router.patch('/community-parts/:id', requireAuth, controllers.update);
  router.delete('/community-parts/:id', requireAuth, controllers.remove);

  return router;
}
