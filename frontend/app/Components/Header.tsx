'use client';

import type { SiteSettings } from '../lib/site';
import LoadingIndicator from './LoadingIndicator';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState, useSyncExternalStore } from 'react';
import { useAuth } from './AuthProvider';
import { useStore } from './Store';
import { useCatalog } from './CatalogProvider';
import Searchbar from './Searchbar';
import StoreIcon from './StoreIcon';
import {useWishlist} from './WishlistProvider';

const defaultLinks = [
  ['/categories', 'Catalog'],
  ['/about', 'About Us'],
  ['/contact', 'Contact Us'],
  ['/gallery', 'Gallery'],
] as const;

const accountLinks = [
  ['/account', 'My Profile', 'user'],
  ['/orders', 'My Orders', 'package'],
  ['/wishlist', 'My Wishlist', 'heart'],
  ['/cart', 'My Cart', 'cart'],
] as const;

const categoryHref = (category: string) => `/products?category=${encodeURIComponent(category)}`;

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function BrandImage({ url }: { url: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="managed-logo" src={url} alt="" />;
}

export default function Header({ settings }: { settings?: SiteSettings }) {
  const links = settings?.navigation.length ? settings.navigation.map(({ href, label }) => [href, label] as const) : defaultLinks;
  const siteName = settings?.name || 'Laboton';
  const {categories}=useCatalog();
  const path = usePathname();
  const { cart } = useStore();
  const { user, loading: authLoading } = useAuth();
  const accountDrawer = useRef<HTMLDialogElement>(null);
  const {ids: savedIds}=useWishlist();
  // Providers can restore storage before this Suspense subtree hydrates.
  // Match the server counts until this header has finished hydrating.
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const ids = hydrated ? savedIds : [];
  const [menu, setMenu] = useState(false);
  const [categoryMenu, setCategoryMenu] = useState(false);
  const cartCount = hydrated ? cart.reduce((sum, product) => sum + product.qty, 0) : 0;

  function openAccount() {
    setCategoryMenu(false);
    accountDrawer.current?.showModal();
  }

  function closeAccount() {
    accountDrawer.current?.close();
  }

  function followAccountLink() {
    closeAccount();
    setMenu(false);
  }

  return (
    <header className="sf-header">
        <div className="container sf-header-inner">
          <Link href="/" className="sf-logo" aria-label={siteName + " home"}>
            {settings?.logo ? <BrandImage url={settings.logo} /> : <span className="sf-logo-symbol"><span /><span /><span /></span>}
            {siteName}<span className="sf-logo-point"></span>
          </Link>
          <nav className="sf-desktop-nav" aria-label="Main navigation">
            <Link href="/" className={path === '/' ? 'active' : ''}>Home</Link>
            <div
              className="sf-nav-dropdown"
              onBlur={event => {
                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                  setCategoryMenu(false);
                }
              }}
              onKeyDown={event => {
                if (event.key === 'Escape') setCategoryMenu(false);
              }}
            >
              <button
                type="button"
                className={path.startsWith('/products') ? 'active' : ''}
                aria-haspopup="true"
                aria-expanded={categoryMenu}
                aria-controls="sf-category-menu"
                onClick={() => setCategoryMenu(open => !open)}
              >
                Medical Equipment <StoreIcon name="chevron" />
              </button>
              {categoryMenu && (
                <div id="sf-category-menu" className="sf-nav-dropdown-menu" aria-label="Medical equipment categories">
                  <div className="sf-nav-category-list">
                    <span className="sf-nav-menu-heading">Shop by product type</span>
                    <div className="sf-nav-category-grid">
                      {categories.map(category => (
                        <Link href={categoryHref(category)} key={category} onClick={() => setCategoryMenu(false)}>
                          <span className="sf-nav-category-icon"><StoreIcon name="flask" /></span>
                          {category}
                        </Link>
                      ))}
                    </div>
                    <Link href="/products" className="sf-nav-all" onClick={() => setCategoryMenu(false)}>
                      View all products<StoreIcon name="arrow" />
                    </Link>
                  </div>
                  <aside className="sf-nav-purchasing">
                    <span>Business purchasing</span>
                    <strong>Bulk orders, handled by our team</strong>
                    <Link href="/quote" onClick={() => setCategoryMenu(false)}>Request a quote</Link>
                  </aside>
                </div>
              )}
            </div>
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={path.startsWith(href) || (href === '/categories' && path.startsWith('/catalog/')) ? 'active' : ''}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="sf-header-tools">
            <Searchbar />
            <nav className="sf-header-icon-nav" aria-label="Your shopping tools">
              <button type="button" className="sf-header-tool" aria-label="My account" title="My account"
                aria-haspopup="dialog" aria-controls="sf-account-drawer" onClick={openAccount}>
                <StoreIcon name="user" />
              </button>
              <span className="sf-header-tool-divider" aria-hidden="true" />
              <Link href="/wishlist" className="sf-header-tool" aria-label={`Wishlist, ${ids.length} saved products`} title="Wishlist">
                <StoreIcon name="heart" /><b>{ids.length}</b>
              </Link>
              <span className="sf-header-tool-divider" aria-hidden="true" />
              <Link href="/cart" className="sf-header-tool" aria-label={`Shopping cart, ${cartCount} items`} title="Shopping cart">
                <StoreIcon name="cart" /><b>{cartCount}</b>
              </Link>
            </nav>
          </div>
          <div className="sf-header-actions">
            <Link className="button sf-header-quote" href="/quote">
              Request Quote<StoreIcon name="external" />
            </Link>
            <button
              className="sf-menu-button"
              aria-label={menu ? 'Close menu' : 'Open menu'}
              aria-expanded={menu}
              aria-controls="sf-mobile-nav"
              onClick={() => setMenu(!menu)}
            >
              <StoreIcon name={menu ? 'close' : 'menu'} />
            </button>
          </div>
        </div>
        {menu && (
          <nav id="sf-mobile-nav" className="sf-mobile-nav" aria-label="Mobile navigation">
            <Link href="/" onClick={() => setMenu(false)} className={path === '/' ? 'active' : ''}>
              Home<StoreIcon name="arrow" />
            </Link>
            <span className="sf-mobile-nav-label">Medical Equipment</span>
            {categories.map(category => (
              <Link
                href={categoryHref(category)}
                key={category}
                onClick={() => setMenu(false)}
                className="sf-mobile-nav-category"
              >
                {category}<StoreIcon name="arrow" />
              </Link>
            ))}
            <Link href="/products" onClick={() => setMenu(false)}>View all medical equipment<StoreIcon name="arrow" /></Link>
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenu(false)}
                className={path.startsWith(href) ? 'active' : ''}
              >
                {label}<StoreIcon name="arrow" />
              </Link>
            ))}
            <Link href="/quote" onClick={() => setMenu(false)}>
              Request Quote<StoreIcon name="external" />
            </Link>
            <button type="button" aria-haspopup="dialog" aria-controls="sf-account-drawer" onClick={openAccount}>
              My Account<StoreIcon name="arrow" />
            </button>
          </nav>
        )}
        <dialog id="sf-account-drawer" ref={accountDrawer} className="sf-account-drawer"
          aria-labelledby="sf-account-title"
          onClick={event => { if (event.target === event.currentTarget) closeAccount(); }}>
          <div className="sf-account-content">
            <div className="sf-account-heading">
              <h2 id="sf-account-title">My Account</h2>
              <button type="button" className="sf-header-tool" aria-label="Close account" onClick={closeAccount}>
                <StoreIcon name="close" />
              </button>
            </div>
            <div className="sf-account-intro">
              <span className="sf-account-avatar"><StoreIcon name="user" /></span>
              {authLoading ? <LoadingIndicator label="Loading your account…" inline /> : user ? (
                <>
                  <h3>Welcome, {user.name}</h3>
                  <p>{user.email}</p>
                </>
              ) : (
                <>
                  <h3>Welcome to {siteName}</h3>
                  <p>Sign in to manage your account</p>
                  <div className="sf-account-auth">
                    <Link href="/login" onNavigate={followAccountLink}>Sign In</Link>
                    <Link href="/register" onNavigate={followAccountLink}>Sign Up</Link>
                  </div>
                </>
              )}
            </div>
            <nav className="sf-account-links" aria-label="Account navigation">
              {accountLinks.map(([href, label, icon]) => (
                <Link key={href} href={!user && (href === '/account' || href === '/orders') ? '/login' : href}
                  onNavigate={followAccountLink}>
                  <StoreIcon name={icon} />{label}<StoreIcon name="chevron" className="sf-account-chevron" />
                </Link>
              ))}
            </nav>
            <nav className="sf-account-links" aria-label="Account support">
              <Link href="/contact" onNavigate={followAccountLink}>
                <StoreIcon name="support" />Help &amp; Support<StoreIcon name="chevron" className="sf-account-chevron" />
              </Link>
              <Link href="/contact#contact-form" onNavigate={followAccountLink}>
                <StoreIcon name="mail" />Contact Us<StoreIcon name="chevron" className="sf-account-chevron" />
              </Link>
            </nav>
          </div>
        </dialog>
    </header>
  );
}
