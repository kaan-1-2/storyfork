import { createStoryCoverService } from '../services/story-covers.js';

export function storyCoverControllers(pool) {
  const service = createStoryCoverService(pool);

  return {
    async save(req, res) {
      res.json({ data: await service.save(req.params.id, req.user.id, req.body) });
    },

    async remove(req, res) {
      res.json({ data: await service.remove(req.params.id, req.user.id) });
    },

    async find(req, res) {
      const { contentType, image } = await service.find(req.params.id, req.user?.id);
      res.set({ 'Content-Type': contentType, 'Cache-Control': 'private, max-age=86400' });
      res.end(image);
    },
  };
}
