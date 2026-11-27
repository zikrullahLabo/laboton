import { AdminOrders } from '../ui/WorkspacePages';

export default async function Page({ searchParams }: { searchParams: Promise<{ search?: string | string[] }> }) {
  const { search } = await searchParams;
  const query = typeof search === 'string' ? search : '';
  return <AdminOrders key={query} initialQuery={query} />;
}
