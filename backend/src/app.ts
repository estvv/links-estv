import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import type { DB } from './db.js';
import { portalRoutes } from './routes/portals.js';
import { publicRoutes } from './routes/public.js';

export function createApp(db: DB) {
  const app = express();
  // Caddy -> nginx -> here: two proxies in front.
  app.set('trust proxy', 2);
  app.disable('x-powered-by');

  app.use(helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'same-site' },
  }));
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => void res.json({ status: 'ok', commit: config.commit }));

  app.use('/api/portals', portalRoutes(db));
  app.use('/api/public', publicRoutes(db));
  app.use('/api', (_req, res) => void res.status(404).json({ error: { code: 'not_found', message: 'Not found' } }));

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err && typeof err === 'object' && (err as { type?: string }).type === 'entity.parse.failed') {
      return void res.status(400).json({ error: { code: 'validation_error', message: 'Invalid JSON' } });
    }
    console.error('Unhandled error:', err);
    res.status(500).json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } });
  });

  return app;
}
