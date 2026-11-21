import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate, adminOnly } from '../../middleware/auth.js';
import { id, pageArgs } from '../../utils/validation.js';
import { ApiError } from '../../utils/errors.js';
import { checkout, changeOrderStatus } from './orders.service.js';

export const ordersRouter = Router();
ordersRouter.use(authenticate);
const address = z.object({
  name: z.string().trim().min(1).max(100), line1: z.string().trim().min(1).max(200), line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1).max(100), state: z.string().trim().min(1).max(100), postalCode: z.string().trim().min(1).max(20),
  country: z.string().regex(/^[A-Z]{2}$/), phone: z.string().regex(/^\+?[0-9 ()-]{7,25}$/),
}).strict();
ordersRouter.post('/', async (req, res) => {
  const key = z.string().min(8).max(100).regex(/^[a-zA-Z0-9_-]+$/).parse(req.get('Idempotency-Key'));
  const { shippingAddress } = z.object({ shippingAddress: address }).strict().parse(req.body);
  res.status(201).json({ data: await checkout(req.auth!.userId, key, shippingAddress) });
});
ordersRouter.get('/', async (req, res) => {
  const { skip, take, page, limit } = pageArgs(req.query);
  const where = req.auth!.role === 'ADMIN' ? {} : { userId: req.auth!.userId };
  const [data, total] = await db.$transaction([db.order.findMany({ where, skip, take, include: { items: true }, orderBy: { createdAt: 'desc' } }), db.order.count({ where })]);
  res.json({ data, meta: { page, limit, total } });
});
ordersRouter.get('/:id', async (req, res) => {
  const data = await db.order.findFirst({ where: { id: id.parse(req.params.id), ...(req.auth!.role === 'ADMIN' ? {} : { userId: req.auth!.userId }) }, include: { items: true, payments: true } });
  if (!data) throw new ApiError(404, 'Order not found');
  res.json({ data });
});
ordersRouter.patch('/:id/status', adminOnly, async (req, res) => {
  const { status } = z.object({ status: z.enum(['PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']) }).strict().parse(req.body);
  res.json({ data: await changeOrderStatus(id.parse(req.params.id), status) });
});
