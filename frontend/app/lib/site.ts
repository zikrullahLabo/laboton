import { cache } from 'react';

export type SiteImage = { url: string; alt: string };
export type SiteLink = { label: string; href: string };
export type Seo = { seoTitle: string; seoDescription: string };
export type SiteSection = {
  title: string; text: string; image: string; imageAlt: string;
  linkLabel: string; href: string; gallery: SiteImage[];
  slot?: string; hidden?: boolean;
  id?: string; seoTitle?: string;
  audit?: { createdBy?: string; updatedBy?: string; updatedAt?: string };
};
export type SitePage = Seo & {
  title: string; path: string; published: boolean; replace: boolean; sections: SiteSection[];
};
export type SiteAppearance = {
  ink: string; accent: string; button: string; font: 'inter' | 'system' | 'serif';
  contentWidth: number; cardRadius: number; productImageWidth: number; productImageHeight: number;
  stickyProductImage: boolean; relatedCount: number; relatedHeading: string; detailsLabel: string; quoteLabel: string;
};
export type SiteSettings = Seo & {
  name: string; logo: string; email: string; phone: string; footer: string;
  navigation: SiteLink[]; footerLinks: SiteLink[]; appearance?: Partial<SiteAppearance>;
};
export type SiteRecord = { id: string; kind: string; data: unknown };

export function backendUrl(path: string) {
  return (process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1').replace(/\/$/, '') + path;
}

const readSite = cache(async (): Promise<SiteRecord[]> => {
  try {
    const response = await fetch(backendUrl('/site'), { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
});

export async function getSiteSettings() {
  return (await readSite()).find(record => record.kind === 'settings' && record.id === 'main')?.data as SiteSettings | undefined;
}

export async function getSitePage(path: string) {
  return (await readSite()).filter(record => record.kind === 'page')
    .map(record => record.data as SitePage).find(page => page.path === path);
}

export async function getGallery() {
  return (await readSite()).filter(record => record.kind === 'gallery').map(record => ({ id: record.id, ...(record.data as SiteImage) }));
}

type CatalogEntry = Partial<Seo> & { id: string; name: string; description: string; imageUrl?: string };
type Catalog = { products: CatalogEntry[]; categoryRecords: CatalogEntry[] };

const readCatalog = cache(async (): Promise<Catalog | undefined> => {
  try {
    const response = await fetch(backendUrl('/catalog'), { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (response.ok) return await response.json();
  } catch {
    return undefined;
  }
});

export async function getCatalogEntry(id: string, collection: keyof Catalog) {
  return (await readCatalog())?.[collection].find(entry => entry.id === id);
}

export async function getCatalogMetadata(id: string, collection: keyof Catalog) {
  const entry = await getCatalogEntry(id, collection);
  if (!entry) return {};
  const title = entry.seoTitle || entry.name;
  const description = entry.seoDescription || entry.description.slice(0, 155);
  return { title, description, openGraph: { title, description, ...(entry.imageUrl?.startsWith('http') ? { images: [entry.imageUrl] } : {}) } };
}
