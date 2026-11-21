import ManagedSectionBlock from './ManagedSectionBlock';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { getSitePage, type SitePage } from '../lib/site';

export function ManagedSections({ page }: { page: SitePage }) {
  return <>
    {page.replace && <div className="container section managed-heading"><h1>{page.title}</h1></div>}
    {page.sections.filter(section => !section.slot).map((section, index) => <ManagedSectionBlock section={section} key={index} />)}
  </>;
}

export async function ManagedContent({ path, children }: { path: string; children: ReactNode }) {
  const page = await getSitePage(path);
  return <>{!page?.replace && children}{page && <ManagedSections page={page} />}</>;
}

export async function pageMetadata(path: string, fallback: Metadata = {}): Promise<Metadata> {
  const page = await getSitePage(path);
  if (!page) return fallback;
  const title = page.seoTitle || page.title;
  const description = page.seoDescription || page.sections.find(section => section.text)?.text.slice(0, 155);
  return { ...fallback, title, description, openGraph: { title, description } };
}
