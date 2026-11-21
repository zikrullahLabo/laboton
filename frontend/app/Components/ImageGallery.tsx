import type { SiteImage } from '../lib/site';

export function ImageGallery({ images }: { images: SiteImage[] }) {
  if (!images.length) return null;
  return <div className="managed-gallery">{images.map(({ url, alt }, index) =>
    // eslint-disable-next-line @next/next/no-img-element
    <img key={`${index}-${url}`} src={url} alt={alt} loading="lazy" decoding="async" />
  )}</div>;
}

