'use client';
import { ImageGallery } from './ImageGallery';
import LoadingIndicator from './LoadingIndicator';
import Link from 'next/link';
import {createContext,useContext,useEffect,useState,ReactNode} from 'react';
import {useSearchParams} from 'next/navigation';
import {useAuth} from './AuthProvider';
import {LoginForm,AccountProfile} from './SessionUI';
import {money,productMoney,type Product} from './catalog';
import {useCatalog,CatalogStatus} from './CatalogProvider';
import Equipment from './Equipment';
import ProductMedia from './ProductMedia';
import StoreIcon from './StoreIcon';
import ProductCard from './ProductCard';
import { useSiteAppearance } from './siteAppearance';
type CartItem={id:string;qty:number};
type User={name:string;email:string};
type Order={id:string;date:string;total:number;items:CartItem[];email:string};
type Store={cart:CartItem[];user:User|null;orders:Order[];ready:boolean;add:(id:string)=>void;quantity:(id:string,n:number)=>void;placeOrder:(email:string)=>string};
const Context=createContext<Store|null>(null);
export function useStore(){const c=useContext(Context);if(!c)throw Error('Store provider is missing');return c;}
export function StoreProvider({children}:{children:ReactNode}){const {products}=useCatalog();const {user,loading:authLoading}=useAuth();
 const [cart,setCart]=useState<CartItem[]>([]),[orders,setOrders]=useState<Order[]>([]),[ready,setReady]=useState(false),[toast,setToast]=useState('');
 useEffect(()=>{const timer=setTimeout(()=>{try{const data=JSON.parse(localStorage.getItem('labo-store')||'{}');if(Array.isArray(data.cart))setCart(data.cart.filter((i:CartItem)=>typeof i.id==='string'&&Number.isInteger(i.qty)&&i.qty>0));if(Array.isArray(data.orders))setOrders(data.orders);}catch{}setReady(true);},0);return()=>clearTimeout(timer);},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem('labo-store',JSON.stringify({cart,orders}));}catch{}},[cart,orders,ready]);
 useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(''),2500);return()=>clearTimeout(t);}},[toast]);
 const quantity=(id:string,n:number)=>setCart(c=>n<=0?c.filter(i=>i.id!==id):c.map(i=>i.id===id?{...i,qty:Math.min(n,99)}:i));
 const add=(id:string)=>{if(products.find(p=>p.id===id)?.purchasable===false)return;setCart(c=>c.some(i=>i.id===id)?c.map(i=>i.id===id?{...i,qty:Math.min(99,i.qty+1)}:i):[...c,{id,qty:1}]);setToast('Added to your cart');};
 const placeOrder=(email:string)=>{const id='LAB-'+Date.now().toString().slice(-8);setOrders(o=>[{id,date:new Date().toISOString(),total:total(cart,products),items:[...cart],email},...o]);setCart([]);return id;};
 return <Context.Provider value={{cart,user,orders,ready:ready&&!authLoading,add,quantity,placeOrder}}>{children}{toast&&<div className="toast" role="status">✓ {toast} <Link href="/cart">View cart →</Link></div>}</Context.Provider>;
}
const total=(cart:CartItem[],products:Product[])=>cart.reduce((sum,i)=>sum+(products.find(p=>p.id===i.id)?.price||0)*i.qty,0);
export function PageBreadcrumb({ label, title = label }: { label: string; title?: string }) {
  return <div className="container page-breadcrumbs">
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true"> / </span><span aria-current="page">{label}</span>
    </nav>
    <h1 className="sr-only">{title}</h1>
  </div>;
}
export function Catalog(){const params=useSearchParams();return <CatalogContent key={params.toString()} initialSearch={params.get('q')||''} initialCategory={params.get('category')||'All'}/>;}
function CatalogContent({initialSearch,initialCategory}:{initialSearch:string;initialCategory:string}){const {products,categories,loading:catalogLoading,error:catalogError}=useCatalog();const [search,setSearch]=useState(initialSearch);const [category,setCategory]=useState(initialCategory);const [sort,setSort]=useState('featured');if(catalogLoading||catalogError)return <CatalogStatus/>;const filtered=products.filter(p=>(category==='All'||p.category===category)&&`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>(sort==='low'||sort==='high')&&a.priceAvailable!==b.priceAvailable?(a.priceAvailable===false?1:-1):sort==='low'?a.price-b.price:sort==='high'?b.price-a.price:sort==='name'?a.name.localeCompare(b.name):0);return <><PageBreadcrumb label="Products" /><section className="container section catalog-layout"><aside className="filters"><h3>Categories</h3>{['All',...categories].map(c=><button className={category===c?'selected':''} onClick={()=>setCategory(c)} key={c}>{c}<span>{c==='All'?products.length:products.filter(p=>p.category===c).length}</span></button>)}<div className="filter-help"><h3>Finding your fit?</h3><p>Let’s find the right tools together.</p><Link href="/contact">Ask our team ↗</Link></div></aside><div><div className="catalog-toolbar"><input aria-label="Filter products" placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/><label>Sort by <select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name</option></select></label></div><p className="result-count">{filtered.length} products {category!=='All'&&`in ${category}`}</p><div className="product-grid catalog-products">{filtered.map(p=><ProductCard key={p.id} product={p}/>)}</div>{!filtered.length&&<div className="empty"><h2>No equipment found</h2><p>Try another search or explore all categories.</p><button className="button" onClick={()=>{setSearch('');setCategory('All');}}>Clear filters</button></div>}</div></section></>}
export function ProductDetail({ id }: { id: string }) {
  const { products, loading: catalogLoading, error: catalogError } = useCatalog();
  const { add } = useStore();
  const { relatedCount, relatedHeading } = useSiteAppearance();
  if (catalogLoading || catalogError) return <CatalogStatus />;
  const product = products.find(item => item.id === id);
  if (!product) return <Empty title="Product not found" />;
  const related = products.filter(item => item.id !== id).slice(0, relatedCount);
  return <>
    <PageBreadcrumb label={product.category} title={product.name} />
    <section className="container section detail-grid">
      <div className="detail-art"><ProductMedia kind={product.kind} name={product.name} imageUrl={product.imageUrl} catalog /></div>
      <div>
        <span className="eyebrow">{product.category}</span>
        <h2>{product.name}</h2>
        {product.sku && <p className="muted">SKU: {product.sku}</p>}
        <p>{product.description}</p>
        <div className="stock">Request a quote to confirm availability</div>
        <h2>{productMoney(product)}</h2>
        {product.priceUnit && <p>{product.priceUnit}</p>}
        <p className="muted">Confirm taxes, shipping and final pricing in your quote.</p>
        <div className="sf-detail-actions">
          {product.purchasable !== false && <button className="button" onClick={() => add(product.id)}>Add to cart <StoreIcon name="plus" /></button>}
          <Link className="button button-outline" href={'/quote?product=' + product.id}>Request a quote <StoreIcon name="external" /></Link>
        </div>
        <h3>Made for your work</h3>
        <ul className="spec-list">{product.specs.map(spec => <li key={spec}>? {spec}</li>)}</ul>
        <p className="muted">Images and specifications are illustrative. Confirm the exact model and suitability before purchasing.</p>
      </div>
    </section>
    {!!product.gallery?.length && <section className="container section"><h2>Product gallery</h2><ImageGallery images={product.gallery} /></section>}
    {related.length > 0 && <section className="container section">
      <h2>{relatedHeading || 'Complete your bench'}</h2>
      <div className="product-grid sf-related-products">{related.map(item => <ProductCard key={item.id} product={item} compact />)}</div>
    </section>}
  </>;
}
function Empty({title,description='Explore our collection and find your next laboratory essential.'}:{title:string;description?:string}){return <div className="container empty"><span className="empty-icon">⌬</span><h2>{title}</h2><p>{description}</p><Link href="/products" className="button">Explore products ↗</Link></div>}
function Summary({checkout=false}:{checkout?:boolean}){const {products,loading:catalogLoading,error:catalogError}=useCatalog();const {cart}=useStore();if(catalogLoading||catalogError)return <CatalogStatus/>;const subtotal=total(cart,products),shipping=subtotal>=5000||!subtotal?0:199;return <aside className="summary"><h3>Order summary</h3><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Shipping</span><span>{shipping?money(shipping):'Free'}</span></div><p className="muted">Demo prices include taxes. Free shipping over {money(5000)}.</p><div className="summary-total"><strong>Total</strong><strong>{money(subtotal+shipping)}</strong></div>{!checkout&&<Link href="/checkout" className="button">Continue to checkout →</Link>}<small>Frontend demo · No payment will be collected</small></aside>}
export function Cart(){const {products,loading:catalogLoading,error:catalogError}=useCatalog();const {cart,quantity,ready}=useStore();if(catalogLoading||catalogError)return <CatalogStatus/>;return <><PageBreadcrumb label="Shopping cart" />{!ready?<LoadingIndicator label="Loading your cart…" />:!cart.length?<Empty title="Your bench is waiting." description="Your cart is empty. Let’s find something for your next discovery."/>:<section className="container section cart-layout"><div>{cart.map(i=>{const p=products.find(p=>p.id===i.id);if(!p)return <article className="cart-item" key={i.id}><p>Equipment unavailable</p><button onClick={()=>quantity(i.id,0)}>Remove</button></article>;return <article className="cart-item" key={i.id}><Link href={`/products/${i.id}`}><Equipment kind={p.kind}/></Link><div><span className="eyebrow">{p.category}</span><Link href={`/products/${i.id}`}><h3>{p.name}</h3></Link><strong>{money(p.price)}</strong><div className="quantity"><button onClick={()=>quantity(i.id,i.qty-1)} aria-label={`Decrease ${p.name} quantity`}>−</button><span>{i.qty}</span><button onClick={()=>quantity(i.id,i.qty+1)} disabled={i.qty>=99} aria-label={`Increase ${p.name} quantity`}>+</button><button className="remove" onClick={()=>quantity(i.id,0)}>Remove</button></div></div><strong>{money(p.price*i.qty)}</strong></article>})}<Link href="/products" className="text-link">← Continue exploring</Link></div><Summary/></section>}</>}
export function Auth({register=false}:{register?:boolean}){return <LoginForm register={register}/>;}
export function Account(){return <AccountProfile/>;}
export function Checkout(){const {products,loading:catalogLoading,error:catalogError}=useCatalog();const {cart,user,placeOrder,ready}=useStore();const [done,setDone]=useState('');if(done)return <div className="container empty"><span className="empty-icon">✓</span><h1>Your demo order is in.</h1><p>Reference: {done}. No payment was collected and no shipment will be created.</p><Link className="button" href="/orders">View orders →</Link></div>;if(!ready)return <LoadingIndicator label="Loading checkout…" />;if(catalogLoading||catalogError)return <CatalogStatus/>;if(cart.some(i=>!products.some(p=>p.id===i.id&&p.purchasable!==false)))return <Empty title="Please request a quote" description="Contact us to confirm pricing and availability for this equipment."/>;if(!cart.length)return <Empty title="Your cart is empty"/>;return <><PageBreadcrumb label="Checkout" /><section className="container section cart-layout"><div className="panel"><div className="notice">Demo checkout. No payment, email or shipment is processed. Use sample address details.</div><h2>Delivery details</h2><form onSubmit={e=>{e.preventDefault();setDone(placeOrder(String(new FormData(e.currentTarget).get('email'))));}}><div className="form-grid"><label>Full name<input required name="name" autoComplete="name" defaultValue={user?.name}/></label><label>Email address<input required name="email" type="email" autoComplete="email" defaultValue={user?.email}/></label></div><label>Laboratory / organization<input name="organization"/></label><label>Street address<input required name="address" autoComplete="street-address"/></label><div className="form-grid"><label>City<input required name="city" autoComplete="address-level2"/></label><label>Postal code<input required name="postal" pattern="[0-9]{6}" title="Enter a 6 digit Indian postal code" autoComplete="postal-code"/></label></div><label>State<input required name="state" autoComplete="address-level1"/></label><label>Country<select name="country"><option>India</option></select></label><label className="checkbox"><input type="checkbox" required/>I understand this places a demo order only.</label><button className="button">Place demo order →</button></form></div><Summary checkout/></section></>}
export function Orders(){const {products}=useCatalog();const {orders,user,ready}=useStore();const shown=orders.filter(o=>!user||o.email===user.email);return <><PageBreadcrumb label="Orders" />{!ready?<LoadingIndicator label="Loading orders…" />:!shown.length?<Empty title="No orders just yet."/>:<section className="container section">{shown.map(o=><article className="panel order-card" key={o.id}><div className="section-heading"><div><span className="eyebrow">DEMO ORDER · {new Date(o.date).toLocaleDateString('en-IN')}</span><h3>{o.id}</h3></div><span className="badge static-badge">DEMO CONFIRMED</span></div>{o.items.map(i=><p key={i.id}>{products.find(p=>p.id===i.id)?.name} <strong>× {i.qty}</strong></p>)}<hr/><div className="section-heading"><span>No payment or delivery processed</span><strong>{money(o.total+(o.total>=5000?0:199))}</strong></div></article>)}</section>}</>}
export function About(){return <><PageBreadcrumb label="About LABO" /><section className="container section detail-grid"><div className="about-art"><Equipment kind="flask"/><Equipment kind="microscope"/></div><div><span className="eyebrow">OUR PURPOSE</span><h2>A better-equipped world<br/>of discovery.</h2><p>LABO is a laboratory equipment storefront built around a simple idea: finding the right tools should leave you with more time for the work that matters.</p><p>From teaching laboratories to research benches, our collection brings together precision instruments, glassware, liquid handling tools and everyday essentials in one easy-to-explore place.</p><Link href="/products" className="button">Explore the collection ↗</Link></div></section><section className="container section value-grid">{[['01','Clarity first','Clear product information, useful specifications and straightforward choices.'],['02','Made for real work','Practical equipment for everyday teaching, testing and research workflows.'],['03','Curiosity, always','A belief that the next great question deserves the right starting point.']].map(([n,t,d])=><div className="panel" key={n}><span className="eyebrow">{n} / THE LABO APPROACH</span><h2>{t}</h2><p>{d}</p></div>)}</section><div className="container help-banner"><div><h2>Let’s equip your next idea.</h2><p>Start with a conversation.</p></div><Link href="/contact" className="button">Get in touch ↗</Link></div></>}
export function Contact(){const [sent,setSent]=useState(false);return <><PageBreadcrumb label="Contact" /><section className="container section detail-grid"><div><span className="eyebrow">HERE FOR YOUR LAB</span><h2>A question, an idea,<br/>a whole new setup.</h2><p>Tell us about your requirements, the equipment you’re exploring, or the project on your bench.</p><div className="panel"><h3>How can we help?</h3><p>Product selection & specifications</p><p>Laboratory setup & bulk requirements</p><p>Order & account assistance</p><small>Monday–Friday · 9 am–6 pm IST</small></div></div><div id="contact-form" className="panel"><h2>Leave us a message</h2><div className="notice">Demo form. Your message is previewed locally and is not sent.</div>{sent?<div role="status"><h3>Your demo message is complete.</h3><p>This frontend is ready for a future contact service integration. No message has been sent.</p><button className="button" onClick={()=>setSent(false)}>Write another message</button></div>:<form onSubmit={e=>{e.preventDefault();setSent(true);}}><label>Your name<input required name="name" autoComplete="name"/></label><label>Email address<input required type="email" name="email" autoComplete="email"/></label><label>Topic<select name="topic"><option>Product advice</option><option>Bulk requirements</option><option>Order assistance</option><option>Something else</option></select></label><label>Your message<textarea required name="message" rows={5}/></label><button className="button">Complete demo message ↗</button></form>}</div></section></>}
