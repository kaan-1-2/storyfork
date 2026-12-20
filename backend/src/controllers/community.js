import { createCommunityService } from '../services/community.js';

export function communityControllers(pool) {
  const service = createCommunityService(pool);

  async function listOpenings(req, res) {
    const result = await service.listOpenings(req.query);
    res.status(200).json(result);
  }

  async function getOpening(req, res) {
    const opening = await service.getOpening(req.params.id);
    res.status(200).json({ data: opening });
  }

  return {
    listOpenings,
    getOpening,
  };
}
