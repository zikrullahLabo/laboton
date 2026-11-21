import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import CatalogCategories from '../Components/CatalogCategories';
export async function generateMetadata() { return pageMetadata('/categories'); }
export default function Page() { return <ManagedContent path="/categories"><CatalogCategories /></ManagedContent>; }
