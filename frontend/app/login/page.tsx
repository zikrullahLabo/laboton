import { Auth } from '../Components/Store';
import { ManagedContent, pageMetadata } from '../Components/ManagedContent';

export async function generateMetadata() { return pageMetadata('/login'); }
export default function Page() { return <ManagedContent path="/login"><Auth /></ManagedContent>; }
