import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { Orders } from '../Components/Store';
export async function generateMetadata() { return pageMetadata('/orders'); }
export default function Page() { return <ManagedContent path="/orders"><Orders /></ManagedContent>; }
