import { useCallback } from 'react';
import { useAppContext } from '../context/PreferencesContext';
import { isMovieBlockedById, isMovieSafe } from '../services/contentFilter';
import { updateStorageState } from '../services/storageService';
import type { MovieDetails, MovieSummary } from '../types/movie';
import type { DiaryEntry, PersonalReview } from '../types/storage';
import { getTodayIsoDate } from '../utils/date';

type LoggableMovie = MovieSummary | MovieDetails;

export function useMovieDiary() {
  const { storage, blockedIdsSet, pushToast } = useAppContext();

  const addDiaryEntry = useCallback(
    (
      movie: LoggableMovie,
      input: {
        watchedDate?: string;
        personalRating: number;
        reviewText?: string;
      }
    ): DiaryEntry | null => {
      if (!isMovieSafe(movie, blockedIdsSet) || isMovieBlockedById(movie.id, blockedIdsSet)) {
        pushToast('Blocked or restricted titles cannot be logged.', 'error');
        return null;
      }

      const now = new Date().toISOString();
      const genreIds =
        'genre_ids' in movie && Array.isArray(movie.genre_ids)
          ? movie.genre_ids
          : 'genres' in movie && Array.isArray(movie.genres)
            ? movie.genres.map((g) => g.id)
            : [];
      const runtime = 'runtime' in movie ? movie.runtime : null;

      const entry: DiaryEntry = {
        id: `diary-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        movieId: movie.id,
        title: movie.title,
        posterPath: movie.poster_path,
        backdropPath: movie.backdrop_path,
        releaseDate: movie.release_date ?? '',
        originalLanguage: movie.original_language ?? 'en',
        genreIds,
        runtime,
        watchedDate: input.watchedDate || getTodayIsoDate(),
        personalRating: Math.min(10, Math.max(1, input.personalRating)),
        reviewText: (input.reviewText ?? '').trim(),
        createdAt: now,
        updatedAt: now,
      };

      updateStorageState((prev) => {
        const existingWatch = prev.watchlist.find((w) => w.movieId === movie.id);
        const updatedWatchlist = existingWatch
          ? prev.watchlist.map((w) =>
              w.movieId === movie.id
                ? { ...w, status: 'watched' as const, updatedAt: now }
                : w
            )
          : [
              {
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
                status: 'watched' as const,
                isFavourite: false,
                addedAt: now,
                updatedAt: now,
              },
              ...prev.watchlist,
            ];

        return {
          ...prev,
          diary: [entry, ...prev.diary],
          watchlist: updatedWatchlist,
        };
      });

      pushToast(`Logged "${movie.title}" to your Movie Diary.`, 'success');
      return entry;
    },
    [blockedIdsSet, pushToast]
  );

  const updateDiaryEntry = useCallback(
    (
      entryId: string,
      patch: Partial<Pick<DiaryEntry, 'watchedDate' | 'personalRating' | 'reviewText'>>
    ) => {
      updateStorageState((prev) => ({
        ...prev,
        diary: prev.diary.map((entry) =>
          entry.id === entryId
            ? {
                ...entry,
                ...patch,
                personalRating:
                  patch.personalRating !== undefined
                    ? Math.min(10, Math.max(1, patch.personalRating))
                    : entry.personalRating,
                updatedAt: new Date().toISOString(),
              }
            : entry
        ),
      }));
      pushToast('Diary entry updated.', 'success');
    },
    [pushToast]
  );

  const deleteDiaryEntry = useCallback(
    (entryId: string) => {
      updateStorageState((prev) => ({
        ...prev,
        diary: prev.diary.filter((entry) => entry.id !== entryId),
      }));
      pushToast('Diary entry deleted.', 'info');
    },
    [pushToast]
  );

  const savePersonalReview = useCallback(
    (movieId: number, rating: number, reviewText: string) => {
      const review: PersonalReview = {
        movieId,
        rating: Math.min(10, Math.max(1, rating)),
        reviewText: reviewText.trim(),
        updatedAt: new Date().toISOString(),
      };
      updateStorageState((prev) => ({
        ...prev,
        personalReviews: {
          ...prev.personalReviews,
          [movieId]: review,
        },
      }));
      pushToast('Your personal rating & review has been saved locally.', 'success');
    },
    [pushToast]
  );

  const getPersonalReview = useCallback(
    (movieId: number): PersonalReview | undefined => storage.personalReviews[movieId],
    [storage.personalReviews]
  );

  return {
    diary: storage.diary,
    personalReviews: storage.personalReviews,
    addDiaryEntry,
    updateDiaryEntry,
    deleteDiaryEntry,
    savePersonalReview,
    getPersonalReview,
  };
}

