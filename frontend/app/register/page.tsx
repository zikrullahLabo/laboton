import { Auth } from '../Components/Store';
import { ManagedContent, pageMetadata } from '../Components/ManagedContent';

export async function generateMetadata() { return pageMetadata('/register'); }
export default function Page() { return <ManagedContent path="/register"><Auth register /></ManagedContent>; }
