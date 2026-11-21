import { ImageGallery } from '../Components/ImageGallery';
import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import { getGallery } from '../lib/site';

export async function generateMetadata() { return pageMetadata('/gallery', { title: 'Gallery' }); }

export default async function Gallery() {
  const images = await getGallery();
  return <ManagedContent path="/gallery">
    <section className="container section"><h1>Gallery</h1><ImageGallery images={images} />
      {!images.length && <p>There are no published images yet.</p>}
    </section>
  </ManagedContent>;
}
