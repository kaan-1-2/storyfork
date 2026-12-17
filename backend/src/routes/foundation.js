import { Router } from 'express';
import { foundationControllers } from '../controllers/foundation.js';

export function foundationRoutes(pool) {
  const router = Router();
  const controllers = foundationControllers(pool);
  router.get('/health', controllers.health);
  router.get('/catalogue', controllers.catalogue);
  return router;
}
