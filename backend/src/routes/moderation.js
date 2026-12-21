import { Router } from 'express';
import { moderationControllers } from '../controllers/moderation.js';
import { requireAdmin } from '../middleware/access.js';

export function moderationRoutes(pool) {
  const router = Router();
  const controllers = moderationControllers(pool);

  router.get('/admin/moderation', requireAdmin, controllers.list);
  router.patch('/admin/moderation/:resourceType/:id', requireAdmin, controllers.update);

  return router;
}
