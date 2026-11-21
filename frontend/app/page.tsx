import { ManagedSections, pageMetadata } from './Components/ManagedContent';
import { getSitePage } from './lib/site';
import PremiumHome from './Components/PremiumHome';
export async function generateMetadata() { return pageMetadata('/'); }
export default async function Page() {
  const page = await getSitePage('/');
  return <>{!page?.replace && <PremiumHome sections={page?.sections} />}{page && <ManagedSections page={page} />}</>;
}
