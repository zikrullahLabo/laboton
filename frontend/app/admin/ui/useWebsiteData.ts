'use client';

import { useEffect, useState } from 'react';
import type { Dataset } from './siteEntries';

export async function readWebsiteData(signal?: AbortSignal): Promise<Dataset> {
  const response = await fetch('/api/site-admin', { cache: 'no-store', signal });
  if (!response.ok) throw new Error('Website data could not be loaded.');
  return response.json();
}

export function useWebsiteData() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    readWebsiteData(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setDataset(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);

  return { dataset, setDataset, error, retry: () => { setError(false); setAttempt(value => value + 1); } };
}
