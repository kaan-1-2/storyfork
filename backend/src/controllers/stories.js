import { createStoryService } from '../services/stories.js';

export function storyControllers(pool) {
  const service = createStoryService(pool);

  return {
    async create(req, res) {
      const story = await service.create(req.user.id, req.body);

      res.status(201).json({ data: story });
    },

    async update(req, res) {
      const story = await service.update(req.params.id, req.user.id, req.body);

      res.status(200).json({ data: story });
    },

    async remove(req, res) {
      await service.remove(req.params.id, req.user.id);

      res.status(204).end();
    },

    async getEditor(req, res) {
      const graph = await service.getEditor(req.params.id, req.user.id);

      res.status(200).json({ data: graph });
    },
  };
}
