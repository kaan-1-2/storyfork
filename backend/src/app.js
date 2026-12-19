import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { projectRoot } from './config.js';
import { foundationRoutes } from './routes/foundation.js';
import { requestContext, rejectSafeMethodBodies } from './middleware/request-context.js';
import { notFound, errorHandler } from './middleware/errors.js';

export function createApp({
  pool,
  config,
  frontendDist = path.join(projectRoot, 'frontend/dist'),
}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestContext);
  app.use(helmet());
  app.use('/api', rejectSafeMethodBodies, express.json({ limit: '64kb' }));
  app.use('/api/v1', foundationRoutes(pool));
  app.use('/api', notFound);

  if (config.nodeEnv === 'production') {
    const indexPath = path.join(frontendDist, 'index.html');
    if (!existsSync(indexPath)) throw new Error('Frontend build missing. Run npm run build first.');
    app.use(express.static(frontendDist, { index: false }));
    app.get('/{*path}', (req, res, next) => {
      if (path.extname(req.path) || !req.accepts('html')) return next();
      res.set('Cache-Control', 'no-cache').sendFile(indexPath);
    });
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
