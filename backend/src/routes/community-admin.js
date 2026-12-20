import { Router } from 'express';
import { communityAdminControllers } from '../controllers/community-admin.js';
import { requireAdmin } from '../middleware/access.js';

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

  return router;
}
