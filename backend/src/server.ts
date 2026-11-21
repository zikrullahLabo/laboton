import type { Server } from 'node:http';
import { app } from './app.js';
import { db } from './config/database.js';
import { logger } from './config/logger.js';
import { env } from './env.js';

async function start() {
  let server: Server | undefined;
  let closing = false;
  let exitCode = 0;

  function disconnect() {
    void db.$disconnect().then(() => process.exit(exitCode), () => process.exit(1));
  }

  function shutdown(signal: string, code = 0) {
    if (closing) return;
    closing = true;
    exitCode = code;
    logger.info({ signal }, 'Shutting down');
    setTimeout(() => process.exit(1), 10_000).unref();
    // A shutdown during startup drains Prisma as soon as the connection settles.
    server?.close(disconnect);
  }

  if (process.send) {
    process.on('message', message => { if (message === 'shutdown') shutdown('cluster shutdown'); });
    process.on('disconnect', () => shutdown('cluster disconnect'));
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('uncaughtException', err => { logger.fatal({ err }, 'Uncaught exception'); shutdown('uncaughtException', 1); });
  process.on('unhandledRejection', err => { logger.fatal({ err }, 'Unhandled rejection'); shutdown('unhandledRejection', 1); });

  await db.$connect();
  if (closing) {
    disconnect();
    return;
  }
  server = app.listen(env.PORT, env.HOST, () => logger.info({ port: env.PORT, host: env.HOST, mode: env.NODE_ENV }, 'API listening'));
  server.requestTimeout = 30_000;
  server.headersTimeout = 35_000;
  server.on('error', err => { logger.fatal({ err }, 'HTTP server failed'); shutdown('HTTP server error', 1); });
}
void start().catch(async err => {
  logger.fatal({ err }, 'Startup failed');
  try { await db.$disconnect(); } finally { process.exit(1); }
});
