import { createCommunityPartService } from '../services/community-parts.js';

export function communityPartControllers(pool) {
  const service = createCommunityPartService(pool);

  // Permission flags depend on who is asking, so the signed-in user (or null) is passed on.
  async function listChildren(req, res) {
    const result = await service.listChildren(req.params.id, req.query, req.user?.id ?? null);
    res.status(200).json(result);
  }

  async function getPath(req, res) {
    const path = await service.getPath(req.params.id, req.user?.id ?? null);
    res.status(200).json({ data: path });
  }

  return {
    listChildren,
    getPath,
  };
}
