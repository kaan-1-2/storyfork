import { createPlaythroughService } from '../services/playthroughs.js';

export function playthroughControllers(pool) {
  const service = createPlaythroughService(pool);

  async function start(req, res) {
    const result = await service.start(req.user.id, req.params.id, req.body);

    res.status(result.status).json(result.body);
  }

  async function get(req, res) {
    const data = await service.get(req.user.id, req.params.id);

    res.status(200).json({ data });
  }

  async function getMap(req, res) {
    const data = await service.getMap(req.user.id, req.params.id);

    res.status(200).json({ data });
  }

  async function choose(req, res) {
    const result = await service.choose(req.user.id, req.params.id, req.body);

    res.status(result.status).json(result.body);
  }

  return { start, get, getMap, choose };
}
