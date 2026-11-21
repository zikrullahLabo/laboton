import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import Wishlist from '../Components/Wishlist';
export async function generateMetadata() { return pageMetadata('/wishlist'); }
export default function Page() { return <ManagedContent path="/wishlist"><Wishlist /></ManagedContent>; }
