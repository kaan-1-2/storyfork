import { Router } from 'express';
import { communityAdminControllers } from '../controllers/community-admin.js';
import { requireAdmin } from '../middleware/access.js';
import { moderationRoutes } from './moderation.js';

export function communityAdminRoutes(pool) {
  const router = Router();
  const controllers = communityAdminControllers(pool);

  // app.js already guards /admin; repeating it here keeps these routes safe if remounted.
  router.use('/admin', requireAdmin);

  router.get('/admin/community-stories', controllers.list);
  router.post('/admin/community-stories', controllers.create);
  router.get('/admin/community-stories/:id', controllers.get);
  router.patch('/admin/community-stories/:id', controllers.update);
  router.delete('/admin/community-stories/:id', controllers.remove);

  // Moderation also covers branching stories; it is mounted here so all SF-06 admin
  // routes share one entry point in app.js.
  router.use(moderationRoutes(pool));

  return router;
}
