import { useCallback, useEffect, useState } from 'react';
import { useAppContext } from '../context/PreferencesContext';
import { filterSafeMovies } from '../services/contentFilter';
import type { MovieSummary } from '../types/movie';

export function useAsyncMovies(
  fetcher: (signal: AbortSignal) => Promise<MovieSummary[]>,
  deps: readonly unknown[]
) {
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const { blockedIdsSet } = useAppContext();

  const retry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetcher(controller.signal)
      .then((items) => {
        setMovies(filterSafeMovies(items, blockedIdsSet));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to fetch movies.');
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, blockedIdsSet, retryTick]);

  return { movies, loading, error, retry };
}

