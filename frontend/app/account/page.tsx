import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { Account } from '../Components/Store';
export async function generateMetadata() { return pageMetadata('/account'); }
export default function Page() { return <ManagedContent path="/account"><Account /></ManagedContent>; }
