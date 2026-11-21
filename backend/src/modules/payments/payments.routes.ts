import { Router } from 'express';
import { Prisma } from '../../generated/prisma/client.js';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate, adminOnly } from '../../middleware/auth.js';
import { id, pageArgs } from '../../utils/validation.js';
import { ApiError } from '../../utils/errors.js';

// Manual/offline payments only. Never accept a paid status from a customer.
export const paymentsRouter = Router();
paymentsRouter.use(authenticate);
paymentsRouter.post('/', async (req, res) => {
  const { orderId } = z.object({ orderId: id }).strict().parse(req.body);
  const data = await db.$transaction(async tx => {
    const order = await tx.order.findFirst({ where: { id: orderId, userId: req.auth!.userId } });
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.status === 'CANCELLED') throw new ApiError(409, 'Order is cancelled');
    return tx.payment.upsert({ where: { orderId }, create: { orderId, amount: order.total, currency: order.currency }, update: {} });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  res.status(201).json({ data });
});
paymentsRouter.get('/', async (req, res) => {
  const { skip, take, page, limit } = pageArgs(req.query);
  const where = req.auth!.role === 'ADMIN' ? {} : { order: { userId: req.auth!.userId } };
  const [data, total] = await db.$transaction([db.payment.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }), db.payment.count({ where })]);
  res.json({ data, meta: { page, limit, total } });
});
paymentsRouter.get('/:id', async (req, res) => {
  const data = await db.payment.findFirst({ where: { id: id.parse(req.params.id), ...(req.auth!.role === 'ADMIN' ? {} : { order: { userId: req.auth!.userId } }) } });
  if (!data) throw new ApiError(404, 'Payment not found');
  res.json({ data });
});
paymentsRouter.patch('/:id/settlement', adminOnly, async (req, res) => {
  const paymentId = id.parse(req.params.id);
  const body = z.object({ status: z.enum(['SUCCEEDED', 'FAILED', 'REFUNDED']), reference: z.string().trim().min(1).max(191) }).strict().parse(req.body);
  const data = await db.$transaction(async tx => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
    const valid = payment.status === 'PENDING' ? ['SUCCEEDED', 'FAILED'].includes(body.status) : payment.status === 'SUCCEEDED' && body.status === 'REFUNDED';
    if (!valid || payment.provider !== 'MANUAL') throw new ApiError(409, 'Payment status transition is not allowed');
    if (body.status === 'SUCCEEDED' && payment.order.status === 'CANCELLED') throw new ApiError(409, 'Cannot settle a cancelled order');
    const updated = await tx.payment.updateMany({ where: { id: paymentId, status: payment.status }, data: { status: body.status, providerRef: body.reference } });
    if (updated.count !== 1) throw new ApiError(409, 'Payment was updated; retry');
    return tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  req.log.info({ actorId: req.auth!.userId, paymentId, status: body.status }, 'Manual payment settlement recorded');
  res.json({ data });
});
