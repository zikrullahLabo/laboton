import { json, Router } from 'express';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { ApiError } from '../../utils/errors.js';
import { requireAdmin, requirePortal } from '../auth/portal.routes.js';
import { readLegacyCatalog } from '../products/legacy-catalog.routes.js';
import { Prisma } from '../../generated/prisma/client.js';
import { entryId, schemas } from './site.schema.js';

export const siteRouter = Router();
export const siteAssetRouter = Router();
const kinds = z.enum(['product', 'category', 'page', 'settings', 'gallery']);
const upload = z.object({
  mime: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  base64: z.base64().max(2_800_000),
});

async function readCatalogBase(): Promise<Awaited<ReturnType<typeof readLegacyCatalog>>> {
  try {
    return await readLegacyCatalog();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021') {
      return { products: [], categories: [], categoryRecords: [], source: 'cms', total: 0 };
    }
    throw error;
  }
}

async function checkCategoryPath(tx: Prisma.TransactionClient, parentId: string, categoryId?: string) {
  const visited = new Set(categoryId ? [categoryId] : []);
  while (parentId !== '0') {
    if (visited.has(parentId)) throw new ApiError(400, 'Choose a category outside this branch');
    visited.add(parentId);
    const record = await tx.siteContent.findUnique({ where: { kind_id: { kind: 'category', id: parentId } } });
    if (record) {
      const category = schemas.category.safeParse(record.data).data;
      if (!category) throw new ApiError(400, 'Choose an existing category');
      parentId = category.parentId;
      continue;
    }
    if (!/^\d{1,19}$/.test(parentId) || BigInt(parentId) > 9_223_372_036_854_775_807n) {
      throw new ApiError(400, 'Choose an existing category');
    }
    const legacy = await tx.legacyCategory.findUnique({ where: { id: BigInt(parentId) }, select: { parentId: true, status: true } });
    if (!legacy || legacy.status !== 1) {
      // Existing legacy catalogs may contain a missing ancestor above an otherwise valid category.
      if (visited.size > (categoryId ? 2 : 1)) return;
      throw new ApiError(400, 'Choose an existing category');
    }
    parentId = legacy.parentId.toString();
  }
}

function matchesImage(bytes: Buffer, mime: string) {
  switch (mime) {
    case 'image/jpeg': return bytes.subarray(0, 3).toString('hex') === 'ffd8ff';
    case 'image/png': return bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
    case 'image/webp': return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    case 'image/gif': return ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6));
    default: return false;
  }
}

siteRouter.get('/', async (_req, res) => {
  const rows = await db.siteContent.findMany({ where: { kind: { in: ['page', 'settings', 'gallery'] } }, orderBy: { id: 'asc' } });
  res.json(rows.filter(row => row.kind !== 'page' || schemas.page.safeParse(row.data).data?.published));
});

siteAssetRouter.get('/:id', async (req, res) => {
  const id = entryId.parse(req.params.id);
  const row = await db.siteContent.findUnique({ where: { kind_id: { kind: 'asset', id } } });
  const image = upload.safeParse(row?.data).data;
  if (!image) throw new ApiError(404, 'Image not found');
  res.type(image.mime).set('Cache-Control', 'public, max-age=31536000, immutable').send(Buffer.from(image.base64, 'base64'));
});

siteRouter.use('/admin', requirePortal, requireAdmin);
siteRouter.put('/admin/asset/:id', json({ limit: '3mb' }), async (req, res) => {
  const id = entryId.parse(req.params.id);
  const data = upload.parse(req.body);
  if (!matchesImage(Buffer.from(data.base64, 'base64'), data.mime)) throw new ApiError(400, 'Choose a valid JPEG, PNG, WebP or GIF image');
  await db.siteContent.create({ data: { kind: 'asset', id, data } });
  res.status(201).json({ url: '/api/site-assets/' + id });
});
siteRouter.use('/admin', json({ limit: '1mb' }));
siteRouter.get('/admin', async (_req, res) => {
  const [records, legacy] = await Promise.all([
    db.siteContent.findMany({ where: { kind: { not: 'asset' } }, orderBy: { id: 'asc' } }),
    readCatalogBase(),
  ]);
  res.json({ records, legacy });
});

siteRouter.put('/admin/:kind/:id', async (req, res) => {
  const kind = kinds.parse(req.params.kind);
  const id = entryId.parse(req.params.id);
  const data = schemas[kind].parse(req.body);
  if (kind === 'settings' && id !== 'main') throw new ApiError(400, 'Use the main settings entry');
  if (kind === 'page') {
    const { path } = schemas.page.parse(data);
    if (/^\/(api|admin|admin-login)(\/|$)/.test(path)) throw new ApiError(400, 'That path is reserved');
    if (id !== (path === '/' ? 'home' : 'path-' + path.slice(1).replaceAll('/', '_'))) {
      throw new ApiError(400, 'Page ID must match its path');
    }
  }
  const saved = await db.$transaction(async tx => {
    if (kind === 'category') await checkCategoryPath(tx, schemas.category.parse(data).parentId, id);
    if (kind === 'product') {
      const { categoryId } = schemas.product.parse(data);
      if (categoryId === '0') throw new ApiError(400, 'Choose an existing category');
      await checkCategoryPath(tx, categoryId);
    }
    return tx.siteContent.upsert({ where: { kind_id: { kind, id } }, create: { kind, id, data }, update: { data } });
  }, { isolationLevel: 'Serializable' });
  res.json(saved);
});

siteRouter.delete('/admin/:kind/:id', async (req, res) => {
  const kind = kinds.parse(req.params.kind);
  const id = entryId.parse(req.params.id);
  if (kind === 'category' || kind === 'product') {
    const data = { deleted: true };
    await db.siteContent.upsert({ where: { kind_id: { kind, id } }, create: { kind, id, data }, update: { data } });
  } else {
    await db.siteContent.deleteMany({ where: { kind, id } });
  }
  res.status(204).end();
});

type Seo = { seoTitle?: string; seoDescription?: string };
type Gallery = { gallery?: { url: string; alt: string }[] };
export async function readManagedCatalog() {
  const [legacy, records] = await Promise.all([
    readCatalogBase(),
    db.siteContent.findMany({ where: { kind: { in: ['category', 'product'] } } }),
  ]);
  const categories = new Map(legacy.categoryRecords.map(category => [category.id, category as typeof category & Seo]));
  const hidden = new Set<string>();
  const products = new Map(legacy.products.map(product => [product.id, product as typeof product & Seo & Gallery]));
  for (const row of records) {
    if (row.kind !== 'category') continue;
    const category = schemas.category.safeParse(row.data).data;
    if (!category?.published) {
      hidden.add(row.id);
      categories.delete(row.id);
    }
    else categories.set(row.id, { ...category, id: row.id, slug: categories.get(row.id)?.slug ?? row.id });
  }
  for (const [id, category] of categories) {
    const seen = new Set([id]);
    let parentId = category.parentId;
    while (parentId !== '0') {
      const parent = categories.get(parentId);
      if (hidden.has(parentId) || seen.has(parentId)) { hidden.add(id); categories.delete(id); break; }
      if (!parent) break;
      seen.add(parentId);
      parentId = parent.parentId;
    }
  }
  for (const row of records) {
    if (row.kind !== 'product') continue;
    const product = schemas.product.safeParse(row.data).data;
    const category = product && categories.get(product.categoryId);
    if (!product?.published || !category) { products.delete(row.id); continue; }
    const old = products.get(row.id);
    const samePrice = old && old.price === product.price && old.currency === product.currency;
    products.set(row.id, {
      ...product, id: row.id, slug: old?.slug ?? row.id, series: old?.series ?? '', category: category.name,
      features: old?.features ?? '', applications: old?.applications ?? '',
      priceUnit: samePrice ? old.priceUnit : null, priceOptions: samePrice ? old.priceOptions : [],
      kind: old?.kind ?? 'instrument', badge: '', purchasable: false,
    });
  }
  const categoryRecords = [...categories.values()];
  const publishedProducts = [...products.values()].flatMap(product => {
    const category = categories.get(product.categoryId);
    return category ? [{ ...product, category: category.name }] : [];
  });
  return { ...legacy, products: publishedProducts, categories: [...new Set(categoryRecords.map(category => category.name))], categoryRecords, total: publishedProducts.length };
}
