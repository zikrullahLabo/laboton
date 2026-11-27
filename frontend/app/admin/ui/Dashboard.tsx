'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useStore } from '../../Components/Store';
import type { SiteSection } from '../../lib/site';
import Icon from './Icon';
import { useWebsiteData } from './useWebsiteData';
import { entries, itemLabel, type Dataset, type Entry } from './siteEntries';

const colors = ['#139bad', '#6985ce', '#70b988', '#d99857', '#b281ca', '#8898aa'];
const routes = { product: '/admin/products', category: '/admin/categories', page: '/admin/website' };
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const hasText = (value: unknown) => typeof value === 'string' && Boolean(value.trim());
const hasMeta = (entry: Entry) => hasText(entry.data.seoTitle) && hasText(entry.data.seoDescription);
const hasImage = (entry: Entry) => hasText(entry.data.imageUrl) ||
  (Array.isArray(entry.data.gallery) && entry.data.gallery.some(image => hasText(image?.url)));

type Customer = { name: string; email: string };
type Slice = { name: string; value: number };
type Metric = { label: string; good: number; total: number };

function DataStatus({ error, retry }: { error: boolean; retry: () => void }) {
  return error
    ? <div className="ad-warning" role="alert">Website data could not be loaded. <button className="ad-btn" onClick={retry}>Try again</button></div>
    : <p className="ad-dash-empty" role="status">Loading website data…</p>;
}

function entryHref(entry: Entry & { kind: keyof typeof routes }) {
  return routes[entry.kind] + '?entry=' + encodeURIComponent(entry.id);
}

function Donut({ slices, label }: { slices: Slice[]; label: string }) {
  const sorted = slices.filter(slice => slice.value > 0).sort((a, b) => b.value - a.value);
  const total = sorted.reduce((sum, slice) => sum + slice.value, 0);
  if (!total) return <p className="ad-dash-empty">No {label.toLowerCase()} to chart.</p>;
  const shown = sorted.length > colors.length
    ? [...sorted.slice(0, colors.length - 1), { name: 'Other', value: sorted.slice(colors.length - 1).reduce((sum, slice) => sum + slice.value, 0) }]
    : sorted;
  let cursor = 0;
  const stops = [];
  for (const [index, slice] of shown.entries()) {
    const start = cursor;
    cursor += slice.value;
    stops.push(colors[index] + ' ' + (start / total * 100) + '% ' + (cursor / total * 100) + '%');
  }

  return <div className="ad-donut-chart">
    <div className="ad-donut-legend">
      {shown.map((slice, index) => <div key={index}><i style={{ background: colors[index] }} />{slice.name} <strong>{slice.value}</strong></div>)}
    </div>
    <div className="ad-donut" style={{ background: 'conic-gradient(' + stops.join(', ') + ')' }}>
      <div><strong>{total.toLocaleString('en-IN')}</strong><span>{label}</span></div>
    </div>
  </div>;
}

function Metrics({ metrics }: { metrics: Metric[] }) {
  return <div className="ad-analysis-metrics">{metrics.map(({ label, good, total }) => {
    const percent = total ? Math.round(good / total * 100) : 0;
    return <div className="ad-analysis-metric" key={label}>
      <div><span>{label}</span><strong>{total ? percent + '%' : '—'}</strong></div>
      <div className="ad-analysis-track" role="img" aria-label={label + (total ? ': ' + good + ' complete, ' + (total - good) + ' missing' : ': no records')}>
        <span style={{ width: percent + '%' }} />
      </div>
      <small>{total ? good + ' complete · ' + (total - good) + ' missing' : 'No records'}</small>
    </div>;
  })}</div>;
}

function recordMetrics(items: Entry[]) {
  return [
    { label: 'Images', good: items.filter(hasImage).length, total: items.length },
    { label: 'Descriptions', good: items.filter(item => hasText(item.data.description)).length, total: items.length },
    { label: 'Meta details', good: items.filter(hasMeta).length, total: items.length },
  ];
}

function Analysis({ title, metrics, reverse, children }: {
  title: string; metrics: Metric[]; reverse?: boolean; children: React.ReactNode;
}) {
  return <section className="ad-analysis ad-dash-card">
    <header><h2>{title}</h2><div className="ad-metric-legend"><span>Complete</span><span>Missing</span></div></header>
    <div className={'ad-analysis-body' + (reverse ? ' is-reversed' : '')}>
      <div className="ad-analysis-visual">{children}</div>
      <Metrics metrics={metrics} />
    </div>
  </section>;
}

function WebsiteActivity({ dataset, limit }: { dataset: Dataset; limit?: number }) {
  const icons: Record<string, string> = { product: 'box', category: 'layers', page: 'file', gallery: 'layers', settings: 'settings' };
  const updates = dataset.records.flatMap(record => {
    const date = record.updatedAt && new Date(record.updatedAt);
    if (!date || Number.isNaN(date.valueOf()) || !(record.kind in icons)) return [];
    const entry = { ...record, data: record.data as Entry['data'] };
    return [{ ...entry, date, label: itemLabel(entry as Entry), deleted: Boolean(entry.data.deleted) }];
  }).sort((a, b) => b.date.valueOf() - a.date.valueOf());

  return updates.length ? <ul className="ad-dash-activity">
    {updates.slice(0, limit).map(update => <li key={update.kind + ':' + update.id}>
      <span className="ad-dash-activity-icon"><Icon name={icons[update.kind]} /></span>
      <div><strong>{update.label}</strong><span className="ad-dash-activity-type">{update.kind} {update.deleted ? 'removed' : 'updated'}</span>
        <time dateTime={update.date.toISOString()}>{dateFormat.format(update.date)}</time></div>
    </li>)}
  </ul> : <p className="ad-dash-empty">Website changes will appear here after an entry is saved.</p>;
}

export function WebsiteActivityPage() {
  const { dataset, error, retry } = useWebsiteData();
  return <div className="ad-home">
    <h1>Activity log</h1>
    <section className="ad-dash-card ad-dash-side">
      <header><h2>Website updates</h2><p>Latest change recorded for each entry.</p></header>
      {dataset ? <WebsiteActivity dataset={dataset} /> : <DataStatus error={error} retry={retry} />}
    </section>
  </div>;
}

export default function Dashboard({ customers }: { customers: Customer[] | null }) {
  const { dataset, error, retry } = useWebsiteData();
  const { orders, ready: ordersReady } = useStore();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [productId, setProductId] = useState('');

  const pages = dataset ? entries(dataset, 'page') : [];
  const categories = dataset ? entries(dataset, 'category') : [];
  const products = dataset ? entries(dataset, 'product') : [];
  const categoriesById = new Map(categories.map(category => [category.id, category]));
  const productsByCategory = new Map<string, Entry[]>();
  for (const product of products) {
    const id = String(product.data.categoryId ?? '');
    const group = productsByCategory.get(id);
    if (group) group.push(product);
    else productsByCategory.set(id, [product]);
  }

  const category = categoriesById.get(categoryId) ?? categories[0];
  const categoryProducts = category ? productsByCategory.get(category.id) ?? [] : [];
  const product = products.find(item => item.id === productId) ?? products[0];
  const sections = pages.flatMap(page => (page.data.sections ?? []) as SiteSection[]);
  const sectionSlices = pages.map(page => ({
    name: itemLabel(page), value: ((page.data.sections ?? []) as SiteSection[]).length,
  }));
  const term = query.trim().toLowerCase();
  const matches = (...fields: unknown[]) => fields.some(field => typeof field === 'string' && field.toLowerCase().includes(term));
  const results = term ? [
    ...products.filter(item => matches(itemLabel(item), item.data.sku)).slice(0, 4).map(item => ({
      label: itemLabel(item), kind: 'Product', href: entryHref({ ...item, kind: 'product' }),
    })),
    ...categories.filter(item => matches(itemLabel(item))).slice(0, 4).map(item => ({
      label: itemLabel(item), kind: 'Category', href: entryHref({ ...item, kind: 'category' }),
    })),
    ...(customers ?? []).filter(item => matches(item.name, item.email)).slice(0, 4).map(item => ({
      label: item.name || item.email, kind: 'Customer', href: '/admin/customers?search=' + encodeURIComponent(item.email),
    })),
    ...orders.filter(item => matches(item.id, item.email)).slice(0, 4).map(item => ({
      label: item.id, kind: 'Demo order', href: '/admin/orders?search=' + encodeURIComponent(item.id),
    })),
  ] : [];

  return <div className="ad-home">
    <div className="ad-home-heading"><h1>Home</h1><Link href="/admin/products" className="ad-btn">Manage products <Icon name="arrow" /></Link></div>
    <div className="ad-dash-search">
      <div><Icon name="search" /><input type="search" aria-label="Search the workspace" placeholder="Search categories, products, customers, and orders…" value={query} onChange={event => setQuery(event.target.value)} /></div>
      {term && <div className="ad-dash-results">
        <p role="status">{results.length ? results.length + ' results shown' : 'No matches in available data'}</p>
        {(!dataset || !customers || !ordersReady) && <p>Some sources are {error || !customers ? 'unavailable or still loading' : 'still loading'}.</p>}
        {results.length > 0 && <ul>{results.map(result => <li key={result.href}><Link href={result.href}><span>{result.label}</span><small>{result.kind}</small><Icon name="arrow" /></Link></li>)}</ul>}
      </div>}
    </div>
    <div className="ad-dash-stats">
      {[
        { label: 'Managed sections', icon: 'layers', value: dataset ? sections.length : null, href: '/admin/sections' },
        { label: 'Categories', icon: 'tag', value: dataset ? categories.length : null, href: '/admin/categories' },
        { label: 'Products', icon: 'box', value: dataset ? products.length : null, href: '/admin/products' },
        { label: 'Demo orders', icon: 'bag', value: ordersReady ? orders.length : null, href: '/admin/orders' },
      ].map(item => <Link className="ad-dash-card" href={item.href} key={item.label}>
        <span className="ad-dash-stat-icon"><Icon name={item.icon} /></span><span>{item.label}<strong>{item.value?.toLocaleString('en-IN') ?? '—'}</strong></span><Icon name="chevron" />
      </Link>)}
    </div>
    <div className="ad-dash-layout">
      <div className="ad-dash-stack">
        {!dataset ? <section className="ad-dash-card"><DataStatus error={error} retry={retry} /></section> : <>
          <Analysis title="Sections Analysis" metrics={[
            { label: 'Section descriptions', good: sections.filter(section => hasText(section.text)).length, total: sections.length },
            { label: 'Page meta details', good: pages.filter(hasMeta).length, total: pages.length },
          ]}>
            <Donut slices={sectionSlices} label="Managed sections" />
          </Analysis>
          <Analysis title="Categories Analysis" metrics={recordMetrics(categoryId && category ? [category] : categories)} reverse>
            <label className="ad-analysis-select">Category
              <select value={categoryId} onChange={event => setCategoryId(event.target.value)}>
                <option value="">All categories</option>
                {categories.map(item => <option key={item.id} value={item.id}>{itemLabel(item)}</option>)}
              </select>
            </label>
            <Donut label="Products" slices={categoryId && category
              ? [{ name: itemLabel(category), value: categoryProducts.length }]
              : [...productsByCategory].map(([id, items]) => ({ name: String(categoriesById.get(id)?.data.name || 'Unassigned'), value: items.length }))} />
          </Analysis>
          <Analysis title="Product Analysis" metrics={recordMetrics(product ? [product] : [])}>
            <label className="ad-analysis-select">Product
              <select value={product?.id ?? ''} onChange={event => setProductId(event.target.value)} disabled={!product}>
                {!product && <option value="">No products</option>}
                {products.map(item => <option key={item.id} value={item.id}>{itemLabel(item)}</option>)}
              </select>
            </label>
            {product && <div className="ad-selected-product">
              <span className="ad-dash-stat-icon"><Icon name="box" /></span>
              <div><strong>{itemLabel(product)}</strong><p>{typeof product.data.sku === 'string' && product.data.sku ? product.data.sku + ' · ' : ''}{product.data.published === false ? 'Draft' : 'Published'}</p></div>
              <Link href={entryHref({ ...product, kind: 'product' })}>Edit product <Icon name="arrow" /></Link>
            </div>}
          </Analysis>
        </>}
      </div>
      <aside className="ad-dash-stack" aria-label="Dashboard shortcuts and activity">
        <section className="ad-dash-card ad-dash-side">
          <header><h2>Recent activity</h2><p>Latest website changes</p></header>
          {dataset ? <WebsiteActivity dataset={dataset} limit={5} /> : <p className="ad-dash-empty">{error ? 'Activity is unavailable.' : 'Loading activity…'}</p>}
          <Link className="ad-dash-activity-link" href="/admin/activity">View all activity <Icon name="arrow" /></Link>
        </section>
        <section className="ad-dash-card ad-dash-side">
          <header><h2>Quick links</h2></header>
          <div className="ad-dash-shortcuts">
            <Link href="/admin/seo"><Icon name="activity" /> SEO Management <Icon name="chevron" /></Link>
            <Link href="/admin/customers"><Icon name="users" /> Customers <Icon name="chevron" /></Link>
            <Link href="/admin/settings"><Icon name="settings" /> Website settings <Icon name="chevron" /></Link>
          </div>
        </section>
      </aside>
    </div>
  </div>;
}
