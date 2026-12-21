import { Router } from 'express';
import { communityControllers } from '../controllers/community.js';
import { communityPartRoutes } from './community-parts.js';

export function communityRoutes(pool) {
  const router = Router();
  const controllers = communityControllers(pool);

  router.get('/community-stories', controllers.listOpenings);
  router.get('/community-stories/:id', controllers.getOpening);

  // SF-07 continuation routes share this entry point, so app.js needs no new lines.
  router.use(communityPartRoutes(pool));

  return router;
}
