'use client';
import LoadingIndicator from './LoadingIndicator';
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Product } from './catalog';

type CatalogData = {
  products: Product[];
  categories: string[];
  categoryImages: Record<string, string>;
  categoryRecords: { id: string; parentId: string; name: string }[];
};
type State = CatalogData & { loading: boolean; error: string; reload: () => void };
const Context = createContext<State | null>(null);
const emptyCatalog: CatalogData = { products: [], categories: [], categoryImages: {}, categoryRecords: [] };
const initialCatalog = { ...emptyCatalog, loading: true, error: '' };
const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CatalogData>(emptyCatalog);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError('');
      try {
        const response = await fetch('/api/catalog', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Equipment is temporarily unavailable. Please try again.');
        const payload = await response.json();
        if (!Array.isArray(payload.products) || !Array.isArray(payload.categories)) throw new Error('Equipment could not be loaded.');
        if (!controller.signal.aborted) setData({ ...emptyCatalog, ...payload });
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Equipment could not be loaded.');
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void load();
    return () => controller.abort();
  }, [revision]);
  useEffect(() => {
    window.addEventListener('focus', reload);
    window.addEventListener('labo-catalog-updated', reload);
    return () => {
      window.removeEventListener('focus', reload);
      window.removeEventListener('labo-catalog-updated', reload);
    };
  }, [reload]);
  return <Context.Provider value={{ ...data, loading, error, reload }}>{children}</Context.Provider>;
}
export function useCatalog() {
  const state = useContext(Context);
  // The provider can finish fetching while a Suspense boundary is still hydrating.
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);
  if (!state) throw new Error('Catalog provider is missing');
  return hydrated ? state : { ...initialCatalog, reload: state.reload };
}
export function CatalogStatus() {
  const { products, loading, error, reload } = useCatalog();
  if (loading) return <LoadingIndicator label="Loading equipment…" />;
  if (error) return <div className="container section" role="alert"><p>{error}</p><button className="button" onClick={reload}>Try again</button></div>;
  return products.length ? null : <div className="container section" role="status">No equipment is currently available.</div>;
}
