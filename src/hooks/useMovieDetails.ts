import { useCallback, useEffect, useState } from 'react';
import { getMovieDetailsFull } from '../api/movieApi';
import { useAppContext } from '../context/PreferencesContext';
import type { MovieDetails } from '../types/movie';

export function useMovieDetails(movieId: number | null) {
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const { blockedIdsSet } = useAppContext();

  const retry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!movieId || !Number.isInteger(movieId) || movieId <= 0) {
      setMovie(null);
      setLoading(false);
      setError('Invalid movie identifier.');
      return;
    }

    if (blockedIdsSet.has(movieId)) {
      setMovie(null);
      setLoading(false);
      setError('This film is hidden by your content safety preferences.');
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getMovieDetailsFull(movieId, controller.signal)
      .then((data) => {
        setMovie(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load movie details.');
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [movieId, blockedIdsSet, retryTick]);

  return { movie, loading, error, retry };
}

