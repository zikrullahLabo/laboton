import { Router } from 'express';
import { db } from '../../config/database.js';
import { env } from '../../env.js';
import { assetUrl, plainText, priceOptions } from './legacy-catalog.mapper.js';

export const legacyCatalogRouter = Router();
export async function readLegacyCatalog() {
  // Explicit read-only models: existing commerce records and legacy rows are never modified.
  const [rows, categories, specifications] = await db.$transaction([
    db.legacyProduct.findMany({ where: { status: 1 }, orderBy: { id: 'asc' } }),
    db.legacyCategory.findMany({ where: { status: 1 }, orderBy: { name: 'asc' } }),
    db.legacyProductSpec.findMany({ orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
  ]);
  const byCategory = new Map(categories.map(category => [category.id.toString(), category]));
  const bySku = new Map<string, string[]>();
  for (const spec of specifications) {
    const values = bySku.get(spec.sku) || [];
    values.push(`${plainText(spec.field)}: ${plainText(spec.value)}`);
    bySku.set(spec.sku, values);
  }
  const products = rows.filter(row => byCategory.has(row.categoryId.toString())).map(row => {
    const prices = priceOptions(row.price);
    return {
      id: row.id.toString(), sku: row.sku, series: row.series, slug: row.pageUrl,
      name: plainText(row.name), category: plainText(byCategory.get(row.categoryId.toString())!.name), categoryId: row.categoryId.toString(),
      price: prices.at(0)?.amount ?? null, priceUnit: prices.at(0)?.unit ?? null, priceOptions: prices, currency: env.CATALOG_CURRENCY,
      description: plainText(row.description), features: plainText(row.features), applications: plainText(row.applications),
      imageUrl: assetUrl(row.imageUrl, env.CATALOG_ASSET_BASE_URL), specs: bySku.get(row.sku) || [],
      kind: 'instrument', badge: '', purchasable: false,
    };
  });
  return {
    products, categories: categories.map(category => plainText(category.name)), source: 'tmp_products', total: products.length,
    categoryRecords: categories.map(category => ({ id: category.id.toString(), name: plainText(category.name), parentId: category.parentId.toString(), slug: category.pageUrl, description: plainText(category.description), imageUrl: assetUrl(category.imageUrl, env.CATALOG_ASSET_BASE_URL) })),
  };
}
legacyCatalogRouter.get('/', async (_req, res) => { res.json(await readLegacyCatalog()); });
