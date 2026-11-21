import type { ErrorRequestHandler } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import { ZodError } from 'zod';
import { ApiError } from '../utils/errors.js';
import { logger } from '../config/logger.js';

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Validation failed', issues: error.issues.map(({ path, message }) => ({ path, message })) }); return;
  }
  if (error instanceof ApiError) { res.status(error.status).json({ error: error.message }); return; }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') { res.status(409).json({ error: 'A record with these unique details already exists' }); return; }
    if (error.code === 'P2025') { res.status(404).json({ error: 'Record not found' }); return; }
    if (error.code === 'P2003') { res.status(409).json({ error: 'Related record is missing or still in use' }); return; }
    if (error.code === 'P2034') { res.status(409).json({ error: 'Concurrent update; retry the request with the same idempotency key' }); return; }
  }
  if (error?.type === 'entity.parse.failed') { res.status(400).json({ error: 'Invalid JSON body' }); return; }
  if (error?.type === 'entity.too.large') { res.status(413).json({ error: 'Request body too large' }); return; }
  logger.error({ err: error, requestId: req.id }, 'Request failed');
  res.status(500).json({ error: 'Internal server error', requestId: req.id });
};
