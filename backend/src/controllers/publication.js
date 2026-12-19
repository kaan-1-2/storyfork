import { createPublicationService } from '../services/publication.js';

export function publicationControllers(pool) {
  const service = createPublicationService(pool);

  return {
    async validate(req, res) {
      const result = await service.validate(req.params.id, req.user.id, req.body);

      res.status(200).json({ data: result });
    },

    async publish(req, res) {
      const story = await service.publish(req.params.id, req.user.id, req.body);

      res.status(200).json({ data: story });
    },
  };
}
