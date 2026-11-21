import { ManagedContent, pageMetadata } from '../../Components/ManagedContent';
import { getCatalogMetadata } from '../../lib/site';
import CatalogSheet from '../../Components/CatalogSheet';


export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ManagedContent path={'/catalog/' + id}><CatalogSheet id={id} /></ManagedContent>;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata('/catalog/' + id, await getCatalogMetadata(id, 'products'));
}
