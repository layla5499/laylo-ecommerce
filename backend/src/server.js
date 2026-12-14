import 'dotenv/config';
import { config } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';
import { releaseAbandonedOrders } from './services/order.service.js';

const app = createApp();

const server = app.listen(config.PORT, config.HOST || undefined, () => {
  console.log(`LAYLA API listening on http://${config.HOST || 'localhost'}:${config.PORT} (${config.NODE_ENV})${config.HOST ? '' : ' on all interfaces'}`);
  console.log(`  Stripe: ${config.stripeEnabled ? 'enabled (test keys recommended)' : 'not configured - card payments disabled'}`);
  console.log(`  Images: ${config.cloudinaryEnabled ? 'Cloudinary' : 'local uploads folder'}`);
  console.log(`  Email:  ${config.smtpEnabled ? 'SMTP' : 'console only (SMTP not configured)'}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`Port ${config.PORT} is already in use by another program. Set PORT to a free port.`);
  else console.error('[server]', err);
  process.exit(1);
});

// Release stock held by card orders that were never paid
const sweep = setInterval(() => {
  releaseAbandonedOrders(60).then((n) => n && console.log(`[orders] released ${n} abandoned order(s)`)).catch((e) => console.error(e));
}, 15 * 60 * 1000);
sweep.unref();

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
