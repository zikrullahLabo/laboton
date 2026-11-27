import type { SiteRecord } from '../../lib/site';

const emptySeo = { seoTitle: '', seoDescription: '' };

export type Kind = 'product' | 'category' | 'page' | 'settings' | 'gallery';
export type Data = Record<string, unknown>;
export type Entry = { id: string; kind: Kind; data: Data; template?: true };
export type Dataset = { records: (SiteRecord & { updatedAt?: string })[]; legacy: { products: (Data & { id: string })[]; categoryRecords: (Data & { id: string })[] } };
export const defaults: Record<Kind, Data> = {
  product: { ...emptySeo, name: '', sku: '', categoryId: '', description: '', price: null, currency: 'USD', imageUrl: '', gallery: [], specs: [], published: true },
  category: { ...emptySeo, name: '', description: '', imageUrl: '', parentId: '0', published: true },
  page: { ...emptySeo, title: '', path: '/', published: true, replace: false, sections: [] },
  settings: {
    ...emptySeo, name: 'Laboton', logo: '', email: '', phone: '',
    footer: 'Precision tools. Considered choices. Equipping the people shaping what’s next.',
    navigation: [{ label: 'Catalog', href: '/categories' }, { label: 'About Us', href: '/about' }, { label: 'Contact Us', href: '/contact' }, { label: 'Gallery', href: '/gallery' }],
    footerLinks: [
      { label: 'All equipment', href: '/products' }, { label: 'Product categories', href: '/categories' },
      { label: 'Business & bulk enquiries', href: '/quote' }, { label: 'Equipment guides', href: '/resources' },
      { label: 'Gallery', href: '/gallery' }, { label: 'Contact us', href: '/contact' },
    ],
  },
  gallery: { url: '', alt: '' },
};
export const builtIn = ['/', '/about', '/contact', '/products', '/categories', '/resources', '/gallery', '/quote', '/cart', '/checkout', '/orders', '/account', '/wishlist', '/login', '/register'];
export const pageId = (path: string) => path === '/' ? 'home' : 'path-' + path.slice(1).replaceAll('/', '_');

export function itemLabel(entry: Entry) {
  return String(entry.data.name || entry.data.title || entry.data.alt || entry.data.url || entry.id);
}

export function entries(dataset: Dataset, kind: Kind): Entry[] {
  const initial = kind === 'product' ? dataset.legacy.products : kind === 'category' ? dataset.legacy.categoryRecords : [];
  const map = new Map<string, Entry>(initial.map(item => [item.id, { kind, id: item.id, data: { ...defaults[kind], ...item, imageUrl: item.imageUrl ?? '' } }]));
  if (kind === 'page') {
    for (const path of builtIn) {
      const id = pageId(path);
      const title = path === '/' ? 'Home' : path.slice(1, 2).toUpperCase() + path.slice(2);
      map.set(id, { kind, id, data: { ...defaults.page, title, path }, template: true });
    }
  }
  for (const record of dataset.records) {
    if (record.kind !== kind) continue;
    const data = record.data as Data;
    if (data.deleted && !map.get(record.id)?.template) map.delete(record.id);
    else if (data.deleted) continue;
    else map.set(record.id, { kind, id: record.id, data });
  }
  if (kind === 'settings' && !map.size) map.set('main', { kind, id: 'main', data: defaults.settings });
  return [...map.values()].sort((a, b) => itemLabel(a).localeCompare(itemLabel(b)));
}
