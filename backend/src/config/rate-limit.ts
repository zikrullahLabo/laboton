import cluster, { type Worker } from 'node:cluster';
import { MemoryStore, rateLimit, type Store } from 'express-rate-limit';

const policies = {
  api: { windowMs: 60_000, limit: 120 },
  auth: { windowMs: 900_000, limit: 20 },
  portal: { windowMs: 900_000, limit: 20 },
};

type Policy = keyof typeof policies;
type Operation = 'increment' | 'decrement' | 'resetKey';
type Command = { type: 'rate-limit'; id: number; policy: Policy; operation: Operation; key: string };
type Reply = { type: 'rate-limit-result'; id: number; hits?: number; resetTime?: number; failed?: true };

function options(policy: Policy) {
  return { ...policies[policy], standardHeaders: 'draft-8' as const, legacyHeaders: false };
}

export function createRateLimiter(policy: Policy) {
  return rateLimit({
    ...options(policy),
    ...(cluster.isWorker ? { store: workerStore(policy) } : {}),
  });
}

export function installRateLimitCoordinator() {
  const stores = new Map<Policy, MemoryStore>();
  for (const policy of Object.keys(policies) as Policy[]) {
    const store = new MemoryStore();
    // Let express-rate-limit initialize its store with the matching policy.
    rateLimit({ ...options(policy), store });
    stores.set(policy, store);
  }

  cluster.on('message', (worker: Worker, message: Command | null) => {
    if (message?.type !== 'rate-limit') return;
    const { id, policy, operation, key } = message;
    const store = stores.get(policy);
    if (!store || typeof key !== 'string' || !['increment', 'decrement', 'resetKey'].includes(operation)) return;

    const reply = (result: Partial<Reply>) => {
      if (worker.isConnected()) worker.send({ type: 'rate-limit-result', id, ...result }, () => {});
    };
    void store[operation](key).then(hit => {
      reply(hit ? { hits: hit.totalHits, resetTime: hit.resetTime?.getTime() } : {});
    }, () => reply({ failed: true }));
  });
}

let sequence = 0;
const pending = new Map<number, (error: Error | null, reply?: Reply) => void>();

function workerStore(policy: Policy): Store {
  if (process.listenerCount('message', handleReply) === 0) process.on('message', handleReply);
  return {
    prefix: policy,
    async increment(key) {
      const reply = await request(policy, 'increment', key);
      if (reply.hits === undefined) throw new Error('Missing rate-limit count');
      return { totalHits: reply.hits, resetTime: reply.resetTime === undefined ? undefined : new Date(reply.resetTime) };
    },
    async decrement(key) { await request(policy, 'decrement', key); },
    async resetKey(key) { await request(policy, 'resetKey', key); },
  };
}

function handleReply(message: Reply | null) {
  if (message?.type !== 'rate-limit-result') return;
  pending.get(message.id)?.(message.failed ? new Error('Rate-limit operation failed') : null, message);
}

function request(policy: Policy, operation: Operation, key: string): Promise<Reply> {
  return new Promise((resolve, reject) => {
    if (!process.send || !process.connected) {
      reject(new Error('Rate-limit coordinator is disconnected'));
      return;
    }
    const id = ++sequence;
    const timer = setTimeout(() => finish(new Error('Rate-limit coordinator timed out')), 2_000).unref();
    function finish(error: Error | null, reply?: Reply) {
      clearTimeout(timer);
      pending.delete(id);
      if (error) reject(error);
      else if (reply) resolve(reply);
    }
    pending.set(id, finish);
    try {
      process.send({ type: 'rate-limit', id, policy, operation, key } satisfies Command, error => {
        if (error) finish(error);
      });
    } catch (error) {
      clearTimeout(timer);
      pending.delete(id);
      reject(error);
    }
  });
}
