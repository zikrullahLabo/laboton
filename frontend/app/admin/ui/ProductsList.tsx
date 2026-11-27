'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { entries, itemLabel, type Dataset, type Entry } from './siteEntries';
import { readWebsiteData, useWebsiteData } from './useWebsiteData';
import { downloadWorkbook } from './seoWorkbook';
import { Photo } from './Shared';
import Icon from './Icon';

const columns = ['#', 'Product', 'Category', 'Price', 'Status', 'Created By', 'Updated By'];
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const dateLabel = (date = '') => date.slice(0, 16).replace('T', ' ');

function productRows(dataset: Dataset) {
  const categories = new Map(entries(dataset, 'category').map(category => [category.id, category]));
  const records = new Map(dataset.records.filter(record => record.kind === 'product').map(record => [record.id, record]));
  return entries(dataset, 'product').sort((a, b) => collator.compare(a.id, b.id)).map((entry, index) => {
    const category = categories.get(String(entry.data.categoryId));
    const updatedAt = records.get(entry.id)?.updatedAt;
    const audit = entry.data.audit as { createdBy?: string; updatedBy?: string; createdAt?: string } | undefined;
    const active = entry.data.published !== false;
    const values = [
      String(index + 1), itemLabel(entry), category ? itemLabel(category) : String(entry.data.category ?? ''),
      typeof entry.data.price === 'number' ? String(entry.data.price) : '', active ? 'Active' : 'Draft',
      [audit?.createdBy, dateLabel(audit?.createdAt)].filter(Boolean).join(' · '),
      [audit?.updatedBy, dateLabel(updatedAt)].filter(Boolean).join(' · '),
    ];
    return { entry, category, values, active, updatedAt };
  });
}

function Thumbnail({ entry }: { entry?: Entry }) {
  const image = entry?.data.imageUrl;
  return typeof image === 'string' && image
    ? <Photo key={image} className="products-thumbnail" src={image} alt="" />
    : <span className="products-thumbnail products-thumbnail-empty"><Icon name="box" /></span>;
}

export default function ProductsList() {
  const { dataset, setDataset, error, retry } = useWebsiteData();
  const rows = useMemo(() => dataset ? productRows(dataset) : [], [dataset]);
  const [filters, setFilters] = useState<Record<number, string>>({});
  const [sort, setSort] = useState({ column: 0, direction: 1 });
  const [size, setSize] = useState(10);
  const [page, setPage] = useState(1);
  const [range, setRange] = useState('');
  const [cutoff, setCutoff] = useState(0);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [bulkError, setBulkError] = useState('');

  const filtered = rows.filter(row => {
    if (cutoff && !(Date.parse(row.updatedAt ?? '') >= cutoff)) return false;
    if (range === 'custom' && (start || end)) {
      const day = row.updatedAt?.slice(0, 10);
      if (!day || (start && day < start) || (end && day > end)) return false;
    }
    return Object.entries(filters).every(([key, filter]) => {
      const column = Number(key);
      const value = column === 1 ? row.values[column] + ' ' + (row.entry.data.sku ?? '') : row.values[column];
      return !filter || (column === 4 ? value === filter : value.toLowerCase().includes(filter.trim().toLowerCase()));
    });
  }).sort((a, b) => sort.direction * (sort.column === 3
    ? Number(a.values[3]) - Number(b.values[3])
    : collator.compare(a.values[sort.column], b.values[sort.column])));
  const pageCount = Math.max(1, Math.ceil(filtered.length / size));
  const currentPage = Math.min(page, pageCount);
  const offset = (currentPage - 1) * size;
  const visible = filtered.slice(offset, offset + size);
  const allChecked = visible.length > 0 && visible.every(row => selected.has(row.entry.id));

  function select(ids: string[], checked: boolean) {
    setSelected(previous => {
      const next = new Set(previous);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function filter(column: number, value: string) {
    setFilters(previous => ({ ...previous, [column]: value }));
    setPage(1);
  }

  async function updateSelected(published: boolean) {
    const targets = rows.filter(row => selected.has(row.entry.id) && row.active !== published);
    setBusy(true);
    setNotice('');
    setBulkError('');
    const saved = new Map<string, Dataset['records'][number]>();
    const failed = new Set<string>();
    for (const row of targets) {
      try {
        const response = await fetch('/api/site-admin/product/' + encodeURIComponent(row.entry.id), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...row.entry.data, published, _expectedUpdatedAt: row.updatedAt ?? null }),
        });
        if (!response.ok) throw new Error('Update failed');
        saved.set(row.entry.id, await response.json());
      } catch {
        failed.add(row.entry.id);
      }
    }
    if (saved.size) {
      setDataset(previous => previous && ({
        ...previous, records: [...previous.records.filter(record => record.kind !== 'product' || !saved.has(record.id)), ...saved.values()],
      }));
      window.dispatchEvent(new Event('labo-catalog-updated'));
    }
    setSelected(failed);
    if (saved.size) setNotice('Updated ' + saved.size + ' product(s).');
    else if (!failed.size) setNotice('Selected products already have this status.');
    if (failed.size) {
      setBulkError(failed.size + ' product(s) could not be updated. Review the selection before retrying.');
      try {
        const current = await readWebsiteData();
        setDataset(current);
        setSelected(new Set(entries(current, 'product').map(entry => entry.id).filter(id => failed.has(id))));
      } catch { /* Keep the confirmed updates visible. */ }
    }
    setBusy(false);
  }

  return <section className="products-directory">
    <h1>Products List</h1>
    <div className="products-panel">
      <div className="products-grid">
        <div className="products-toolbar">
          <div className="products-actions">
            <Link href="/admin/products?add=1" className="products-button products-primary"><Icon name="plus" /> Add Products</Link>
            <select className="products-button" aria-label={'Bulk Action (' + selected.size + ' selected)'} value="" disabled={!selected.size || busy}
              onChange={event => void updateSelected(event.target.value === 'active')}>
              <option value="" disabled>Bulk Action{selected.size ? ' (' + selected.size + ')' : ''}</option>
              <option value="active">Set active</option><option value="draft">Move to draft</option>
            </select>
          </div>
          <div className="products-dates">
            <select aria-label="Select updated date range" value={range} onChange={event => {
              const value = event.target.value;
              setRange(value);
              setCutoff(value && value !== 'custom' ? Date.now() - Number(value) * 86_400_000 : 0);
              setPage(1);
            }}>
              <option value="">Select Date Range</option><option value="7">Updated in last 7 days</option>
              <option value="30">Updated in last 30 days</option><option value="custom">Custom updated dates</option>
            </select>
            {range === 'custom' && <>
              <input type="date" aria-label="Updated from" value={start} max={end || undefined} onChange={event => { setStart(event.target.value); setPage(1); }} />
              <input type="date" aria-label="Updated through" value={end} min={start || undefined} onChange={event => { setEnd(event.target.value); setPage(1); }} />
            </>}
          </div>
        </div>
        <div className="products-toolbar">
          <label>Show <select value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1); }}>
            {[10, 25, 50, 100].map(count => <option key={count}>{count}</option>)}
          </select> entries</label>
          <button className="products-button" disabled={!filtered.length} onClick={() => downloadWorkbook(
            [{ name: 'Products', rows: [columns, ...filtered.map(row => row.values)] }], 'products',
          )}>Export to Excel</button>
        </div>
        {busy && <p role="status">Updating selected products…</p>}
        {notice && <p role="status">{notice}</p>}
        {bulkError && <p role="alert">{bulkError}</p>}
        <div className="products-table-scroll" tabIndex={0} role="region" aria-label="Products table">
          <table className="products-table">
            <thead>
              <tr>{columns.map((label, column) => <th key={label} scope="col" aria-sort={sort.column === column ? sort.direction === 1 ? 'ascending' : 'descending' : 'none'}>
                <button onClick={() => { setSort({ column, direction: sort.column === column ? -sort.direction : 1 }); setPage(1); }}>
                  {label}<span aria-hidden="true">{sort.column === column ? sort.direction === 1 ? '↑' : '↓' : '↕'}</span>
                </button>
              </th>)}</tr>
              <tr>
                <td><label><input type="checkbox" aria-label="Select all products on this page" checked={allChecked} disabled={!visible.length || busy}
                  ref={input => { if (input) input.indeterminate = !allChecked && visible.some(row => selected.has(row.entry.id)); }}
                  onChange={event => select(visible.map(row => row.entry.id), event.target.checked)} /> All</label></td>
                {columns.slice(1).map((label, index) => <td key={label}>{index === 3
                  ? <select aria-label="Filter by status" value={filters[4] ?? ''} onChange={event => filter(4, event.target.value)}>
                    <option value="">Status</option><option>Active</option><option>Draft</option>
                  </select>
                  : <input type="search" aria-label={'Search ' + label} placeholder={'Search ' + label}
                    value={filters[index + 1] ?? ''} onChange={event => filter(index + 1, event.target.value)} />}
                </td>)}
              </tr>
            </thead>
            <tbody>
              {visible.map(({ entry, category, values }) => <tr key={entry.id}>
                <td><label><input type="checkbox" aria-label={'Select ' + values[1]} checked={selected.has(entry.id)} disabled={busy}
                  onChange={event => select([entry.id], event.target.checked)} /> {values[0]}</label></td>
                <td><Link className="products-item" href={'/admin/products?entry=' + encodeURIComponent(entry.id)}><Thumbnail entry={entry} />{values[1]}</Link></td>
                <td><span className="products-item"><Thumbnail entry={category} />{values[2]}</span></td>
                {values.slice(3).map((value, index) => <td key={index}>{value}</td>)}
              </tr>)}
              {!visible.length && <tr><td colSpan={columns.length}>
                {error ? <><span role="alert">Products could not be loaded.</span> <button className="products-button" onClick={retry}>Try again</button></>
                  : <span role="status">{dataset ? 'No products match your filters.' : 'Loading products…'}</span>}
              </td></tr>}
            </tbody>
          </table>
        </div>
        <div className="products-toolbar products-pagination">
          <span>Showing {filtered.length ? offset + 1 : 0}–{Math.min(offset + size, filtered.length)} of {filtered.length} entries</span>
          <div className="products-actions">
            <button className="products-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span>{currentPage} / {pageCount}</span>
            <button className="products-button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
