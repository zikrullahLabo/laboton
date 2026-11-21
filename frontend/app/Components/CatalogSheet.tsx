'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CatalogStatus, useCatalog } from './CatalogProvider';
import ProductMedia from './ProductMedia';
import StoreIcon from './StoreIcon';
import { categoryImageOverrides, type Product } from './catalog';

const bundledModels = new Set(['am-ad32', 'am-baa10', 'am-baa11', 'am-baa12']);

function SheetPhoto({ product, categoryImage }: { product: Product; categoryImage?: string }) {
  const [failed, setFailed] = useState(false);
  const model = product.sku?.toLowerCase();
  const productImage = model && bundledModels.has(model) ? `/images/catalog/${model}.webp` : product.imageUrl;
  const categoryPreview = Boolean(categoryImage && (failed || !productImage));
  return (
    <figure className="sf-sheet-photo">
      <ProductMedia
        kind={product.kind}
        name={categoryPreview ? product.category : product.name}
        imageUrl={categoryPreview ? categoryImage : productImage}
        onImageError={() => setFailed(true)}
        catalog
      />
      {categoryPreview && <figcaption>Category image · {product.category}</figcaption>}
    </figure>
  );
}

export default function CatalogSheet({ id }: { id: string }) {
  const { products, categoryImages, loading, error } = useCatalog();
  if (loading || error) return <CatalogStatus />;

  const product = products.find(item => item.id === id);
  if (!product) {
    return <section className="container section">
      <h1>Catalog sheet unavailable</h1>
      <Link href="/categories" className="text-link">Back to catalog</Link>
    </section>;
  }

  const categoryImage = categoryImageOverrides.get(product.category)
    ?? (Object.hasOwn(categoryImages, product.category) ? categoryImages[product.category] : undefined);
  return (
    <div className="container section sf-sheet">
      <div className="sf-sheet-toolbar">
        <Link href="/categories" className="text-link">← Back to catalog</Link>
        <button type="button" className="button button-outline" onClick={() => window.print()}>
          <StoreIcon name="document" /> Print / Save as PDF
        </button>
      </div>
      <article className="sf-sheet-document">
        <header className="sf-sheet-cover">
          <div className="sf-sheet-heading">
            <span className="sf-sheet-brand">Laboton</span>
            <p>{product.category}</p>
            <h1>{product.name}</h1>
            {product.sku && <span className="sf-sheet-model">Model {product.sku}</span>}
          </div>
          <SheetPhoto key={product.id} product={product} categoryImage={categoryImage} />
        </header>
        <div className="sf-sheet-content">
          {product.description && <section><h2>Overview</h2><p>{product.description}</p></section>}
          {product.specs.length > 0 && (
            <section>
              <h2>Technical specifications</h2>
              <dl className="sf-sheet-specs">
                {product.specs.map((spec, index) => {
                  const separator = spec.indexOf(':');
                  return <div key={index}>
                    <dt>{separator < 0 ? 'Specification' : spec.slice(0, separator)}</dt>
                    <dd>{separator < 0 ? spec : spec.slice(separator + 1).trim()}</dd>
                  </div>;
                })}
              </dl>
            </section>
          )}
          {product.features && <section><h2>Features</h2><p>{product.features}</p></section>}
          {product.applications && <section><h2>Applications</h2><p>{product.applications}</p></section>}
        </div>
        <footer className="sf-sheet-footer">
          <Link href={`/products/${encodeURIComponent(product.id)}`} className="text-link">View product details <StoreIcon name="arrow" /></Link>
          <Link href={`/quote?product=${encodeURIComponent(product.id)}`} className="button">Request a quote <StoreIcon name="external" /></Link>
        </footer>
      </article>
    </div>
  );
}
