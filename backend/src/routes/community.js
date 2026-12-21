import { Router } from 'express';
import { communityControllers } from '../controllers/community.js';

export function communityRoutes(pool) {
  const router = Router();
  const controllers = communityControllers(pool);

  router.get('/community-stories', controllers.listOpenings);
  router.get('/community-stories/:id', controllers.getOpening);

  return router;
}
