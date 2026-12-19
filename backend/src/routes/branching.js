import { Router } from 'express';
import { branchingControllers } from '../controllers/branching.js';
import { storyControllers } from '../controllers/stories.js';
import { chapterControllers } from '../controllers/chapters.js';
import { choiceControllers } from '../controllers/choices.js';
import { publicationControllers } from '../controllers/publication.js';
import { requireAuth } from '../middleware/access.js';

export function branchingRoutes(pool) {
  const router = Router();
  const controllers = branchingControllers(pool);
  const stories = storyControllers(pool);
  const chapters = chapterControllers(pool);
  const choices = choiceControllers(pool);
  const publication = publicationControllers(pool);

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

  return router;
}
