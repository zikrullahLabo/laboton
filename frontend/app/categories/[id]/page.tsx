import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ImageGallery } from '../../Components/ImageGallery';
import { ManagedContent, pageMetadata } from '../../Components/ManagedContent';
import { getCatalogEntry, getCatalogMetadata } from '../../lib/site';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return pageMetadata('/categories/' + id, await getCatalogMetadata(id, 'categoryRecords'));
}

export default async function CategoryPage({ params }: Props) {
  const { id } = await params;
  const category = await getCatalogEntry(id, 'categoryRecords');
  if (!category) notFound();
  return <ManagedContent path={'/categories/' + id}>
    <section className="container section managed-section">
      <h1>{category.name}</h1>
      {category.description && <p>{category.description}</p>}
      {category.imageUrl && <ImageGallery images={[{ url: category.imageUrl, alt: category.name }]} />}
      <Link className="button" href={'/products?category=' + encodeURIComponent(category.name)}>Browse products</Link>
    </section>
  </ManagedContent>;
}
