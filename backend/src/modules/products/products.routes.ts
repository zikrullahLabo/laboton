import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate, adminOnly } from '../../middleware/auth.js';
import { id, money, slug, pageArgs } from '../../utils/validation.js';
import { ApiError } from '../../utils/errors.js';
import { env } from '../../env.js';
import { readLegacyCatalog } from './legacy-catalog.routes.js';

export const productsRouter = Router();
const body = z.object({
  name: z.string().trim().min(1).max(200), sku: z.string().trim().min(1).max(100), slug,
  description: z.string().max(20000), price: money,
  currency: z.literal('INR').default('INR'), stock: z.number().int().min(0).max(2147483647),
  categoryId: id, imageUrl: z.url().max(2048).refine(s => ['http:', 'https:'].includes(new URL(s).protocol)).nullable().optional(),
  active: z.boolean().default(true),
}).strict();
productsRouter.get('/', async (req, res) => {
  const { skip, take, page, limit } = pageArgs(req.query);
  if (env.CATALOG_SOURCE === 'legacy') {
    const filter = z.object({ categoryId: z.string().regex(/^\d+$/).optional(), search: z.string().trim().max(100).optional() }).parse(req.query);
    const catalog = await readLegacyCatalog();
    const query = filter.search?.toLowerCase();
    const filtered = catalog.products.filter(product => (!filter.categoryId || product.categoryId === filter.categoryId) && (!query || `${product.name} ${product.sku} ${product.description}`.toLowerCase().includes(query)));
    res.json({ data: filtered.slice(skip, skip + take), meta: { page, limit, total: filtered.length } }); return;
  }
  const filter = z.object({ categoryId: id.optional(), search: z.string().trim().max(100).optional() }).parse(req.query);
  const where = { active: true, categoryId: filter.categoryId, name: filter.search ? { contains: filter.search } : undefined };
  const [data, total] = await db.$transaction([db.product.findMany({ where, skip, take, include: { category: true }, orderBy: { createdAt: 'desc' } }), db.product.count({ where })]);
  res.json({ data, meta: { page, limit, total } });
});
productsRouter.get('/:id', async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') {
    const productId = z.string().regex(/^\d+$/).parse(req.params.id);
    const data = (await readLegacyCatalog()).products.find(product => product.id === productId);
    if (!data) throw new ApiError(404, 'Product not found');
    res.json({ data }); return;
  }
  const data = await db.product.findFirst({ where: { id: id.parse(req.params.id), active: true }, include: { category: true } });
  if (!data) throw new ApiError(404, 'Product not found');
  res.json({ data });
});
productsRouter.post('/', authenticate, adminOnly, async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') throw new ApiError(409, 'Legacy catalog is read-only; use the existing catalog administration');
  res.status(201).json({ data: await db.product.create({ data: body.parse(req.body) }) });
});
productsRouter.patch('/:id', authenticate, adminOnly, async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') throw new ApiError(409, 'Legacy catalog is read-only; use the existing catalog administration');
  res.json({ data: await db.product.update({ where: { id: id.parse(req.params.id) }, data: body.partial().parse(req.body) }) });
});
productsRouter.delete('/:id', authenticate, adminOnly, async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') throw new ApiError(409, 'Legacy catalog is read-only; use the existing catalog administration');
  await db.product.update({ where: { id: id.parse(req.params.id) }, data: { active: false } });
  res.status(204).end();
});
