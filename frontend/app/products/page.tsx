import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import LoadingIndicator from '../Components/LoadingIndicator';
import { Suspense } from 'react';
import { Catalog } from '../Components/Store';
function Page(){return <Suspense fallback={<LoadingIndicator label="Loading products…" />}><Catalog/></Suspense>}

export async function generateMetadata() { return pageMetadata('/products'); }
export default function ManagedPage() { return <ManagedContent path="/products"><Page /></ManagedContent>; }
