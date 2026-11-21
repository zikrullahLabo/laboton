import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { About } from '../Components/Store';
export async function generateMetadata() { return pageMetadata('/about'); }
export default function Page() { return <ManagedContent path="/about"><About /></ManagedContent>; }
