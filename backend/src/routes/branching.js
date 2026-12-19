
import { Router } from 'express';
import { branchingControllers } from '../controllers/branching.js';
import { storyControllers } from '../controllers/stories.js';
import { chapterControllers } from '../controllers/chapters.js';
import { choiceControllers } from '../controllers/choices.js';
import { publicationControllers } from '../controllers/publication.js';
import { playthroughControllers } from '../controllers/playthroughs.js';
import { readingProgressControllers } from '../controllers/reading-progress.js';
import { requireAuth } from '../middleware/access.js';

export function branchingRoutes(pool) {
  const router = Router();
  const controllers = branchingControllers(pool);
  const stories = storyControllers(pool);
  const chapters = chapterControllers(pool);
  const choices = choiceControllers(pool);
  const publication = publicationControllers(pool);
  const playthroughs = playthroughControllers(pool);
  const progress = readingProgressControllers(pool);

  router.get('/stories', controllers.listStories);
  router.get('/stories/:id', controllers.getPublicStory);

  router.get('/me/stories', requireAuth, controllers.listOwnStories);

  router.post('/stories', requireAuth, stories.create);
  router.get('/stories/:id/editor', requireAuth, stories.getEditor);
  router.patch('/stories/:id', requireAuth, stories.update);
  router.delete('/stories/:id', requireAuth, stories.remove);

  router.post('/stories/:id/chapters', requireAuth, chapters.create);
  router.patch('/chapters/:id', requireAuth, chapters.update);
  router.delete('/chapters/:id', requireAuth, chapters.remove);

  router.post('/chapters/:id/choices', requireAuth, choices.create);
  router.patch('/choices/:id', requireAuth, choices.update);
  router.delete('/choices/:id', requireAuth, choices.remove);

  router.post('/stories/:id/validate', requireAuth, publication.validate);
  router.post('/stories/:id/publish', requireAuth, publication.publish);

  router.post(
    '/stories/:id/playthroughs',
    requireAuth,
    playthroughs.start,
  );

  router.get(
    '/playthroughs/:id',
    requireAuth,
    playthroughs.get,
  );

  router.post(
    '/playthroughs/:id/choices',
    requireAuth,
    playthroughs.choose,
  );

  router.get(
    '/me/library',
    requireAuth,
    progress.listProgress,
  );

  router.get(
    '/stories/:id/stats',
    requireAuth,
    progress.getStatistics,
  );

  return router;
}
