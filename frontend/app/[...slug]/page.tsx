import { notFound } from 'next/navigation';
import { ManagedSections, pageMetadata } from '../Components/ManagedContent';
import { getSitePage } from '../lib/site';

type Props = { params: Promise<{ slug: string[] }> };
const pathFor = (slug: string[]) => '/' + slug.join('/');

export async function generateMetadata({ params }: Props) {
  return pageMetadata(pathFor((await params).slug));
}

export default async function Page({ params }: Props) {
  const page = await getSitePage(pathFor((await params).slug));
  if (!page) notFound();
  return <ManagedSections page={{ ...page, replace: true }} />;
}
