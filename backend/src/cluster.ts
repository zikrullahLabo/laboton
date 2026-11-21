import cluster from 'node:cluster';
import { logger } from './config/logger.js';
import { installRateLimitCoordinator } from './config/rate-limit.js';
import { env } from './env.js';

if (cluster.isWorker || env.WEB_CONCURRENCY === 1) {
  await import('./server.js');
} else {
  cluster.schedulingPolicy = cluster.SCHED_RR;
  installRateLimitCoordinator();

  const listening = new Set<number>();
  let stopping = false;

  function shutdown(reason: string, exitCode = 0) {
    if (stopping) return;
    stopping = true;
    process.exitCode = exitCode;
    logger.info({ reason }, 'Stopping cluster workers');

    const workers = Object.values(cluster.workers ?? {});
    for (const worker of workers) {
      if (worker?.isConnected()) worker.send('shutdown', () => {});
    }

    setTimeout(() => {
      for (const worker of workers) {
        if (worker && !worker.isDead()) worker.process.kill('SIGKILL');
      }
    }, 12_000).unref();
  }

  if (process.send) process.on('disconnect', () => shutdown('Supervisor disconnected'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  cluster.on('listening', worker => listening.add(worker.id));
  cluster.on('exit', (worker, code, signal) => {
    const wasListening = listening.delete(worker.id);
    if (stopping) return;
    logger.warn({ worker: worker.id, code, signal }, 'Cluster worker exited');
    if (!wasListening) {
      shutdown('Worker failed before listening', 1);
      return;
    }
    setTimeout(() => { if (!stopping) cluster.fork(); }, 1_000);
  });

  logger.info({ workers: env.WEB_CONCURRENCY }, 'Starting API cluster');
  for (let index = 0; index < env.WEB_CONCURRENCY; index++) cluster.fork();
}
