import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createRateLimiter } from './config/rate-limit.js';
import { pinoHttp } from 'pino-http';
import { randomUUID } from 'node:crypto';
import { env } from './env.js';
import { db } from './config/database.js';
import { logger } from './config/logger.js';
import { ApiError } from './utils/errors.js';
import { errorHandler } from './middleware/error.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { productsRouter } from './modules/products/products.routes.js';
import { cartRouter } from './modules/cart/cart.routes.js';
import { ordersRouter } from './modules/orders/orders.routes.js';
import { quotationsRouter } from './modules/quotations/quotations.routes.js';
import { paymentsRouter } from './modules/payments/payments.routes.js';
import { siteAssetRouter, siteRouter, readManagedCatalog } from './modules/site/site.routes.js';
import { portalRouter } from './modules/auth/portal.routes.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY_HOPS);
app.use(pinoHttp({ logger, genReqId: () => randomUUID() }));
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.origins.includes(origin)) callback(null, true);
    else callback(new ApiError(403, 'Origin is not allowed'));
  },
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.get('/health/live', (_req, res) => { res.json({ status: 'ok' }); });
app.get('/health/ready', async (_req, res) => {
  try { await db.$queryRaw`SELECT 1`; res.json({ status: 'ready' }); }
  catch { res.status(503).json({ status: 'unavailable' }); }
});
app.use('/api/v1/site/asset', siteAssetRouter);
app.use('/api', createRateLimiter('api'));
app.use('/api/v1/site', siteRouter);
app.use(express.json({ limit: '100kb' }));
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/portal', portalRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/categories', categoriesRouter);
app.use('/api/v1/products', productsRouter);
app.get('/api/v1/catalog', async (_req, res) => { res.json(await readManagedCatalog()); });
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/orders', ordersRouter);
app.use('/api/v1/quotations', quotationsRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use((_req, _res, next) => next(new ApiError(404, 'Route not found')));
app.use(errorHandler);
