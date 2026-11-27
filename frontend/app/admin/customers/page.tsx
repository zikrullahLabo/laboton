import AccountDirectory from '../ui/AccountDirectory';

export default async function Page({ searchParams }: { searchParams: Promise<{ search?: string | string[] }> }) {
  const { search } = await searchParams;
  return <AccountDirectory search={typeof search === 'string' ? search : ''} />;
}
