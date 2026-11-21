// Render legacy HTML as text rather than passing stored markup into the UI.
export function plainText(value: string) {
  return value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:p|li|br|div|tr|hr)\b[^>]*>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, entity => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' }[entity]!))
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) => {
      const point = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code);
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    }).replace(/\s+/g, ' ').trim();
}

export function priceOptions(value: string | null): { amount: number; unit: string }[] {
  if (!value?.trim()) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(value); } catch { return []; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
  return Object.entries(parsed).flatMap(([raw, unit]) => {
    const normalized = raw.replace(/\\u00a0/gi, '').replace(/[\s\u00a0,]/g, '');
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized) || typeof unit !== 'string') return [];
    const amount = Number(normalized);
    return Number.isFinite(amount) && amount > 0 ? [{ amount, unit: plainText(unit) }] : [];
  });
}

export function assetUrl(path: string | null, base: string): string | undefined {
  if (!path?.trim()) return undefined;
  const normalized = path.trim().replaceAll('\\', '/');
  if (/^[a-z][a-z0-9+.-]*:/i.test(normalized)) {
    try { const url = new URL(normalized); return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined; } catch { return undefined; }
  }
  if (normalized.startsWith('//')) return undefined;
  const root = new URL(base.endsWith('/') ? base : base + '/');
  const url = new URL(normalized.replace(/^\/+/, ''), root);
  return url.origin === root.origin && url.pathname.startsWith(root.pathname) ? url.href : undefined;
}
