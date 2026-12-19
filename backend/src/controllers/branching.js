import { createBranchingService } from '../services/branching.js';

export function branchingControllers(pool) {
  const service = createBranchingService(pool);

  async function listStories(req, res) {
    const result = await service.listStories(req.query);
    res.status(200).json(result);
  }

  async function getPublicStory(req, res) {
    const story = await service.getPublicStory(req.params.id);
    res.status(200).json({ data: story });
  }

  async function listOwnStories(req, res) {
    const result = await service.listOwnStories(req.user.id, req.query);

    res.status(200).json(result);
  }

  return {
    listStories,
    getPublicStory,
    listOwnStories,
  };
}
