import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { Cart } from '../Components/Store';
export async function generateMetadata() { return pageMetadata('/cart'); }
export default function Page() { return <ManagedContent path="/cart"><Cart /></ManagedContent>; }
