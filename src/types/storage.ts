import type { SupportedLanguageCode } from './movie';

export type WatchStatus = 'plan_to_watch' | 'watching' | 'watched';

export type ThemeMode = 'dark' | 'light';

export interface WatchlistEntry {
  movieId: number;
  title: string;
  originalTitle?: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string;
  originalLanguage: string;
  voteAverage: number;
  genreIds: number[];
  runtime?: number | null;
  status: WatchStatus;
  isFavourite: boolean;
  addedAt: string;
  updatedAt: string;
}

export interface DiaryEntry {
  id: string;
  movieId: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string;
  originalLanguage: string;
  genreIds: number[];
  runtime: number | null;
  watchedDate: string; // YYYY-MM-DD
  personalRating: number; // 1 to 10
  reviewText: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalReview {
  movieId: number;
  rating: number;
  reviewText: string;
  updatedAt: string;
}

export type QuizModeId = 'poster' | 'emoji' | 'actor' | 'trivia';

export interface QuizHighScore {
  mode: QuizModeId;
  bestScore: number;
  totalQuestions: number;
  accuracyPercent: number;
  lastPlayedAt: string;
}

export interface UserPreferences {
  preferredLanguages: SupportedLanguageCode[];
  preferredGenres: number[];
  watchRegion: string;
  showInrConversionNote: boolean;
}

export interface CineScopeStorageV1 {
  version: 1;
  theme: ThemeMode;
  watchlist: WatchlistEntry[];
  diary: DiaryEntry[];
  personalReviews: Record<number, PersonalReview>;
  blockedMovieIds: number[];
  preferences: UserPreferences;
  quizHighScores: Record<QuizModeId, QuizHighScore>;
}

