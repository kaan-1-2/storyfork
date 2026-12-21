import { createCommunityAdminService } from '../services/community-admin.js';

export function communityAdminControllers(pool) {
  const service = createCommunityAdminService(pool);

  return {
    async list(req, res) {
      const result = await service.list(req.query);

      res.status(200).json(result);
    },

    async get(req, res) {
      const opening = await service.get(req.params.id);

      res.status(200).json({ data: opening });
    },

    async create(req, res) {
      const opening = await service.create(req.user.id, req.body);

      res.status(201).json({ data: opening });
    },

    async update(req, res) {
      const opening = await service.update(req.params.id, req.body);

      res.status(200).json({ data: opening });
    },

    async remove(req, res) {
      await service.remove(req.params.id);

      res.status(204).end();
    },
  };
}
