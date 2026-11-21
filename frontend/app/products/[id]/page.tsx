import { ManagedContent, pageMetadata } from '../../Components/ManagedContent';
import { getCatalogMetadata } from '../../lib/site';
import { ProductDetail } from '../../Components/Store';
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <ManagedContent path={'/products/' + id}><ProductDetail id={id} /></ManagedContent>;}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata('/products/' + id, await getCatalogMetadata(id, 'products'));
}
