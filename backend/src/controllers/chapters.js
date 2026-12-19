import { createChapterService } from '../services/chapters.js';

export function chapterControllers(pool) {
  const service = createChapterService(pool);

  return {
    async create(req, res) {
      const chapter = await service.create(req.params.id, req.user.id, req.body);

      res.status(201).json({ data: chapter });
    },

    async update(req, res) {
      const chapter = await service.update(req.params.id, req.user.id, req.body);

      res.status(200).json({ data: chapter });
    },

    async remove(req, res) {
      await service.remove(req.params.id, req.user.id);

      res.status(204).end();
    },
  };
}
