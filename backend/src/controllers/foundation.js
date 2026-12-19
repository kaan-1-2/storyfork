import { genres, covers } from '../catalogue.js';
import { AppError } from '../middleware/errors.js';

export function foundationControllers(pool) {
  return {
    async health(_req, res, next) {
      try {
        await pool.query('SELECT 1');
        res.json({ data: { status: 'ok' } });
      } catch {
        next(new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.'));
      }
    },
    catalogue(_req, res) {
      res.json({ data: { genres, covers } });
    },
  };
}
