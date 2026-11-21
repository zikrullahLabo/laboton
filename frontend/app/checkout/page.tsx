import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { Checkout } from '../Components/Store';
export async function generateMetadata() { return pageMetadata('/checkout'); }
export default function Page() { return <ManagedContent path="/checkout"><Checkout /></ManagedContent>; }
