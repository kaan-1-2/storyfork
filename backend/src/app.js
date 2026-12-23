import express, { Router } from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { projectRoot } from './config.js';
import { foundationRoutes } from './routes/foundation.js';
import { branchingRoutes } from './routes/branching.js';
import { communityRoutes } from './routes/community.js';
import { communityAdminRoutes } from './routes/community-admin.js';
import { personalAreaRoutes } from './routes/personal-area.js';
import {
  requestContext,
  rejectNullCharacters,
  rejectSafeMethodBodies,
} from './middleware/request-context.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { createAuthentication } from './authentication.js';
import { requireAuth, requireAdmin } from './middleware/access.js';
import { authenticatedWrites } from './middleware/csrf.js';

export function createApp({
  pool,
  config,
  frontendDist = path.join(projectRoot, 'frontend/dist'),
  authOptions = {},
  featureRoutes = [],
}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy || false);

  app.use(requestContext);
  app.use(helmet());

  app.use('/api', rejectSafeMethodBodies, express.json({ limit: '64kb' }), rejectNullCharacters);

  const authentication = createAuthentication(pool, config, authOptions);

  app.locals.closeAuthentication = authentication.close;

  const api = Router();

  api.use(authentication.middleware);
  api.use('/auth', authentication.router);
  api.use('/admin', requireAdmin);
  api.use('/me', requireAuth);
  api.use(authenticatedWrites(authentication.csrf));

  if (featureRoutes.length) api.use(...featureRoutes);

  api.use(branchingRoutes(pool));
  api.use(personalAreaRoutes(pool));
  api.use(communityRoutes(pool));
  api.use(communityAdminRoutes(pool));
  api.use(foundationRoutes(pool));

  app.use('/api/v1', api);
  app.use('/api', notFound);

  if (config.nodeEnv === 'production') {
    const indexPath = path.join(frontendDist, 'index.html');

    if (!existsSync(indexPath)) {
      throw new Error('Frontend build missing. Run npm run build first.');
    }

    app.use(express.static(frontendDist, { index: false }));

    app.get('/{*path}', (req, res, next) => {
      if (path.extname(req.path) || !req.accepts('html')) {
        return next();
      }

      res.set('Cache-Control', 'no-cache').sendFile(indexPath);
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
