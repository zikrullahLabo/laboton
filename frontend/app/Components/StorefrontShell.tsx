'use client';
import type { SiteSettings } from '../lib/site';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import QuoteRequest from './QuoteRequest';
import Header from './Header';
import Footer from './Footer';
import { defaultAppearance, SiteAppearanceContext } from './siteAppearance';
import './storefront.css';

const fonts = { inter: 'Inter, Arial, sans-serif', system: 'system-ui, sans-serif', serif: 'Georgia, serif' };
export default function StorefrontShell({ children, settings }: { children: React.ReactNode; settings?: SiteSettings }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [quote, setQuote] = useState<{ productId?: string } | null>(null);
  useEffect(() => {
    if (!quote) return;
    const modal = dialog.current;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    modal?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      modal?.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [quote]);
  if (path === '/admin' || path.startsWith('/admin/')) return children;
  const appearance = { ...defaultAppearance, ...settings?.appearance };
  const style = {
    '--ink': appearance.ink, '--sf-blue': appearance.accent, '--sf-button': appearance.button,
    '--sf-font': fonts[appearance.font], '--sf-content-width': `${appearance.contentWidth}px`,
    '--sf-card-radius': `${appearance.cardRadius}px`, '--sf-product-image-width': `${appearance.productImageWidth}px`,
    '--sf-product-image-height': `${appearance.productImageHeight}px`,
  } as CSSProperties;
  return <SiteAppearanceContext.Provider value={appearance}><div className="sf-storefront" style={style} data-sticky-product-image={appearance.stickyProductImage} onClickCapture={event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin === window.location.origin && url.pathname === '/quote') {
      event.preventDefault();
      setQuote({ productId: url.searchParams.get('product') || undefined });
    } else if (quote && url.origin === window.location.origin) {
      setQuote(null);
    }
  }}><a href="#storefront-content" className="sf-skip-link">Skip to content</a><Header settings={settings} /><main id="storefront-content">{children}</main><Footer settings={settings} />
    {quote && <dialog ref={dialog} className="sf-quote-modal" aria-label="Request a quote" onCancel={event => { event.preventDefault(); setQuote(null); }} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setQuote(null);
    }}>
      <button type="button" className="sf-quote-modal-close" aria-label="Close quote form" onClick={() => setQuote(null)} autoFocus>×</button>
      <QuoteRequest popup productId={quote.productId} />
    </dialog>}
  </div></SiteAppearanceContext.Provider>;
}
