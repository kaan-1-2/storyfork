import { createModerationService } from '../services/moderation.js';

export function moderationControllers(pool) {
  const service = createModerationService(pool);

  return {
    async list(req, res) {
      const result = await service.list(req.query);

      res.status(200).json(result);
    },

    async update(req, res) {
      const result = await service.setHidden(
        req.params.resourceType,
        req.params.id,
        req.user.id,
        req.body,
      );

      res.status(200).json({ data: result });
    },
  };
}
