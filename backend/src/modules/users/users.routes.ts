import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate, adminOnly, publicUser } from '../../middleware/auth.js';
import { id, pageArgs } from '../../utils/validation.js';
import { ApiError } from '../../utils/errors.js';

export const usersRouter = Router();
usersRouter.use(authenticate);
usersRouter.patch('/me', async (req, res) => {
  const data = z.object({ name: z.string().trim().min(1).max(100) }).strict().parse(req.body);
  res.json({ data: await db.user.update({ where: { id: req.auth!.userId }, data, select: publicUser }) });
});
usersRouter.get('/', adminOnly, async (req, res) => {
  const { skip, take, page, limit } = pageArgs(req.query);
  const [data, total] = await db.$transaction([db.user.findMany({ skip, take, select: publicUser, orderBy: { createdAt: 'desc' } }), db.user.count()]);
  res.json({ data, meta: { page, limit, total } });
});
usersRouter.patch('/:id', adminOnly, async (req, res) => {
  const userId = id.parse(req.params.id);
  const data = z.object({ active: z.boolean() }).strict().parse(req.body);
  if (userId === req.auth!.userId && !data.active) throw new ApiError(409, 'You cannot deactivate your own administrator account');
  res.json({ data: await db.user.update({ where: { id: userId }, data, select: publicUser }) });
});
