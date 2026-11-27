'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { SiteSection } from '../../lib/site';
import Icon from './Icon';
import { downloadWorkbook } from './seoWorkbook';
import { entries, itemLabel, type Dataset, type Entry } from './siteEntries';
import { useWebsiteData } from './useWebsiteData';

type Mode = 'pages' | 'sections' | 'categories';
type Row = { id: string; page: Entry; index?: number; sectionId?: string; products?: number; values: string[]; updatedAt?: string; version?: string };
type Record = Dataset['records'][number];
const pageUrl = (id: string, section?: number | string) => '/admin/website?entry=' + encodeURIComponent(id) + (section === undefined ? '' : '&section=' + encodeURIComponent(section));
const pageSections = (entry: Entry) => (entry.data.sections ?? []) as SiteSection[];
const text = (value: unknown) => typeof value === 'string' ? value : '';
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

function directoryRows(dataset: Dataset, mode: Mode): Row[] {
  if (mode === 'categories') {
    const categories = entries(dataset, 'category');
    const byId = new Map(categories.map(category => [category.id, category]));
    const records = new Map(dataset.records.filter(record => record.kind === 'category').map(record => [record.id, record]));
    const names = new Map(entries(dataset, 'page').flatMap(page => pageSections(page).flatMap(section =>
      section.id ? [[section.id, section.title || section.slot || 'Untitled section'] as const] : [],
    )));
    function branch(id: string) {
      const visited = new Set<string>();
      const nodes: Entry[] = [];
      while (id && id !== '0' && !visited.has(id)) {
        visited.add(id);
        const node = byId.get(id);
        if (!node) break;
        nodes.push(node);
        id = text(node.data.parentId);
      }
      return nodes;
    }
    const counts = new Map<string, number>();
    for (const product of entries(dataset, 'product')) {
      for (const category of branch(text(product.data.categoryId))) {
        counts.set(category.id, (counts.get(category.id) ?? 0) + 1);
      }
    }
    return categories.map(category => {
      const version = records.get(category.id)?.updatedAt;
      const parentId = text(category.data.parentId);
      const parent = byId.get(parentId);
      const lineage = branch(category.id);
      const section = lineage.map(node => names.get(text(node.data.sectionId))).find(Boolean);
      const audit = category.data.audit as SiteSection['audit'];
      const status = lineage.some(node => node.data.published === false || Boolean((records.get(text(node.data.parentId))?.data as Entry['data'] | undefined)?.deleted)) ? 'Inactive' : 'Active';
      return { id: category.id, page: category, products: counts.get(category.id) ?? 0, updatedAt: version, version,
        values: [itemLabel(category), section ?? '', parent ? itemLabel(parent) : parentId && parentId !== '0' ? parentId : 'Self',
          '/categories/' + encodeURIComponent(category.id), status, audit?.createdBy ?? '', audit?.updatedBy ?? ''] };
    });
  }
  const records = new Map(dataset.records.filter(record => record.kind === 'page').map(record => [record.id, record]));
  return entries(dataset, 'page').flatMap(page => {
    const updatedAt = records.get(page.id)?.updatedAt;
    const path = text(page.data.path);
    const published = page.data.published !== false;
    if (mode === 'sections') return pageSections(page).map((section, index) => ({
      id: page.id + ':' + (section.id ?? index), page, index, sectionId: section.id, version: updatedAt, updatedAt: section.audit?.updatedAt,
      values: [section.title || section.slot || 'Section ' + (index + 1), section.seoTitle ?? '',
        !section.hidden && published ? 'Active' : 'Inactive', section.audit?.createdBy ?? '', section.audit?.updatedBy ?? ''],
    }));
    const audit = page.data.audit as { createdBy?: string; updatedBy?: string } | undefined;
    return [{
      id: page.id, page, updatedAt, version: updatedAt,
      values: [itemLabel(page) + ' · ' + path, text(page.data.seoTitle), page.template ? 'Built-in' : published ? 'Published' : 'Draft', audit?.createdBy ?? '', audit?.updatedBy ?? ''],
    }];
  });
}

async function saveEntry(page: Entry, data: Entry['data'], updatedAt?: string): Promise<Record> {
  const response = await fetch('/api/site-admin/' + page.kind + '/' + encodeURIComponent(page.id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, _expectedUpdatedAt: updatedAt ?? null }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.issues?.[0]?.message || result.error || 'Could not update entry.');
  return result;
}

export default function ContentDirectory({ mode }: { mode: Mode }) {
  const isPages = mode === 'pages';
  const isCategories = mode === 'categories';
  const isSections = mode === 'sections';
  const title = isPages ? 'Pages' : isCategories ? 'Categories' : 'Sections';
  const columns = isCategories ? ['Category', 'Section', 'Parent Category', 'Page URL', 'Status', 'Created By', 'Updated By']
    : [isPages ? 'Name' : 'Section Name', 'Meta Title', 'Status', 'Created By', 'Updated By'];
  const statusColumn = isCategories ? 4 : 2;
  const statuses = isPages ? ['Published', 'Draft', 'Built-in'] : ['Active', 'Inactive'];
  const { dataset, setDataset, error, retry } = useWebsiteData();
  const [filters, setFilters] = useState<string[]>([]);
  const [range, setRange] = useState('');
  const [size, setSize] = useState(10);
  const [pageNumber, setPageNumber] = useState(0);
  const [sort, setSort] = useState({ column: 0, ascending: true });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failures, setFailures] = useState<string[]>([]);
  const [parent, setParent] = useState('');

  const pages = isSections && dataset ? entries(dataset, 'page') : [];
  const parentPage = pages.find(page => page.id === parent);
  const rows = dataset ? directoryRows(dataset, mode) : [];
  const cutoff = range && new Date().getTime() - Number(range) * 86400000;
  const filtered = rows.filter(row =>
    (!cutoff || (row.updatedAt && Date.parse(row.updatedAt) >= cutoff)) &&
    columns.every((_, index) => !filters[index] || (index === statusColumn
      ? row.values[index] === filters[index]
      : row.values[index].toLowerCase().includes(filters[index].trim().toLowerCase()))),
  ).sort((a, b) => a.values[sort.column].localeCompare(b.values[sort.column], undefined, { numeric: true }) * (sort.ascending ? 1 : -1));
  const pageCount = Math.max(1, Math.ceil(filtered.length / size));
  const currentPage = Math.min(pageNumber, pageCount - 1);
  const visible = filtered.slice(currentPage * size, (currentPage + 1) * size);
  const eligible = (row: Row) => (isCategories || Boolean(row.version)) && !row.page.template;
  const selectable = visible.filter(eligible);
  const allChecked = selectable.length > 0 && selectable.every(row => selected.has(row.id));
  const chosen = filtered.filter(row => eligible(row) && selected.has(row.id));

  function selectRows(targets: Row[], check: boolean) {
    setSelected(current => {
      const next = new Set(current);
      for (const row of targets) {
        if (check) next.add(row.id);
        else next.delete(row.id);
      }
      return next;
    });
  }

  function updateFilter(index: number, value: string) {
    setFilters(current => Object.assign([...current], { [index]: value }));
    setPageNumber(0);
    setSelected(new Set());
  }

  async function applyBulk() {
    if (!dataset || busy || !bulk || !chosen.length) return;
    setBusy(true);
    setMessage('');
    setFailures([]);
    const grouped = new Map<string, Row[]>();
    for (const row of chosen) grouped.set(row.page.id, [...(grouped.get(row.page.id) ?? []), row]);
    const saved = new Map<string, Record>();
    const failed: string[] = [];
    for (const [id, group] of grouped) {
      const [{ page, version }] = group;
      const positions = new Set(group.map(row => row.index));
      const changes = !isSections ? { published: bulk === 'publish' } : {
        sections: pageSections(page).map((section, index) => positions.has(index) ? { ...section, hidden: bulk === 'hide' } : section),
      };
      try {
        saved.set(id, await saveEntry(page, { ...page.data, ...changes }, version));
      } catch (cause) {
        failed.push(itemLabel(page) + ' — ' + (cause instanceof Error ? cause.message : 'Update failed.'));
      }
    }

    setDataset({ ...dataset, records: [...dataset.records.filter(record => record.kind !== (isCategories ? 'category' : 'page') || !saved.has(record.id)), ...saved.values()] });
    if (isCategories && saved.size) window.dispatchEvent(new Event('labo-catalog-updated'));
    selectRows(chosen.filter(row => saved.has(row.page.id)), false);
    const updatedCount = chosen.filter(row => saved.has(row.page.id)).length;
    setMessage(updatedCount ? 'Updated ' + updatedCount + (updatedCount === 1 ? ' entry.' : ' entries.') : '');
    setFailures(failed);
    setBusy(false);
  }

  function exportRows() {
    downloadWorkbook([{ name: title, rows: [[...columns, ...(isCategories ? ['Products'] : []), 'Last Updated'],
      ...filtered.map(row => [...row.values, ...(isCategories ? [String(row.products ?? 0)] : []), row.updatedAt ?? ''])] }], mode);
  }

  return <section className={'ad-directory' + (isCategories ? ' ad-category-directory' : '')}>
    <h1>{title}</h1>
    <div className="ad-directory-card">
      <fieldset className="ad-directory-controls" disabled={busy}>
        <div className="ad-directory-toolbar">
          <div>
            {isPages ? <Link href="/admin/website?create=1" className="ad-directory-primary"><Icon name="plus" /> Add Page</Link> : isCategories
              ? <Link href="/admin/categories?create=1" className="ad-directory-primary"><Icon name="plus" /> Add Category</Link> : <>
              <select aria-label="Page for new section" value={parent} onChange={event => setParent(event.target.value)} disabled={!dataset}>
                <option value="">Select a page</option>
                {pages.map(entry => <option key={entry.id} value={entry.id} disabled={pageSections(entry).length >= 40}>{itemLabel(entry)}</option>)}
              </select>
              {parentPage && <Link href={pageUrl(parentPage.id) + '&addSection=1'} className="ad-directory-primary"><Icon name="plus" /> Add Section</Link>}
            </>}
            <select aria-label="Bulk action" value={bulk} disabled={!chosen.length} onChange={event => setBulk(event.target.value)}>
              <option value="">Bulk Action</option>
              {isSections ? <><option value="show">Show sections</option><option value="hide">Hide sections</option></> :
                <><option value="publish">{isCategories ? 'Activate' : 'Publish'}</option><option value="draft">{isCategories ? 'Deactivate' : 'Move to draft'}</option></>}
            </select>
            {bulk && chosen.length > 0 && <button type="button" className="ad-directory-primary" onClick={applyBulk}>Apply ({chosen.length})</button>}
          </div>
          <select aria-label={title + ' update date range'} value={range} onChange={event => {
            setRange(event.target.value); setPageNumber(0); setSelected(new Set());
          }}>
            <option value="">Select Date Range</option><option value="7">Updated in last 7 days</option>
            <option value="30">Updated in last 30 days</option><option value="90">Updated in last 90 days</option>
          </select>
        </div>
        <div className="ad-directory-toolbar">
          <label>Show <select value={size} onChange={event => { setSize(Number(event.target.value)); setPageNumber(0); }}>
            {[10, 25, 50, 100].map(value => <option key={value}>{value}</option>)}
          </select> entries</label>
          <button type="button" className="ad-directory-secondary" onClick={exportRows} disabled={!dataset}>Export to Excel</button>
        </div>
      </fieldset>
      {busy && <p role="status">Applying changes…</p>}
      {message && <p role="status">{message}</p>}
      {failures.length > 0 && <div className="ad-warning" role="alert"><ul>{failures.map(failure => <li key={failure}>{failure}</li>)}</ul><button type="button" className="ad-btn secondary" onClick={() => { setSelected(new Set()); setFailures([]); retry(); }}>Refresh list</button></div>}
      {error ? <p role="alert">Website data could not be loaded. <button type="button" className="ad-btn secondary" onClick={retry}>Try again</button></p> :
        !dataset ? <p role="status">Loading {mode}…</p> : <>
          <div className="ad-directory-scroll" tabIndex={0} role="region" aria-label={title + ' table'}>
            <table>
              <thead>
                <tr><th scope="col">#</th>{columns.map((column, index) => <th scope="col" key={column} aria-sort={sort.column === index ? sort.ascending ? 'ascending' : 'descending' : undefined}>
                  <button type="button" onClick={() => { setSort({ column: index, ascending: sort.column !== index || !sort.ascending }); setPageNumber(0); }}>
                    {column} <span aria-hidden="true">{sort.column === index ? sort.ascending ? '↑' : '↓' : '↕'}</span>
                  </button>
                </th>)}{isPages && <th scope="col">Actions</th>}</tr>
                <tr><td><label><input type="checkbox" aria-label="Select all editable rows on this page" checked={allChecked} disabled={busy || !selectable.length} onChange={event => selectRows(selectable, event.target.checked)} /> All</label></td>
                  {columns.map((column, index) => <td key={column}>{index === statusColumn ? <select aria-label="Filter by status" value={filters[index] ?? ''} onChange={event => updateFilter(index, event.target.value)}>
                    <option value="">Status</option>{statuses.map(status => <option key={status}>{status}</option>)}
                  </select> : <input type="search" aria-label={'Filter by ' + column} placeholder={index === 0 && isSections ? 'Search Section' : 'Search ' + column} value={filters[index] ?? ''} onChange={event => updateFilter(index, event.target.value)} />}</td>)}{isPages && <td />}
                </tr>
              </thead>
              <tbody>
                {visible.map((row, index) => <tr key={row.id}>
                  <td><label><input type="checkbox" aria-label={'Select ' + row.values[0]} disabled={busy || !eligible(row)} checked={selected.has(row.id)} onChange={event => selectRows([row], event.target.checked)} /> {currentPage * size + index + 1}</label></td>
                  {row.values.map((value, i) => <td key={columns[i]}>
                    {i === 0 ? <>
                      <Link href={isCategories ? '/admin/categories?entry=' + encodeURIComponent(row.id) : pageUrl(row.page.id, row.sectionId ?? row.index)}>{value}</Link>
                      {isCategories && <small>Products: {row.products}</small>}
                    </> : i === 3 && isCategories && row.values[statusColumn] === 'Active' ? <Link href={value}>{value}</Link> : value || '—'}
                  </td>)}
                  {isPages && <td><Link href={pageUrl(row.page.id)}>Edit<span className="ad-directory-visually-hidden"> {row.values[0]}</span></Link>
                    {row.updatedAt && <small>Updated {dateFormat.format(new Date(row.updatedAt))}</small>}
                  </td>}
                </tr>)}
                {!visible.length && <tr><td colSpan={columns.length + (isPages ? 2 : 1)}>{rows.length ? 'No matching ' + mode + '.' : 'No managed ' + mode + ' yet.'}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="ad-directory-pagination">
            <span>{filtered.length ? 'Showing ' + (currentPage * size + 1) + ' to ' + Math.min((currentPage + 1) * size, filtered.length) + ' of ' + filtered.length + ' entries' : '0 entries'}</span>
            <nav aria-label={title + ' pagination'}>
              <button type="button" disabled={!currentPage} onClick={() => setPageNumber(currentPage - 1)}>Previous</button>
              {Array.from({ length: pageCount }, (_, index) => index)
                .filter(index => index === 0 || index === pageCount - 1 || Math.abs(index - currentPage) <= 1)
                .map(index => <button type="button" key={index} aria-current={currentPage === index ? 'page' : undefined} onClick={() => setPageNumber(index)}>{index + 1}</button>)}
              <button type="button" disabled={currentPage + 1 >= pageCount} onClick={() => setPageNumber(currentPage + 1)}>Next</button>
            </nav>
          </div>
        </>}
    </div>
  </section>;
}
