'use client';

import Link from 'next/link';
import {useWishlist} from './WishlistProvider';
import ProductMedia from './ProductMedia';
import StoreIcon from './StoreIcon';
import { productMoney, Product } from './catalog';
import { useStore } from './Store';
import { useSiteAppearance } from './siteAppearance';

export default function ProductCard({ product: p, compact = false }: { product: Product; compact?: boolean }) {
  const { add } = useStore();
  const { detailsLabel, quoteLabel } = useSiteAppearance();
  const {ids,toggle}=useWishlist();
  const saved=ids.includes(p.id);
  const badge = p.badge === 'BESTSELLER'
    ? 'Best seller'
    : p.badge === 'NEW'
      ? 'New arrival'
      : p.badge === 'POPULAR'
        ? 'Popular'
        : p.badge
          ? 'Lab favorite'
          : null;

  return (
    <article className={`product-card sf-product-card ${compact ? 'sf-product-card-compact' : 'sf-product-card-horizontal'}`}>
      {!compact && <Link href={`/products/${p.id}`} className="sf-product-card-link-overlay" aria-label={`View ${p.name} details`} />}
      <div className="product-art sf-product-card-image">
        <ProductMedia kind={p.kind} name={p.name} imageUrl={p.imageUrl} catalog />
        {!compact && badge && (
          <span className={`sf-product-card-sticker ${p.badge === 'BESTSELLER' ? 'sf-product-card-sticker-best' : ''}`}>
            {badge}
          </span>
        )}
      </div>
      <div className="product-info sf-product-card-content">
        {!compact && (
          <div className="sf-product-card-topline">
            <span className="eyebrow">{p.category}</span>
            <button type="button" className={`sf-product-save${saved?' is-saved':''}`} aria-pressed={saved} aria-label={`${saved?'Remove':'Save'} ${p.name} ${saved?'from':'to'} wishlist`} onClick={()=>toggle(p.id)}><StoreIcon name="heart"/></button>
          </div>
        )}
        <div className="sf-product-card-heading">
          <Link href={`/products/${p.id}`}><h3>{p.name}</h3></Link>
        </div>
        {!compact && (
          <>
            <p className="sf-product-card-description">{p.description}</p>
            <div className="sf-product-card-price">
              <strong>{productMoney(p)}</strong>
              <span>{p.priceUnit || 'Confirm availability'}</span>
            </div>
          </>
        )}
        <div className="sf-product-card-actions">
          {p.purchasable===false?<Link className="button" href={`/products/${p.id}`}>{detailsLabel || 'View details'}<StoreIcon name="arrow"/></Link>:<button className="button" onClick={() => add(p.id)} aria-label={`Add ${p.name} to cart`}>
            <StoreIcon name="plus" />Add to cart
          </button>}
          <Link className="button button-outline" href={`/quote?product=${p.id}`} aria-label={`${quoteLabel || 'Get quote'} for ${p.name}`}>
            {quoteLabel || 'Get quote'}<StoreIcon name="external" />
          </Link>
        </div>
      </div>
    </article>
  );
}
