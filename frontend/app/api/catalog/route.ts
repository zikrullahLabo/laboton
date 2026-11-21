export async function GET() {
  try {
    const base = (process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1').replace(/\/$/, '');
    const response = await fetch(`${base}/catalog`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Catalog unavailable');
    const data = await response.json();
    if (!Array.isArray(data.products) || !Array.isArray(data.categories)) throw new Error('Invalid catalog');
    const products = data.products.map((row: Record<string, unknown>) => {
      if (typeof row.id !== 'string' || typeof row.name !== 'string' || typeof row.category !== 'string' || !Array.isArray(row.specs) || (row.price !== null && (typeof row.price !== 'number' || !Number.isFinite(row.price) || row.price < 0))) throw new Error('Invalid product');
      return { ...row, price: row.price ?? 0, priceAvailable: row.price !== null };
    });
    const categoryImages: Record<string, string> = Object.create(null);
    const categoryRecords: { id: string; parentId: string; name: string }[] = [];
    if (Array.isArray(data.categoryRecords)) {
      for (const record of data.categoryRecords) {
        if (typeof record?.name === 'string' && typeof record.imageUrl === 'string' && record.imageUrl) {
          categoryImages[record.name] = record.imageUrl;
        }
        if (typeof record?.id === 'string' && typeof record.parentId === 'string' && typeof record.name === 'string') {
          categoryRecords.push({ id: record.id, parentId: record.parentId, name: record.name });
        }
      }
    }
    return Response.json({ products, categories: data.categories, categoryImages, categoryRecords }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Catalog unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
