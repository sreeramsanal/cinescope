import { useCallback } from 'react';
import { useAppContext } from '../context/PreferencesContext';
import { isMovieBlockedById, isMovieSafe } from '../services/contentFilter';
import { updateStorageState } from '../services/storageService';
import type { MovieDetails, MovieSummary } from '../types/movie';
import type { WatchlistEntry, WatchStatus } from '../types/storage';

type WatchlistableMovie = MovieSummary | MovieDetails;

function toWatchlistEntry(
  movie: WatchlistableMovie,
  status: WatchStatus,
  isFavourite: boolean
): WatchlistEntry {
  const now = new Date().toISOString();
  const genreIds =
    'genre_ids' in movie && Array.isArray(movie.genre_ids)
      ? movie.genre_ids
      : 'genres' in movie && Array.isArray(movie.genres)
        ? movie.genres.map((g) => g.id)
        : [];
  const runtime = 'runtime' in movie ? movie.runtime : null;

  return {
    movieId: movie.id,
    title: movie.title,
    originalTitle: movie.original_title,
    posterPath: movie.poster_path,
    backdropPath: movie.backdrop_path,
    releaseDate: movie.release_date ?? '',
    originalLanguage: movie.original_language ?? 'en',
    voteAverage: movie.vote_average ?? 0,
    genreIds,
    runtime,
    status,
    isFavourite,
    addedAt: now,
    updatedAt: now,
  };
}

export function useWatchlist() {
  const { storage, blockedIdsSet, pushToast } = useAppContext();
  const watchlist = storage.watchlist;

  const getEntry = useCallback(
    (movieId: number): WatchlistEntry | undefined =>
      watchlist.find((item) => item.movieId === movieId),
    [watchlist]
  );

  const isInWatchlist = useCallback(
    (movieId: number): boolean => watchlist.some((item) => item.movieId === movieId),
    [watchlist]
  );

  const addToWatchlist = useCallback(
    (
      movie: WatchlistableMovie,
      status: WatchStatus = 'plan_to_watch',
      isFavourite = false
    ): boolean => {
      if (!isMovieSafe(movie, blockedIdsSet) || isMovieBlockedById(movie.id, blockedIdsSet)) {
        pushToast('Blocked or restricted titles cannot be added to your Watchlist.', 'error');
        return false;
      }

      const existing = watchlist.find((w) => w.movieId === movie.id);
      if (existing) {
        updateStorageState((prev) => ({
          ...prev,
          watchlist: prev.watchlist.map((w) =>
            w.movieId === movie.id
              ? {
                  ...w,
                  status,
                  isFavourite: isFavourite || w.isFavourite,
                  updatedAt: new Date().toISOString(),
                }
              : w
          ),
        }));
        pushToast(`Updated "${movie.title}" in Watchlist.`, 'info');
        return true;
      }

      const newEntry = toWatchlistEntry(movie, status, isFavourite);
      updateStorageState((prev) => ({
        ...prev,
        watchlist: [newEntry, ...prev.watchlist],
      }));
      pushToast(`Added "${movie.title}" to Watchlist.`, 'success');
      return true;
    },
    [watchlist, blockedIdsSet, pushToast]
  );

  const removeFromWatchlist = useCallback(
    (movieId: number, title?: string) => {
      updateStorageState((prev) => ({
        ...prev,
        watchlist: prev.watchlist.filter((w) => w.movieId !== movieId),
      }));
      pushToast(
        title ? `Removed "${title}" from Watchlist.` : 'Removed from Watchlist.',
        'info'
      );
    },
    [pushToast]
  );

  const updateStatus = useCallback(
    (movieId: number, status: WatchStatus) => {
      updateStorageState((prev) => ({
        ...prev,
        watchlist: prev.watchlist.map((w) =>
          w.movieId === movieId
            ? { ...w, status, updatedAt: new Date().toISOString() }
            : w
        ),
      }));
    },
    []
  );

  const toggleFavourite = useCallback(
    (movie: WatchlistableMovie) => {
      if (!isMovieSafe(movie, blockedIdsSet) || isMovieBlockedById(movie.id, blockedIdsSet)) {
        pushToast('Blocked titles cannot be favourited.', 'error');
        return;
      }
      const existing = watchlist.find((w) => w.movieId === movie.id);
      if (!existing) {
        const entry = toWatchlistEntry(movie, 'plan_to_watch', true);
        updateStorageState((prev) => ({
          ...prev,
          watchlist: [entry, ...prev.watchlist],
        }));
        pushToast(`Marked "${movie.title}" as Favourite.`, 'success');
        return;
      }

      const nextFav = !existing.isFavourite;
      updateStorageState((prev) => ({
        ...prev,
        watchlist: prev.watchlist.map((w) =>
          w.movieId === movie.id
            ? { ...w, isFavourite: nextFav, updatedAt: new Date().toISOString() }
            : w
        ),
      }));
      pushToast(
        nextFav
          ? `Marked "${movie.title}" as Favourite.`
          : `Removed "${movie.title}" from Favourites.`,
        'info'
      );
    },
    [watchlist, blockedIdsSet, pushToast]
  );

  const toggleFavouriteById = useCallback((movieId: number) => {
    updateStorageState((prev) => ({
      ...prev,
      watchlist: prev.watchlist.map((w) =>
        w.movieId === movieId
          ? { ...w, isFavourite: !w.isFavourite, updatedAt: new Date().toISOString() }
          : w
      ),
    }));
  }, []);

  return {
    watchlist,
    getEntry,
    isInWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    updateStatus,
    toggleFavourite,
    toggleFavouriteById,
  };
}

