import { ImageGallery } from './ImageGallery';
import type { SiteSection } from '../lib/site';

export default function ManagedSectionBlock({ section }: { section: SiteSection }) {
  if (section.hidden) return null;
  return <section className="container section managed-section">
    {section.title && <h2>{section.title}</h2>}
    {section.text && <p>{section.text}</p>}
    {section.image && <ImageGallery images={[{ url: section.image, alt: section.imageAlt }]} />}
    <ImageGallery images={section.gallery} />
    {section.linkLabel && section.href && <a className="button" href={section.href}>{section.linkLabel}</a>}
  </section>;
}
