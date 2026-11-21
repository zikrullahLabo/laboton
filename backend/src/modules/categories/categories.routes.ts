import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { authenticate, adminOnly } from '../../middleware/auth.js';
import { id, slug, pageArgs } from '../../utils/validation.js';
import { env } from '../../env.js';
import { ApiError } from '../../utils/errors.js';
import { readLegacyCatalog } from '../products/legacy-catalog.routes.js';

export const categoriesRouter = Router();
const body = z.object({ name: z.string().trim().min(1).max(150), slug }).strict();
categoriesRouter.get('/', async (req, res) => {
  const { skip, take, page, limit } = pageArgs(req.query);
  if (env.CATALOG_SOURCE === 'legacy') {
    const categories = (await readLegacyCatalog()).categoryRecords;
    res.json({ data: categories.slice(skip, skip + take), meta: { page, limit, total: categories.length } }); return;
  }
  const [data, total] = await db.$transaction([db.category.findMany({ skip, take, orderBy: { name: 'asc' } }), db.category.count()]);
  res.json({ data, meta: { page, limit, total } });
});
categoriesRouter.post('/', authenticate, adminOnly, async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') throw new ApiError(409, 'Legacy catalog is read-only; use the existing catalog administration');
  res.status(201).json({ data: await db.category.create({ data: body.parse(req.body) }) });
});
categoriesRouter.patch('/:id', authenticate, adminOnly, async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') throw new ApiError(409, 'Legacy catalog is read-only; use the existing catalog administration');
  res.json({ data: await db.category.update({ where: { id: id.parse(req.params.id) }, data: body.partial().parse(req.body) }) });
});
categoriesRouter.delete('/:id', authenticate, adminOnly, async (req, res) => {
  if (env.CATALOG_SOURCE === 'legacy') throw new ApiError(409, 'Legacy catalog is read-only; use the existing catalog administration');
  await db.category.delete({ where: { id: id.parse(req.params.id) } });
  res.status(204).end();
});
