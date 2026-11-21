import { getSiteSettings } from './lib/site';
import LoadingIndicator from './Components/LoadingIndicator';
import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from './Components/Store';
import StorefrontShell from './Components/StorefrontShell';
import { CatalogProvider } from './Components/CatalogProvider';
import { Suspense } from 'react';
import { AuthProvider } from './Components/AuthProvider';
import { WishlistProvider } from './Components/WishlistProvider';
const defaults: Metadata = {
  title: { default: 'Laboton', template: '%s | Laboton' },
  description: 'Laboratory equipment, precision instruments and everyday essentials.',
};
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  if (!settings) return defaults;
  return { title: { default: settings.seoTitle || settings.name, template: '%s | ' + settings.name }, description: settings.seoDescription || defaults.description };
}

async function PublishedStorefront({ children }: { children: React.ReactNode }) {
  return <StorefrontShell settings={await getSiteSettings()}>{children}</StorefrontShell>;
}

export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body><AuthProvider><CatalogProvider><WishlistProvider><StoreProvider><Suspense fallback={<LoadingIndicator label="Loading page…" />}><PublishedStorefront>{children}</PublishedStorefront></Suspense></StoreProvider></WishlistProvider></CatalogProvider></AuthProvider></body></html>; }
