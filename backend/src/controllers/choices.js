import { createChoiceService } from '../services/choices.js';

export function choiceControllers(pool) {
  const service = createChoiceService(pool);

  return {
    async create(req, res) {
      const choice = await service.create(req.params.id, req.user.id, req.body);

      res.status(201).json({ data: choice });
    },

    async update(req, res) {
      const choice = await service.update(req.params.id, req.user.id, req.body);

      res.status(200).json({ data: choice });
    },

    async remove(req, res) {
      await service.remove(req.params.id, req.user.id);

      res.status(204).end();
    },
  };
}
