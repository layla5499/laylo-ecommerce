import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import { config } from './config/env.js';
import { prisma } from './config/prisma.js';
import routes from './routes/index.js';
import { csrfProtection, csrfTokenHandler } from './middleware/csrf.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { stripeWebhook } from './controllers/payment.controller.js';
import { UPLOAD_DIR } from './services/storage.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.TRUST_PROXY) app.set('trust proxy', config.TRUST_PROXY);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow the SPA to load /uploads images
      contentSecurityPolicy: config.SERVE_FRONTEND
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://js.stripe.com'],
              frameSrc: ["'self'", 'https://js.stripe.com', 'https://hooks.stripe.com'],
              connectSrc: ["'self'", 'https://api.stripe.com'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
            },
          }
        : undefined,
    }),
  );
  app.use(
    cors({
      origin: (origin, cb) => {
        // Allow same-origin / server-to-server requests (no Origin header) and configured origins only
        if (!origin || config.allowedOrigins.includes(origin.replace(/\/$/, ''))) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    }),
  );
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));
  app.use(compression());

  // Stripe needs the raw body to verify the webhook signature, so this route comes before express.json()
  app.post('/api/payments/webhook/stripe', express.raw({ type: 'application/json', limit: '1mb' }), stripeWebhook);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    let database = 'up';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }
    res.status(database === 'up' ? 200 : 503).json({ status: database === 'up' ? 'ok' : 'degraded', database, time: new Date().toISOString() });
  });
  app.get('/api/csrf-token', csrfTokenHandler);

  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', fallthrough: false, dotfiles: 'deny' }));
  app.use('/api', apiLimiter, csrfProtection, routes);
  app.use('/api', notFoundHandler);

  // Optional single-service deployment: serve the built React app from the API server
  const dist = path.resolve(__dirname, '../../frontend/dist');
  if (config.SERVE_FRONTEND && fs.existsSync(dist)) {
    app.use(express.static(dist, { index: false, maxAge: '1y', immutable: true }));
    app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
