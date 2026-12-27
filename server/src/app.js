import path from 'node:path';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import { apiRoutes } from './routes/api.js';
import { notFound, onError } from './middleware/errors.js';

export function createApp({ repository, corsOrigins = [], clientDist = '' }) {
  const app = express();
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:'], 'connect-src': ["'self'", 'blob:', 'data:'], 'worker-src': ["'self'", 'blob:'], 'upgrade-insecure-requests': null } }
  }));
  app.use(compression());
  app.use('/api', cors({ origin: corsOrigins, methods: ['GET'] }), apiRoutes(repository), notFound);
  if (clientDist) app.use(express.static(path.resolve(clientDist), { maxAge: '1h' }));
  app.use(notFound);
  app.use(onError);
  return app;
}
