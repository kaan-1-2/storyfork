import { Router } from 'express';
import { personalControllers } from '../controllers/personal.js';
import { requireAuth } from '../middleware/access.js';

// SF-09: favorites, community bookmarks, library sections, and own contributions.
export function personalRoutes(pool) {
  const router = Router();
  const controllers = personalControllers(pool);

  router.put('/me/favorites/:storyId', requireAuth, controllers.addFavorite);
  router.delete('/me/favorites/:storyId', requireAuth, controllers.removeFavorite);
  router.put('/me/bookmarks/:communityStoryId', requireAuth, controllers.setBookmark);
  router.delete('/me/bookmarks/:communityStoryId', requireAuth, controllers.removeBookmark);
  router.get('/me/library', requireAuth, controllers.listLibrary);
  router.get('/me/contributions', requireAuth, controllers.listContributions);

  return router;
}
