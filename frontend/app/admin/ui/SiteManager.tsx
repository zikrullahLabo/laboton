'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { SiteImage, SiteLink, SiteRecord, SiteSection } from '../../lib/site';

const emptySeo = { seoTitle: '', seoDescription: '' };

type Kind = 'product' | 'category' | 'page' | 'settings' | 'gallery';
type Data = Record<string, unknown>;
type Entry = { id: string; kind: Kind; data: Data; template?: true };
type Dataset = { records: SiteRecord[]; legacy: { products: (Data & { id: string })[]; categoryRecords: (Data & { id: string })[] } };
type Field = [key: string, label: string, type?: 'multiline' | 'path' | 'number' | 'boolean' | 'category' | 'currency'];
const seoFields: Field[] = [['seoTitle', 'Meta title'], ['seoDescription', 'Meta description', 'multiline']];
const fields: Record<Kind, Field[]> = {
  product: [['name', 'Title'], ['sku', 'SKU'], ['categoryId', 'Category', 'category'], ['description', 'Description', 'multiline'], ['price', 'Price', 'number'], ['currency', 'Currency', 'currency'], ['imageUrl', 'Main image URL'], ['published', 'Published', 'boolean'], ...seoFields],
  category: [['name', 'Title'], ['description', 'Description', 'multiline'], ['parentId', 'Parent category', 'category'], ['imageUrl', 'Image URL'], ['published', 'Published', 'boolean'], ...seoFields],
  page: [['title', 'Page title'], ['path', 'Page path', 'path'], ['published', 'Published', 'boolean'], ['replace', 'Replace the built-in page content', 'boolean'], ...seoFields],
  settings: [['name', 'Website name'], ['logo', 'Logo URL'], ['email', 'Contact email'], ['phone', 'Contact phone'], ['footer', 'Footer text', 'multiline'], ...seoFields],
  gallery: [['url', 'Image URL'], ['alt', 'Alternative text']],
};
const defaults: Record<Kind, Data> = {
  product: { ...emptySeo, name: '', sku: '', categoryId: '', description: '', price: null, currency: 'USD', imageUrl: '', gallery: [], specs: [], published: true },
  category: { ...emptySeo, name: '', description: '', imageUrl: '', parentId: '0', published: true },
  page: { ...emptySeo, title: '', path: '/', published: true, replace: false, sections: [] },
  settings: {
    ...emptySeo, name: 'Laboton', logo: '', email: '', phone: '',
    footer: 'Precision tools. Considered choices. Equipping the people shaping what’s next.',
    navigation: [{ label: 'Catalog', href: '/categories' }, { label: 'About Us', href: '/about' }, { label: 'Contact Us', href: '/contact' }, { label: 'Gallery', href: '/gallery' }],
    footerLinks: [
      { label: 'All equipment', href: '/products' }, { label: 'Product categories', href: '/categories' },
      { label: 'Business & bulk enquiries', href: '/quote' }, { label: 'Equipment guides', href: '/resources' },
      { label: 'Gallery', href: '/gallery' }, { label: 'Contact us', href: '/contact' },
    ],
  },
  gallery: { url: '', alt: '' },
};
const builtIn = ['/', '/about', '/contact', '/products', '/categories', '/resources', '/gallery', '/quote', '/cart', '/checkout', '/orders', '/account', '/wishlist', '/login', '/register'];
const blankSection: SiteSection = { title: '', text: '', image: '', imageAlt: '', linkLabel: '', href: '', gallery: [] };
const pageId = (path: string) => path === '/' ? 'home' : 'path-' + path.slice(1).replaceAll('/', '_');
const homeSections = {
  hero: 'Hero', assurances: 'Assurance strip', equipment: 'Equipment products', categories: 'Categories',
  essentials: 'Everyday essentials', applications: 'Applications', featured: 'Featured products',
  why: 'Why choose us', testimonials: 'Testimonials', newsletter: 'Newsletter and map',
};

function UploadImage({ onUpload }: { onUpload: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const callback = useRef(onUpload);
  const request = useRef<AbortController | null>(null);
  useEffect(() => { callback.current = onUpload; }, [onUpload]);
  useEffect(() => () => request.current?.abort(), []);
  async function select(file: File) {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try {
      if (file.size > 2_000_000) throw new Error('Choose an image under 2 MB.');
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read the image.'));
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.readAsDataURL(file);
      });
      const response = await fetch('/api/site-admin/asset/' + crypto.randomUUID(), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mime: file.type, base64 }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.issues?.[0]?.message || data.error || 'Upload failed.');
      if (!controller.signal.aborted) callback.current(data.url);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Upload failed.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return <div>
    <label>Upload an image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy}
      onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) void select(file);
      }} /></label>
    {busy && <p role="status">Uploading image…</p>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

function itemLabel(entry: Entry) {
  return String(entry.data.name || entry.data.title || entry.data.alt || entry.data.url || entry.id);
}

function entries(dataset: Dataset, kind: Kind): Entry[] {
  const initial = kind === 'product' ? dataset.legacy.products : kind === 'category' ? dataset.legacy.categoryRecords : [];
  const map = new Map<string, Entry>(initial.map(item => [item.id, { kind, id: item.id, data: { ...defaults[kind], ...item, imageUrl: item.imageUrl ?? '' } }]));
  if (kind === 'page') {
    for (const path of builtIn) {
      const id = pageId(path);
      const title = path === '/' ? 'Home' : path.slice(1, 2).toUpperCase() + path.slice(2);
      map.set(id, { kind, id, data: { ...defaults.page, title, path }, template: true });
    }
  }
  for (const record of dataset.records) {
    if (record.kind !== kind) continue;
    const data = record.data as Data;
    if (data.deleted && !map.get(record.id)?.template) map.delete(record.id);
    else if (data.deleted) continue;
    else map.set(record.id, { kind, id: record.id, data });
  }
  if (kind === 'settings' && !map.size) map.set('main', { kind, id: 'main', data: defaults.settings });
  return [...map.values()].sort((a, b) => itemLabel(a).localeCompare(itemLabel(b)));
}

function ImageFields({ images, change }: { images: SiteImage[]; change: (images: SiteImage[]) => void }) {
  return <div className="cms-repeater">
    {images.map((image, index) => <div className="cms-row" key={index}>
      <label>Image URL<input required value={image.url} onChange={e => change(images.map((item, i) => i === index ? { ...item, url: e.target.value } : item))} /></label>
      <label>Alternative text<input value={image.alt} onChange={e => change(images.map((item, i) => i === index ? { ...item, alt: e.target.value } : item))} /></label>
      <UploadImage onUpload={url => change(images.map((item, i) => i === index ? { ...item, url } : item))} />
      <button type="button" className="ad-btn" onClick={() => change(images.filter((_, i) => i !== index))}>Remove image</button>
    </div>)}
    <button type="button" className="ad-btn" disabled={images.length >= 24} onClick={() => change([...images, { url: '', alt: '' }])}>Add image</button>
  </div>;
}

function LinkFields({ items, change }: { items: SiteLink[]; change: (items: SiteLink[]) => void }) {
  return <div className="cms-repeater">
    {items.map((link, index) => <div className="cms-row" key={index}>
      <label>Label<input required value={link.label} onChange={e => change(items.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} /></label>
      <label>Link<input required value={link.href} onChange={e => change(items.map((item, i) => i === index ? { ...item, href: e.target.value } : item))} /></label>
      <button type="button" className="ad-btn" onClick={() => change(items.filter((_, i) => i !== index))}>Remove link</button>
    </div>)}
    <button type="button" className="ad-btn" onClick={() => change([...items, { label: '', href: '' }])}>Add link</button>
  </div>;
}

export default function SiteManager({ initialKind = 'page' }: { initialKind?: Kind }) {
  const router = useRouter();
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [kind, setKind] = useState<Kind>(initialKind);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [query, setQuery] = useState('');
  const [listPage, setListPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/site-admin', { cache: 'no-store', signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Website data could not be loaded');
      const result = await response.json();
      if (!controller.signal.aborted) setDataset(result);
    }).catch(cause => { if (!controller.signal.aborted) setError(cause.message); });
    return () => controller.abort();
  }, [retry]);

  function change(key: string, value: unknown) {
    setEntry(current => current && ({ ...current, data: { ...current.data, [key]: value } }));
  }

  async function mutate(target: Entry, method: 'PUT' | 'DELETE') {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const id = target.kind === 'page'
        ? pageId(String(target.data.path))
        : target.id || 'cms-' + crypto.randomUUID();
      const response = await fetch(`/api/site-admin/${target.kind}/${encodeURIComponent(id)}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'PUT' ? JSON.stringify(target.data) : undefined,
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.issues?.[0]?.message || result.error || 'Unable to save');
      }
      const record = method === 'PUT' ? await response.json() : { kind: target.kind, id, data: { deleted: true } };
      setDataset(current => current && ({ ...current, records: [...current.records.filter(row => row.kind !== record.kind || row.id !== id), record] }));
      setEntry(method === 'PUT' ? record : null);
      setNotice(method === 'PUT' ? 'Website changes saved.' : 'Entry removed from the website.');
      if (target.kind === 'product' || target.kind === 'category') window.dispatchEvent(new Event('labo-catalog-updated'));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save');
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!entry || busy) return;
    if (!entry.id && entry.kind === 'page' && dataset &&
        entries(dataset, 'page').some(page => page.data.path === entry.data.path)) {
      setError('This page already exists. Select it from the list to edit it.');
      return;
    }
    void mutate(entry, 'PUT');
  }

  const list = dataset ? entries(dataset, kind).filter(item => `${itemLabel(item)} ${item.data.sku ?? ''} ${item.data.path ?? ''}`.toLowerCase().includes(query.toLowerCase())) : [];
  const categories = dataset ? entries(dataset, 'category') : [];
  const visiblePage = Math.min(listPage, Math.max(0, Math.ceil(list.length / 40) - 1));
  const sections = (entry?.data.sections ?? []) as SiteSection[];

  return <section className="cms-manager">
    <h1>Website manager</h1>
    <nav className="cms-tabs" aria-label="Content type">
      {(['product', 'category', 'page', 'gallery', 'settings'] as const).map((type, index) =>
        <button key={type} type="button" className="ad-btn" aria-pressed={kind === type} disabled={busy}
          onClick={() => { setKind(type); setEntry(null); setQuery(''); setListPage(0); setError(''); setNotice(''); }}>
          {['Products', 'Categories', 'Pages and SEO', 'Gallery', 'Website settings'][index]}
        </button>
      )}
    </nav>
    {notice && <p role="status">{notice}</p>}
    {error && <p className="ad-warning" role="alert">{error}</p>}
    {!dataset && (error ? <button className="ad-btn" onClick={() => { setError(''); setRetry(value => value + 1); }}>Try again</button> : <p role="status">Loading website content…</p>)}
    {dataset && <div className="cms-layout">
      <aside className="cms-panel">
        {kind !== 'settings' && <button className="ad-btn" type="button" disabled={busy}
          onClick={() => setEntry({ kind, id: '', data: { ...defaults[kind] } })}>Add {kind === 'gallery' ? 'image' : kind}</button>}
        {kind !== 'settings' && <label>Search<input value={query} onChange={e => { setQuery(e.target.value); setListPage(0); }} /></label>}
        <ul>{list.slice(visiblePage * 40, (visiblePage + 1) * 40).map(item =>
          <li key={item.id}><button type="button" className="ad-btn" disabled={busy} onClick={() => setEntry(item)}>
            {itemLabel(item)}{item.data.published === false ? ' (Draft)' : ''}
          </button></li>)}</ul>
        {list.length > 40 && <div className="cms-row">
          <button className="ad-btn" disabled={!visiblePage} onClick={() => setListPage(visiblePage - 1)}>Previous</button>
          <button className="ad-btn" disabled={(visiblePage + 1) * 40 >= list.length} onClick={() => setListPage(visiblePage + 1)}>Next</button>
        </div>}
      </aside>
      {entry && <form key={entry.kind + ':' + entry.id} className="cms-panel" onSubmit={save}>
        <fieldset disabled={busy}>
          <legend>{entry.id ? 'Edit' : 'Add'} {kind === 'gallery' ? 'image' : kind}</legend>
          {fields[entry.kind].map(([key, label, type]) => {
            const value = entry.data[key];
            if (type === 'boolean') return <label key={key}><input type="checkbox" checked={Boolean(value)} onChange={e => change(key, e.target.checked)} /> {label}</label>;
            if (type === 'multiline') return <label key={key}>{label}<textarea rows={4} value={String(value ?? '')} onChange={e => change(key, e.target.value)} /></label>;
            if (type === 'category') return <label key={key}>{label}<select required value={String(value ?? '')} onChange={e => change(key, e.target.value)}>
              {key === 'parentId' ? <option value="0">No parent</option> : <option value="">Choose a category</option>}
              {categories.filter(item => item.id !== entry.id).map(item => <option key={item.id} value={item.id}>{itemLabel(item)}</option>)}
            </select></label>;
            if (type === 'currency') return <label key={key}>{label}<select value={String(value)} onChange={e => change(key, e.target.value)}>
              {['USD', 'INR', 'EUR', 'GBP'].map(currency => <option key={currency}>{currency}</option>)}
            </select></label>;
            return <div key={key}><label>{label}<input value={String(value ?? '')}
              type={type === 'number' ? 'number' : 'text'} min={type === 'number' ? 0 : undefined} step={type === 'number' ? '0.01' : undefined}
              required={['name', 'sku', 'title', 'path', 'url'].includes(key)} readOnly={type === 'path' && Boolean(entry.id)}
              list={type === 'path' ? 'cms-paths' : undefined}
              onChange={e => change(key, type === 'number' ? e.target.value === '' ? null : e.target.valueAsNumber : e.target.value)} /></label>
              {['imageUrl', 'url', 'logo'].includes(key) && <UploadImage onUpload={url => change(key, url)} />}
            </div>;
          })}
          <datalist id="cms-paths">{builtIn.map(path => <option key={path} value={path} />)}</datalist>
          {kind === 'product' && <>
            <label>Specifications (one per line)<textarea rows={5} value={(entry.data.specs as string[]).join('\n')} onChange={e => change('specs', e.target.value.split('\n'))} /></label>
            <h2>Product gallery</h2>
            <ImageFields images={entry.data.gallery as SiteImage[]} change={images => change('gallery', images)} />
          </>}
          {kind === 'settings' && <>
            <h2>Main navigation</h2>
            <LinkFields items={entry.data.navigation as SiteLink[]} change={items => change('navigation', items)} />
            <h2>Footer links</h2>
            <LinkFields items={entry.data.footerLinks as SiteLink[]} change={items => change('footerLinks', items)} />
          </>}
          {kind === 'page' && <>
            <h2>Page sections</h2>
            {sections.map((section, index) => {
              const update = (patch: Partial<SiteSection>) => change('sections', sections.map((item, i) => i === index ? { ...item, ...patch } : item));
              const move = (step: number) => {
                const reordered = [...sections];
                [reordered[index], reordered[index + step]] = [reordered[index + step], reordered[index]];
                change('sections', reordered);
              };
              return <fieldset className="cms-section" key={index}>
                <legend>Section {index + 1}</legend>
                {entry.data.path === '/' && (!entry.data.replace || section.slot) && <>
                  <label>Placement<select value={section.slot ?? ''} onChange={e => update({ slot: e.target.value || undefined, hidden: false })}>
                    <option value="">Append to the page</option>
                    {Object.entries(homeSections).map(([slot, name]) => <option key={slot} value={slot}
                      disabled={slot !== section.slot && (Boolean(entry.data.replace) || sections.some(item => item.slot === slot))}>
                      Replace {name}
                    </option>)}
                  </select></label>
                  {section.slot && <label><input type="checkbox" checked={Boolean(section.hidden)} onChange={e => update({ hidden: e.target.checked })} /> Hide this built-in section</label>}
                </>}
                <label>Heading<input value={section.title} onChange={e => update({ title: e.target.value })} /></label>
                <label>Text<textarea value={section.text} onChange={e => update({ text: e.target.value })} /></label>
                {([['image', 'Image URL'], ['imageAlt', 'Image alternative text'], ['linkLabel', 'Button label'], ['href', 'Button link']] as const).map(([field, label]) =>
                  <label key={field}>{label}<input value={section[field]} onChange={e => update({ [field]: e.target.value })} /></label>
                )}
                <UploadImage onUpload={image => update({ image })} />
                <ImageFields images={section.gallery} change={gallery => update({ gallery })} />
                <div className="cms-row">
                  <button type="button" className="ad-btn" disabled={!index} onClick={() => move(-1)}>Move up</button>
                  <button type="button" className="ad-btn" disabled={index === sections.length - 1} onClick={() => move(1)}>Move down</button>
                  <button type="button" className="ad-btn" onClick={() => change('sections', sections.filter((_, i) => i !== index))}>Remove section</button>
                </div>
              </fieldset>;
            })}
            <button type="button" className="ad-btn" disabled={sections.length >= 40} onClick={() => change('sections', [...sections, blankSection])}>Add section</button>
          </>}
          <div className="cms-row cms-actions">
            <button type="submit" className="ad-btn">{busy ? 'Saving…' : 'Save changes'}</button>
            {entry.id && !entry.template && kind !== 'settings' && <button type="button" className="ad-btn" onClick={() => {
              if (window.confirm(`Remove ${itemLabel(entry)} from the website?`)) void mutate(entry, 'DELETE');
            }}>Delete</button>}
          </div>
        </fieldset>
      </form>}
    </div>}
  </section>;
}
