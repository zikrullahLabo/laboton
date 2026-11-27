'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../../Components/AuthProvider';
import AdminLogout from './AdminLogout';
import Icon from './Icon';

const links = [
  ['/admin', 'grid', 'Dashboard'],
  ['/admin/seo', 'activity', 'SEO Management'],
  ['/admin/pages', 'file', 'Pages'],
  ['/admin/sections', 'layers', 'Sections'],
  ['/admin/categories', 'tag', 'Categories'],
  ['/admin/products', 'box', 'Products'],
  ['/admin/customers', 'users', 'Customers'],
  ['/admin/orders', 'bag', 'Orders'],
  ['/admin/activity', 'activity', 'Activity log'],
  ['/admin/users', 'users', 'Staff users'],
  ['/admin/settings', 'settings', 'Settings'],
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [productsOpen, setProductsOpen] = useState(true);
  const isProducts = path === '/admin/products';
  const activePath = path === '/admin/website' ? '/admin/pages' : path;
  const title = links.find(([href]) => href === activePath)?.[2] ?? 'Administration';
  const username = user?.name || 'Admin';

  return <div className={'admin-app ad-console' + (isProducts ? ' is-products' : '') + (collapsed ? ' is-collapsed' : '') + (open ? ' has-open-nav' : '')}>
    <a className="ad-skip" href="#admin-content">Skip to content</a>
    {open && <button type="button" className="ad-sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside id="admin-navigation" className={open ? 'ad-sidebar is-open' : 'ad-sidebar'}>
      <Link href="/admin" className="ad-brand" onClick={() => setOpen(false)}>
        <span className="ad-brand-symbol"><Icon name="layers" /></span><span>Laboton</span>
      </Link>
      <nav aria-label="Admin navigation">
        {links.map(([href, icon, label]) => isProducts && href === '/admin/products' ? <div key={href}>
          <button type="button" className="ad-product-nav-toggle" aria-expanded={productsOpen} aria-controls="ad-product-links" onClick={() => setProductsOpen(value => !value)}>
            <Icon name="box" /><span>Product Management</span><Icon name="chevron" />
          </button>
          <div id="ad-product-links" hidden={!productsOpen}>
            <Link href={href} aria-current="page" className="is-active ad-product-nav-link" onClick={() => setOpen(false)}><Icon name="box" />Products</Link>
          </div>
        </div> : <Link href={href} key={href} aria-current={activePath === href ? 'page' : undefined} className={activePath === href ? 'is-active' : ''} onClick={() => setOpen(false)}>
          <Icon name={icon} /><span>{label}</span>
        </Link>)}
      </nav>
      <Link href="/" className="ad-console-store"><Icon name="external" /> View storefront</Link>
    </aside>
    <div className="ad-main">
      <header className="ad-topbar">
        <div>
          <button type="button" className="ad-icon-button ad-mobile-menu" aria-expanded={open} aria-controls="admin-navigation" aria-label="Toggle navigation" onClick={() => setOpen(value => !value)}><Icon name="menu" /></button>
          <button type="button" className="ad-icon-button ad-desktop-menu" aria-expanded={!collapsed} aria-controls="admin-navigation" aria-label="Toggle navigation" onClick={() => setCollapsed(value => !value)}><Icon name="menu" /></button>
          <strong>{title}</strong>
        </div>
        <div>
          <Link href="/admin/settings" className="ad-console-profile"><span className="ad-avatar">{username.slice(0, 2).toUpperCase()}</span><span>{username}</span></Link>
          <AdminLogout />
        </div>
      </header>
      <main className="ad-content" id="admin-content">{children}</main>
    </div>
  </div>;
}
