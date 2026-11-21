import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { Contact } from '../Components/Store';
export async function generateMetadata() { return pageMetadata('/contact'); }
export default function Page() { return <ManagedContent path="/contact"><Contact /></ManagedContent>; }
