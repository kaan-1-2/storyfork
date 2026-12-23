import { createPersonalService } from '../services/personal.js';

export function personalControllers(pool) {
  const service = createPersonalService(pool);

  return {
    async addFavorite(req, res) {
      res.status(200).json({ data: await service.addFavorite(req.user.id, req.params.storyId) });
    },
    async removeFavorite(req, res) {
      await service.removeFavorite(req.user.id, req.params.storyId);
      res.status(204).end();
    },
    async setBookmark(req, res) {
      const data = await service.setBookmark(req.user.id, req.params.communityStoryId, req.body);
      res.status(200).json({ data });
    },
    async removeBookmark(req, res) {
      await service.removeBookmark(req.user.id, req.params.communityStoryId);
      res.status(204).end();
    },
    async listLibrary(req, res) {
      res.status(200).json(await service.listLibrary(req.user.id, req.query));
    },
    async listContributions(req, res) {
      res.status(200).json(await service.listContributions(req.user.id, req.query));
    },
  };
}
