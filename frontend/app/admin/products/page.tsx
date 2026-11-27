import SiteManager from '../ui/SiteManager';
import ProductsList from '../ui/ProductsList';

export default async function Page({ searchParams }: { searchParams: Promise<{ entry?: string | string[]; add?: string }> }) {
  const { entry, add } = await searchParams;
  const initialEntry = typeof entry === 'string' ? entry : undefined;
  return initialEntry || add === '1'
    ? <SiteManager key={initialEntry ?? 'new'} initialKind="product" initialEntry={initialEntry} createEntry={!initialEntry} editorOnly />
    : <ProductsList />;
}
