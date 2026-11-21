'use client';
import type { ReactNode } from 'react';
import type { SiteSection } from '../lib/site';
import ManagedSectionBlock from './ManagedSectionBlock';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCatalog,CatalogStatus } from './CatalogProvider';
import ProductCard from './ProductCard';
import ProductMedia from './ProductMedia';
import StoreIcon from './StoreIcon';
import TestimonialCarousel from './TestimonialCarousel';
import { categoryImageOverrides } from './catalog';

const applicationCards = [
  { icon: 'flask', title: 'Research laboratories', description: 'For the questions worth exploring.', category: 'Automated Gram Stainer' },
  { icon: 'building', title: 'Education & institutions', description: 'For the next generation of discovery.', category: 'Medical Freezer' },
  { icon: 'shield', title: 'Quality & testing', description: 'For the details that make a difference.', category: 'Clinical Chemistry Analyzer' },
  { icon: 'globe', title: 'Independent professionals', description: 'For work with a vision of its own.', category: 'Electronic Stethoscope' },
];
function SectionHeading({ label, title, description }: { label: string; title: string; description?: string; href?: string; action?: string }) {
  return <div className="section-heading sf-section-heading"><div>{label && <span className="eyebrow">{label}</span>}<h2>{title}</h2>{description && <p className="sf-home-description">{description}</p>}</div></div>;
}

function HomeSlot({ section, children }: { section?: SiteSection; children: ReactNode }) {
  return section ? <ManagedSectionBlock section={section} /> : children;
}

export default function PremiumHome({ sections }: { sections?: SiteSection[] }) {
  const slots = new Map(sections?.map(section => [section.slot, section]));
  const {products,categories,categoryImages}=useCatalog();
  const ref = useRef<HTMLDivElement>(null);
  const applicationsRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);
  const [categoryScroll, setCategoryScroll] = useState({ previous: false, next: false });
  const categoryCards = categories.filter(category => products.some(product => product.category === category));
  const availableApplications = applicationCards.filter(({ category }) => categoryCards.includes(category));
  const updateCategoryScroll = useCallback(() => {
    const track = categoriesRef.current;
    if (!track) return;
    setCategoryScroll({
      previous: track.scrollLeft > 1,
      next: track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
    });
  }, []);
  useEffect(() => {
    const track = categoriesRef.current;
    if (!track) return;
    const observer = new ResizeObserver(updateCategoryScroll);
    observer.observe(track);
    return () => observer.disconnect();
  }, [categoryCards.length, updateCategoryScroll]);
  function scrollCategories(direction: number) {
    const track = categoriesRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth });
  }
  const [selection, setSelection] = useState('All equipment');
  const [subscribed, setSubscribed] = useState(false), [signupError, setSignupError] = useState('');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const root = ref.current; if (!root) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); observer.unobserve(entry.target); } }), { threshold: .08 });
    root.querySelectorAll('[data-reveal]').forEach(el => { el.classList.add('sf-will-reveal'); observer.observe(el); });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const track = applicationsRef.current;
    if (!track) return;
    let frame = 0;
    let previousTime = 0;
    const speed = 42;
    const animate = (time: number) => {
      if (previousTime) {
        const elapsed = Math.min((time - previousTime) / 1000, 0.05);
        const firstCard = track.firstElementChild as HTMLElement | null;
        const duplicateStart = track.children[track.children.length / 2];
        if (firstCard && duplicateStart) {
          const loopPoint = duplicateStart.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
          track.scrollLeft += speed * elapsed;
          if (track.scrollLeft >= loopPoint) track.scrollLeft -= loopPoint;
        }
      }
      previousTime = time;
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, []);
  const showcase=products.filter(p=>p.imageUrl).filter((p,index,all)=>all.findIndex(other=>other.category===p.category)===index).slice(0,3);
  const hero=showcase[0];
  const featured = selection === 'All equipment' ? products.slice(0, 4) : products.filter(p => p.category === selection).slice(0,4);
  return <div className="sf-home" ref={ref}><CatalogStatus/>
    <HomeSlot section={slots.get("hero")}>
    <section className="container sf-hero-grid" aria-label="Equipment for every ambition">
      <div className="sf-hero-main sf-live-hero"><div className="sf-hero-copy"><span className="sf-hero-eyebrow"><i/>{hero?.category||'EQUIPMENT FOR YOUR LABORATORY'}</span><h1>{hero?.name||'Equipment for your next discovery'}</h1><p className="sf-home-description">{hero?.description||'Explore our laboratory equipment collection and find the right tools for your work.'}</p><div className="sf-hero-actions"><Link className="button" href={hero?`/products/${hero.id}`:'/products'}>Explore product<StoreIcon name="arrow"/></Link><Link className="button sf-button-ghost" href={hero?`/quote?product=${hero.id}`:'/quote'}>Request a quote<StoreIcon name="external"/></Link></div></div><div className="sf-hero-image">{hero?<ProductMedia kind={hero.kind} name={hero.name} imageUrl={hero.imageUrl} catalog/>:<div className="sf-product-image-placeholder">Equipment collection</div>}<div className="sf-hero-image-caption"><span>{hero?.sku||'EXPLORE THE COLLECTION'}</span><Link href={hero?`/products/${hero.id}`:'/products'}>View product details<StoreIcon name="external"/></Link></div></div></div>
      <div className="sf-hero-aside">{showcase.slice(1).map((product,index)=><article className={`sf-feature-card sf-live-feature ${index===0?'sf-feature-blue':'sf-feature-silver'}`} key={product.id}><div><span className="eyebrow">{product.category}</span><h2><Link href={`/products/${product.id}`}>{product.name}</Link></h2><p className="sf-home-description">{product.description}</p><Link className="sf-feature-link" href={`/products/${product.id}`}>View details<StoreIcon name="arrow"/></Link></div><Link className="sf-feature-art" href={`/products/${product.id}`} aria-label={`View ${product.name}`}><ProductMedia kind={product.kind} name={product.name} imageUrl={product.imageUrl} catalog/></Link><span className="sf-feature-number">0{index+1} /</span></article>)}</div>
    </section>
    </HomeSlot>

    <HomeSlot section={slots.get("assurances")}>
    <div className="container sf-assurance-strip">{[['shield', 'Considered quality', 'Purposeful tools for real work'], ['truck', 'Delivered with care', 'Free shipping above ₹5,000'], ['support', 'A more personal approach', 'Help finding your right fit'], ['document', 'Business-ready purchasing', 'Individual & bulk enquiries']].map(([icon, title, desc]) => <div key={title}><StoreIcon name={icon} /><div><strong>{title}</strong><span>{desc}</span></div></div>)}</div>
    </HomeSlot>

    <HomeSlot section={slots.get("equipment")}>
    <section className="container section sf-lab-section" data-reveal><SectionHeading label="" title="Laboratory Equipment Products" description="Laboton offers you an extensive variety of essential lab equipment to satisfy your scientific needs. Each of the products are engineered with intelligent design parameters for precision measurement, rapid detection and quality analysis." action="" /><div className="sf-editorial-products">{products.slice(0,8).map((p, i) => <Link className="sf-editorial-product" href={`/products/${p.id}`} key={p.id}><div className="sf-editorial-art"><span className="sf-item-index">{String(i + 1).padStart(2, '0')}</span><ProductMedia kind={p.kind} name={p.name} imageUrl={p.imageUrl} catalog /><span className="sf-editorial-arrow"><StoreIcon name="external" /></span></div><span className="eyebrow">{p.category}</span><h3>{p.name}</h3><span className="sf-editorial-details">View details<StoreIcon name="arrow" /></span></Link>)}</div></section>
    </HomeSlot>

    <HomeSlot section={slots.get("categories")}>
    <section className="sf-tinted-section" data-reveal><div className="container section"><SectionHeading label="" title="A place for every possibility." description="Laboton offers you an extensive variety of essential lab equipment to satisfy your scientific needs. Each of the products are engineered with intelligent design parameters for precision measurement, rapid detection and quality analysis." href="/categories" action="All categories" />
      {categoryCards.length > 0 && (
        <div className="sf-category-controls">
          <button type="button" aria-label="Previous categories" aria-controls="home-categories" disabled={!categoryScroll.previous} onClick={() => scrollCategories(-1)}><StoreIcon name="arrow" /></button>
          <button type="button" aria-label="Next categories" aria-controls="home-categories" disabled={!categoryScroll.next} onClick={() => scrollCategories(1)}><StoreIcon name="arrow" /></button>
        </div>
      )}
      <div id="home-categories" className="sf-categories" ref={categoriesRef} onScroll={updateCategoryScroll}>{categoryCards.map(c => {
      const categoryProducts = products.filter(product => product.category === c);
      const preview = categoryProducts.find(product => product.imageUrl) ?? categoryProducts[0];
      const categoryImage = (Object.hasOwn(categoryImages, c) ? categoryImages[c] : undefined) ?? categoryImageOverrides.get(c);
      return <Link href={`/products?category=${encodeURIComponent(c)}`} key={c}>
        <div className="sf-category-visual">
          <ProductMedia kind={preview.kind} name={categoryImage ? c : preview.name} imageUrl={categoryImage ?? preview.imageUrl} catalog />
        </div>
        <div><h3>{c}</h3><StoreIcon name="external" /></div>
        <span>{categoryProducts.length} {categoryProducts.length === 1 ? 'product' : 'products'} to explore</span>
        <div className="sf-category-product-names">{categoryProducts.slice(0,2).map(product => <span key={product.id}>{product.name}</span>)}</div>
      </Link>;
    })}</div></div></section>
    </HomeSlot>

    <HomeSlot section={slots.get("essentials")}>
    <section className="container section sf-best-section" data-reveal><SectionHeading label="" title="Everyday essentials. Elevated." description="Laboton offers you an extensive variety of essential lab equipment to satisfy your scientific needs. Each of the products are engineered with intelligent design parameters for precision measurement, rapid detection and quality analysis." action="Shop the collection" /><div className="sf-collection-tabs" role="group" aria-label="Filter featured products">{['All equipment',...categories.filter(c=>products.some(p=>p.category===c)).slice(0,5)].map(t => <button key={t} className={selection === t ? 'selected' : ''} aria-pressed={selection === t} onClick={() => setSelection(t)}>{t}</button>)}</div><div className="product-grid">{featured.map(p => <ProductCard key={p.id} product={p} />)}</div></section>
    </HomeSlot>

    <HomeSlot section={slots.get("applications")}>
    <section className="sf-tinted-section sf-application-section" data-reveal><div className="container section"><SectionHeading label="" title="Where curiosity goes to work." description="Laboton offers you an extensive variety of essential lab equipment to satisfy your scientific needs. Each of the products are engineered with intelligent design parameters for precision measurement, rapid detection and quality analysis." href="/categories" action="Find your equipment" /><div className="sf-application-grid" ref={applicationsRef} aria-label="Explore equipment by application">{[...availableApplications, ...availableApplications].map(({ icon, title, description, category }, index) => {
      const product = products.find(item => item.category === category && item.imageUrl);
      const imageUrl = categoryImages[category] ?? product?.imageUrl;
      const isDuplicate = index >= availableApplications.length;
      return <Link href={`/products?category=${encodeURIComponent(category)}`} key={`${title}-${index}`} aria-hidden={isDuplicate} tabIndex={isDuplicate ? -1 : undefined}><span className="sf-application-icon"><StoreIcon name={icon} /></span><div className="sf-application-copy"><h3>{title}</h3><p className="sf-home-description">{description}</p></div><div className="sf-application-product-art"><ProductMedia kind={product?.kind ?? 'equipment'} name={category} imageUrl={imageUrl} catalog /></div><StoreIcon name="external" className="sf-application-arrow" /></Link>;
    })}</div></div></section>
    </HomeSlot>

    <HomeSlot section={slots.get("featured")}>
    <section className="container section" data-reveal><SectionHeading label="" title="The details make the difference." description="Laboton offers you an extensive variety of essential lab equipment to satisfy your scientific needs. Each of the products are engineered with intelligent design parameters for precision measurement, rapid detection and quality analysis." action="Discover more" /><div className="product-grid">{products.slice(4,8).map(p => <ProductCard key={p.id} product={p} />)}</div></section>
    </HomeSlot>

    <HomeSlot section={slots.get("why")}>
    <section className="container section sf-why-section" aria-labelledby="why-choose-us" data-reveal>
      <div className="section-heading sf-section-heading">
        <div>
          <h2 id="why-choose-us">Why choose us</h2>
          <p className="sf-home-description">Find the right equipment for your lab and get help planning purchases for your team.</p>
        </div>
      </div>
      <div className="sf-why-cards">
        <article className="sf-why-card">
          <div className="sf-why-image">
            <Image src="/images/lab/why-choose-equipment.webp" alt="" fill sizes="(max-width: 640px) calc(100vw - 64px), (max-width: 1000px) 40vw, 380px" />
          </div>
          <div className="sf-why-copy">
            <span className="sf-why-number">01</span>
            <h3>Compare equipment with confidence</h3>
            <p className="sf-home-description">Browse equipment by category and review product specifications to find what fits your workflow.</p>
            <Link className="text-link" href="/products">Browse equipment<StoreIcon name="arrow" /></Link>
          </div>
        </article>
        <article className="sf-why-card sf-why-card-reversed">
          <div className="sf-why-copy">
            <span className="sf-why-number">02</span>
            <h3>Get help planning a purchase</h3>
            <p className="sf-home-description">Share your equipment list, quantities, and project requirements in one quote request for your lab, business, or institution.</p>
            <Link className="text-link" href="/quote">Request a quote<StoreIcon name="arrow" /></Link>
          </div>
          <div className="sf-why-image">
            <Image src="/images/lab/why-choose-laboratory.webp" alt="" fill sizes="(max-width: 640px) calc(100vw - 64px), (max-width: 1000px) 40vw, 380px" />
          </div>
        </article>
      </div>
    </section>
    </HomeSlot>

    <HomeSlot section={slots.get("testimonials")}>
    <TestimonialCarousel />
    </HomeSlot>

    <HomeSlot section={slots.get("newsletter")}>
    <section className="sf-newsletter"><div className="container"><div className="sf-newsletter-location"><div className="sf-newsletter-map"><iframe title="Map showing the United States" src="https://maps.google.com/maps?q=United%20States&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div><div className="sf-newsletter-address"><div></div></div></div><div className="sf-newsletter-content"><h2>A little more science in your inbox.</h2><p className="sf-home-description">Collection updates, practical guides and fresh possibilities.</p>{subscribed ? <div className="sf-subscribe-success" role="status"><StoreIcon name="check" /><div>Your interest is saved.<small>This demo saves your signup locally. No email is sent.</small></div><button onClick={() => setSubscribed(false)}>Use another email</button></div> : <form onSubmit={e => { e.preventDefault(); try { const email = String(new FormData(e.currentTarget).get('email')); localStorage.setItem('labo-newsletter', JSON.stringify({ email, createdAt: new Date().toISOString() })); setSubscribed(true); setSignupError(''); } catch { setSignupError('Browser storage is unavailable. Please try again.'); } }}><label className="sr-only" htmlFor="newsletter-email">Your email address</label><div className="sf-newsletter-input"><input id="newsletter-email" name="email" type="email" placeholder="Your email address" required autoComplete="email" /><button className="button" type="submit">Keep me inspired<StoreIcon name="arrow" /></button></div><small>Demo signup · Saved in this browser, ready for email service integration.</small>{signupError && <p role="alert">{signupError}</p>}</form>}</div></div></section>
    </HomeSlot>

    <a className="sf-whatsapp-chat" href="https://wa.me/?text=Hello%20LABO%2C%20I%20would%20like%20to%20know%20more%20about%20your%20laboratory%20equipment." target="_blank" rel="noopener noreferrer" aria-label="Chat with LABO on WhatsApp">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.5a11.8 11.8 0 0 0-10 18l-1.5 5.2 5.4-1.4A11.8 11.8 0 1 0 16 3.5Z" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round"/><path d="M11 9.2c-.3-.7-.6-.7-.9-.7h-.8c-.3 0-.7.1-1 .5-.3.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.9c.2.3 2.7 4.2 6.6 5.7 3.3 1.3 3.9 1 4.6.9.7-.1 2.3-.9 2.6-1.8.3-.9.3-1.7.2-1.8-.1-.2-.3-.3-.7-.5s-2.3-1.1-2.7-1.2c-.4-.1-.7-.2-.9.2s-1.1 1.2-1.3 1.5c-.2.3-.5.3-.9.1-.4-.2-1.8-.7-3.4-2.1-1.3-1.1-2.1-2.4-2.3-2.8-.2-.4 0-.6.2-.8.2-.2.4-.5.6-.7.2-.2.3-.4.4-.7.1-.2 0-.5 0-.7-.1-.2-.9-2.1-1.2-2.8Z" fill="currentColor"/></svg>
    </a>
  </div>;
}
