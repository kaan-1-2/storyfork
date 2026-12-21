import { Router } from 'express';
import { communityPartControllers } from '../controllers/community-parts.js';

export function communityPartRoutes(pool) {
  const router = Router();
  const controllers = communityPartControllers(pool);

  router.get('/community-stories/:id/parts', controllers.listChildren);
  router.get('/community-parts/:id/path', controllers.getPath);

  return router;
}
