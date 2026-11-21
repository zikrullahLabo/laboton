import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate } from '../../middleware/auth.js';
import { id, quantity } from '../../utils/validation.js';
import { ApiError } from '../../utils/errors.js';

export const cartRouter = Router();
cartRouter.use(authenticate);
cartRouter.get('/', async (req, res) => {
  res.json({ data: await db.cartItem.findMany({ where: { userId: req.auth!.userId }, include: { product: true }, orderBy: { id: 'asc' } }) });
});
cartRouter.put('/items/:productId', async (req, res) => {
  const productId = id.parse(req.params.productId);
  const data = z.object({ quantity }).strict().parse(req.body);
  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product?.active) throw new ApiError(404, 'Product not found');
  if (product.stock < data.quantity) throw new ApiError(409, 'Insufficient stock');
  const userId = req.auth!.userId;
  res.json({ data: await db.cartItem.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId, ...data }, update: data }) });
});
cartRouter.delete('/items/:productId', async (req, res) => {
  await db.cartItem.deleteMany({ where: { userId: req.auth!.userId, productId: id.parse(req.params.productId) } });
  res.status(204).end();
});
cartRouter.delete('/', async (req, res) => {
  await db.cartItem.deleteMany({ where: { userId: req.auth!.userId } });
  res.status(204).end();
});
