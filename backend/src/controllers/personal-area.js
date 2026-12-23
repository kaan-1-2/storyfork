import { createPersonalAreaService } from '../services/personal-area.js';

export function personalAreaControllers(pool) {
  const service = createPersonalAreaService(pool);
  return {
    async saveFavorite(req, res) {
      res.json({ data: await service.saveFavorite(req.user.id, req.params.id, req.body) });
    },
    async removeFavorite(req, res) {
      await service.removeFavorite(req.user.id, req.params.id, req.body);
      res.status(204).end();
    },
    async saveBookmark(req, res) {
      res.json({ data: await service.saveBookmark(req.user.id, req.params.id, req.body) });
    },
    async removeBookmark(req, res) {
      await service.removeBookmark(req.user.id, req.params.id, req.body);
      res.status(204).end();
    },
    async listLibrary(req, res) {
      res.json(await service.listLibrary(req.user.id, req.query));
    },
    async listContributions(req, res) {
      res.json(await service.listContributions(req.user.id, req.query));
    },
  };
}
