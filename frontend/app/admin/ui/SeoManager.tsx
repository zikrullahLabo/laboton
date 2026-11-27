'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import type { SiteSection } from '../../lib/site';
import Icon from './Icon';
import { entries, itemLabel, type Dataset, type Entry } from './siteEntries';
import { readWebsiteData, useWebsiteData } from './useWebsiteData';
import { downloadWorkbook } from './seoWorkbook';

const tabs = [
  { id: 'page', plural: 'Pages', label: 'Page' },
  { id: 'section', plural: 'Sections', label: 'Section' },
  { id: 'category', plural: 'Categories', label: 'Category' },
  { id: 'product', plural: 'Products', label: 'Product' },
] as const;
type Tab = (typeof tabs)[number];
type Target = { id: string; label: string; entry: Entry; section?: { index: number; data: SiteSection } };
const asText = (value: unknown) => typeof value === 'string' ? value : '';
const sections = (entry: Entry) => (entry.data.sections ?? []) as SiteSection[];

function targets(dataset: Dataset, kind: Tab['id']): Target[] {
  if (kind !== 'section') {
    return entries(dataset, kind).map(entry => {
      const identifier = asText(entry.data.path ?? entry.data.sku);
      return { id: entry.id, label: itemLabel(entry) + (identifier ? ' · ' + identifier : ''), entry };
    });
  }
  return entries(dataset, 'page').flatMap(entry => sections(entry).map((data, index) => ({
    id: entry.id + ':' + index,
    label: itemLabel(entry) + ' · ' + (data.title || data.slot || 'Section ' + (index + 1)),
    entry,
    section: { index, data },
  })));
}

function workbookSheet(dataset: Dataset, tab: Tab) {
  const headers = tab.id === 'section'
    ? ['Section', 'Page path', 'Heading', 'Meta title', 'Image alt text', 'Visibility']
    : [tab.label, 'ID', 'Path or SKU', 'Meta title', 'Meta description', 'Status'];
  const rows = targets(dataset, tab.id).map(({ label, entry, section }) => section
    ? [label, asText(entry.data.path), section.data.title, section.data.seoTitle ?? '', section.data.imageAlt, section.data.hidden || entry.data.published === false ? 'Hidden' : 'Visible']
    : [itemLabel(entry), entry.id, asText(entry.data.path ?? entry.data.sku), asText(entry.data.seoTitle), asText(entry.data.seoDescription), entry.data.published === false ? 'Draft' : 'Published']);
  return { name: tab.plural, rows: [headers, ...rows] };
}

function SeoEditor({ target, onSaved }: { target: Target; onSaved: (dataset: Dataset) => void }) {
  const { entry, section } = target;
  const [title, setTitle] = useState(section ? section.data.title : asText(entry.data.seoTitle));
  const [sectionMetaTitle, setSectionMetaTitle] = useState(section?.data.seoTitle ?? '');
  const [description, setDescription] = useState(section ? section.data.imageAlt : asText(entry.data.seoDescription));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      // Start from the latest CMS record so unrelated edits are retained.
      const dataset = await readWebsiteData();
      const current = entries(dataset, entry.kind).find(item => item.id === entry.id);
      if (!current || (current.template && !entry.template)) {
        throw new Error('This entry was removed. Reload the SEO page to refresh the list.');
      }

      let changes: Entry['data'] = { seoTitle: title, seoDescription: description };
      if (section) {
        const currentSections = sections(current);
        if (JSON.stringify(currentSections[section.index]) !== JSON.stringify(section.data)) {
          throw new Error('This section changed while you were editing. Reload the SEO page and select it again.');
        }
        changes = { sections: currentSections.map((item, index) =>
          index === section.index ? { ...item, title, seoTitle: sectionMetaTitle, imageAlt: description } : item) };
      } else if (asText(current.data.seoTitle) !== asText(entry.data.seoTitle) ||
        asText(current.data.seoDescription) !== asText(entry.data.seoDescription)) {
        throw new Error('The metadata changed while you were editing. Reload the SEO page and try again.');
      }
      const response = await fetch('/api/site-admin/' + current.kind + '/' + encodeURIComponent(current.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...current.data, ...changes, _expectedUpdatedAt: ['page', 'category'].includes(current.kind)
          ? dataset.records.find(item => item.kind === current.kind && item.id === current.id)?.updatedAt ?? null : undefined }),
      });
      const record = await response.json();
      if (!response.ok) throw new Error(record.issues?.[0]?.message || record.error || 'Changes could not be saved.');
      onSaved({ ...dataset, records: [...dataset.records.filter(item => item.kind !== record.kind || item.id !== record.id), record] });
      setNotice('Changes saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Changes could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return <form className="ad-seo-editor" onSubmit={save} aria-busy={saving}>
    {section && <p className="ad-seo-help">Manage the section heading, meta title, and image description. The parent page supplies search result metadata.</p>}
    {!section && <p className="ad-seo-help">Leave a field blank to use the website’s default metadata.</p>}
    <div className="ad-seo-field">
      <label htmlFor="seo-title">{section ? 'Section heading' : 'Meta title'}</label>
      <input id="seo-title" value={title} maxLength={255} disabled={saving} onChange={event => setTitle(event.target.value)} />
    </div>
    {section && <div className="ad-seo-field">
      <label htmlFor="seo-section-meta-title">Section meta title</label>
      <input id="seo-section-meta-title" value={sectionMetaTitle} maxLength={255} disabled={saving} onChange={event => setSectionMetaTitle(event.target.value)} />
    </div>}
    <div className="ad-seo-field">
      <label htmlFor="seo-description">{section ? 'Image alt text' : 'Meta description'}</label>
      <textarea id="seo-description" value={description} rows={3} maxLength={section ? 255 : 500} disabled={saving} onChange={event => setDescription(event.target.value)} />
    </div>
    <div className="ad-seo-actions">
      <button type="submit" className="ad-btn" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      {section && <Link href={'/admin/website?entry=' + encodeURIComponent(entry.id)}>Edit page content <Icon name="arrow" /></Link>}
      {notice && <span role="status">{notice}</span>}
      {error && <span className="ad-seo-error" role="alert">{error}</span>}
    </div>
  </form>;
}

export default function SeoManager() {
  const { dataset, setDataset, error, retry } = useWebsiteData();
  const [tab, setTab] = useState<Tab>(tabs[0]);
  const [selected, setSelected] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const list = useMemo(() => dataset ? targets(dataset, tab.id) : [], [dataset, tab.id]);
  const target = list.find(item => item.id === selected);

  function exportSheet(all: boolean) {
    if (!dataset) return;
    downloadWorkbook((all ? tabs : [tab]).map(item => workbookSheet(dataset, item)), 'seo-' + (all ? 'all' : tab.plural.toLowerCase()));
    setExportOpen(false);
  }

  return <section className="ad-seo">
    <h1>Search Engine Optimization</h1>
    <div className="ad-seo-workspace">
      <div className="ad-seo-toolbar">
        <div className="ad-seo-export" onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setExportOpen(false);
        }}>
          <button type="button" aria-expanded={exportOpen} aria-controls="seo-export-options" disabled={!dataset} onClick={() => setExportOpen(open => !open)}>
            <Icon name="download" /> Generate Excel Sheet <Icon name="chevron" />
          </button>
          <div id="seo-export-options" className="ad-seo-export-options" hidden={!exportOpen}>
            <button type="button" onClick={() => exportSheet(false)}>Export {tab.plural.toLowerCase()}</button>
            <button type="button" onClick={() => exportSheet(true)}>Export all tabs</button>
          </div>
        </div>
      </div>
      <div className="ad-seo-workspace-body">
        <nav className="ad-seo-tabs" aria-label="SEO content type">
          {tabs.map(item => <button type="button" aria-pressed={tab.id === item.id} key={item.id} onClick={() => {
            if (item.id !== tab.id) { setTab(item); setSelected(''); }
          }}>{item.plural}</button>)}
        </nav>
        <section className="ad-seo-panel">
          <h2>{tab.label} SEO Management</h2>
          <div className="ad-seo-panel-body">
            {error ? <div role="alert" className="ad-seo-error">Website data could not be loaded. <button type="button" className="ad-btn secondary" onClick={retry}>Try again</button></div>
              : <div className="ad-seo-field">
                <label htmlFor="seo-entry">Select {tab.label}</label>
                <select id="seo-entry" value={selected} disabled={!list.length} onChange={event => setSelected(event.target.value)}>
                  <option value="" disabled>{!dataset ? 'Loading…' : !list.length ? 'No ' + tab.plural.toLowerCase() + ' available' : 'Choose ' + tab.label}</option>
                  {list.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                {dataset && tab.id === 'section' && !list.length && <p className="ad-seo-help">Add a managed section in <Link href="/admin/sections">Sections</Link> to edit it here.</p>}
              </div>}
            {target && <SeoEditor key={tab.id + ':' + target.id} target={target} onSaved={setDataset} />}
          </div>
        </section>
      </div>
    </div>
  </section>;
}
