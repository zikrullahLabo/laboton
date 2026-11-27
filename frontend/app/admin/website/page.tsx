import SiteManager from '../ui/SiteManager';

export default async function Page({ searchParams }: { searchParams: Promise<{ entry?: string | string[]; create?: string; section?: string; addSection?: string }> }) {
  const { entry, create, section, addSection } = await searchParams;
  const initialEntry = typeof entry === 'string' ? entry : undefined;
  const initialSection = typeof section === 'string' && /^(?:\d{1,2}|[a-f0-9-]{36})$/i.test(section) ? section : undefined;
  return <SiteManager key={JSON.stringify([initialEntry, create, section, addSection])} initialKind="page" initialEntry={initialEntry} createPage={create === '1'} initialSection={initialSection} addSection={addSection === '1'} />;
}
