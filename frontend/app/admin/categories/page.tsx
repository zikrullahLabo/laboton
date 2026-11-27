import SiteManager from '../ui/SiteManager';
import ContentDirectory from '../ui/ContentDirectory';

export default async function Page({ searchParams }: { searchParams: Promise<{ entry?: string | string[]; create?: string }> }) {
  const { entry, create } = await searchParams;
  const initialEntry = typeof entry === 'string' ? entry : undefined;
  if (!initialEntry && create !== '1') return <ContentDirectory mode="categories" />;
  return <SiteManager key={initialEntry ?? 'create'} initialKind="category" initialEntry={initialEntry} createEntry={create === '1'} />;
}
