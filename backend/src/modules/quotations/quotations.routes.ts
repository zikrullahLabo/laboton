import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate, adminOnly } from '../../middleware/auth.js';
import { id, quantity, pageArgs } from '../../utils/validation.js';
import { ApiError } from '../../utils/errors.js';

export const quotationsRouter = Router();
quotationsRouter.use(authenticate);
quotationsRouter.post('/', async (req, res) => {
  const data = z.object({
    name: z.string().trim().min(1).max(100), email: z.email().max(191), organization: z.string().trim().max(150).optional(),
    buyerType: z.enum(['Business / institution', 'Individual / professional', 'Education / research']),
    equipment: z.string().trim().min(1).max(200), quantity, requirements: z.string().trim().max(4000).default(''),
  }).strict().parse(req.body);
  res.status(201).json({ data: await db.quotation.create({ data: { ...data, userId: req.auth!.userId } }) });
});
quotationsRouter.get('/', async (req, res) => {
  const { skip, take, page, limit } = pageArgs(req.query);
  const where = req.auth!.role === 'ADMIN' ? {} : { userId: req.auth!.userId };
  const [data, total] = await db.$transaction([db.quotation.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }), db.quotation.count({ where })]);
  res.json({ data, meta: { page, limit, total } });
});
quotationsRouter.get('/:id', async (req, res) => {
  const data = await db.quotation.findFirst({ where: { id: id.parse(req.params.id), ...(req.auth!.role === 'ADMIN' ? {} : { userId: req.auth!.userId }) } });
  if (!data) throw new ApiError(404, 'Quotation not found');
  res.json({ data });
});
quotationsRouter.patch('/:id/status', adminOnly, async (req, res) => {
  const data = z.object({ status: z.enum(['REQUESTED', 'REVIEWING', 'QUOTED', 'CLOSED']) }).strict().parse(req.body);
  res.json({ data: await db.quotation.update({ where: { id: id.parse(req.params.id) }, data }) });
});
