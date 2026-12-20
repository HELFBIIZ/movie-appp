'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { catalogUrl, type CatalogParams, type MovieCard } from '@/lib/catalog/query';

export { catalogUrl, type CatalogParams };

type Result = { key: string; items: MovieCard[]; total: number; error: boolean };

/**
 * Loads catalog cards page by page from /api/catalog. A changed query waits
 * `delay` ms (typing) and discards answers to queries that are no longer current.
 */
export function useCatalog(
  params: CatalogParams,
  {
    pageSize = 48,
    delay = 200,
    enabled = true,
    initial,
  }: {
    pageSize?: number;
    delay?: number;
    enabled?: boolean;
    /** First page rendered by the server for the same URL (skips one request). */
    initial?: { key: string; items: MovieCard[]; total: number };
  } = {},
) {
  const key = catalogUrl(params, 0, pageSize);
  const [result, setResult] = useState<Result>(
    initial ? { ...initial, error: false } : { key: '', items: [], total: 0, error: false },
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const current = useRef(key);
  const initialKey = useRef<string | null>(initial?.key ?? null);
  useEffect(() => {
    current.current = key;
    if (!enabled || initialKey.current === key) {
      initialKey.current = null;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(key, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.json() as Promise<{ items: MovieCard[]; total: number }>;
        })
        .then((data) => setResult({ key, items: data.items, total: data.total, error: false }))
        .catch((error: unknown) => {
          if ((error as Error)?.name !== 'AbortError')
            setResult({ key, items: [], total: 0, error: true });
        });
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, delay, enabled]);

  const loadMore = useCallback(() => {
    if (result.key !== key || loadingMore) return;
    setLoadingMore(true);
    fetch(catalogUrl(params, result.items.length, pageSize))
      .then((response) => response.json() as Promise<{ items: MovieCard[]; total: number }>)
      .then((data) => {
        if (current.current !== key) return;
        setResult((previous) => ({ ...previous, items: [...previous.items, ...data.items] }));
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [key, params, pageSize, result.key, result.items.length, loadingMore]);

  const fresh = result.key === key;
  return {
    items: fresh ? result.items : [],
    total: fresh ? result.total : 0,
    loading: enabled && !fresh,
    error: fresh && result.error,
    loadingMore,
    loadMore,
  };
}
