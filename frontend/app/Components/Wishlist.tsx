'use client';
import Link from 'next/link';
import {useWishlist} from './WishlistProvider';
import {useCatalog,CatalogStatus} from './CatalogProvider';
import ProductCard from './ProductCard';
export default function Wishlist(){const {ids}=useWishlist();const {products,loading,error}=useCatalog();if(loading||error)return <CatalogStatus/>;const saved=products.filter(product=>ids.includes(product.id));return <section className="container section"><h1>Your wishlist</h1>{saved.length?<div className="product-grid">{saved.map(product=><ProductCard key={product.id} product={product}/>)}</div>:<div className="empty"><p>Save equipment with the heart icon to keep it here.</p><Link className="button" href="/products">Explore equipment</Link></div>}</section>;}
