import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import LoadingIndicator from '../Components/LoadingIndicator';
import { Suspense } from 'react';
import QuoteRequest from '../Components/QuoteRequest';
export async function generateMetadata() { return pageMetadata('/quote', { title: 'Request a quote' }); }
export default async function Page({searchParams}:{searchParams:Promise<{product?:string}>}){const {product}=await searchParams;return <ManagedContent path="/quote"><Suspense fallback={<LoadingIndicator label="Preparing your enquiry…" />}><QuoteRequest productId={product}/></Suspense></ManagedContent>;}
