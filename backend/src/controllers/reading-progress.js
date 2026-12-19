
import { createReadingProgressService } from '../services/reading-progress.js';

export function readingProgressControllers(pool) {
  const service = createReadingProgressService(pool);

  async function listProgress(req, res) {
    const result = await service.listProgress(
      req.user.id,
      req.query,
    );

    res.status(200).json(result);
  }

  async function getStatistics(req, res) {
    const data = await service.getStatistics(
      req.user.id,
      req.params.id,
    );

    res.status(200).json({ data });
  }

  return { listProgress, getStatistics };
}
