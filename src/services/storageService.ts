import type {
  CineScopeStorageV1,
  DiaryEntry,
  PersonalReview,
  QuizHighScore,
  QuizModeId,
  ThemeMode,
  UserPreferences,
  WatchlistEntry,
  WatchStatus,
} from '../types/storage';
import { isMovieBlockedById } from './contentFilter';

const STORAGE_KEY = 'cinescope_app_state_v1';
const CURRENT_VERSION = 1 as const;

const DEFAULT_QUIZ_SCORES: Record<QuizModeId, QuizHighScore> = {
  poster: { mode: 'poster', bestScore: 0, totalQuestions: 0, accuracyPercent: 0, lastPlayedAt: '' },
  emoji: { mode: 'emoji', bestScore: 0, totalQuestions: 0, accuracyPercent: 0, lastPlayedAt: '' },
  actor: { mode: 'actor', bestScore: 0, totalQuestions: 0, accuracyPercent: 0, lastPlayedAt: '' },
  trivia: { mode: 'trivia', bestScore: 0, totalQuestions: 0, accuracyPercent: 0, lastPlayedAt: '' },
};

const DEFAULT_PREFERENCES: UserPreferences = {
  preferredLanguages: ['ml', 'ta', 'te', 'hi', 'kn', 'en'],
  preferredGenres: [],
  watchRegion: 'IN',
  showInrConversionNote: false,
};

export function createDefaultStorageState(): CineScopeStorageV1 {
  return {
    version: CURRENT_VERSION,
    theme: 'dark',
    watchlist: [],
    diary: [],
    personalReviews: {},
    blockedMovieIds: [],
    preferences: { ...DEFAULT_PREFERENCES },
    quizHighScores: {
      poster: { ...DEFAULT_QUIZ_SCORES.poster },
      emoji: { ...DEFAULT_QUIZ_SCORES.emoji },
      actor: { ...DEFAULT_QUIZ_SCORES.actor },
      trivia: { ...DEFAULT_QUIZ_SCORES.trivia },
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeWatchlist(raw: unknown): WatchlistEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const result: WatchlistEntry[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;
    const movieId = typeof item.movieId === 'number' ? item.movieId : NaN;
    if (!Number.isInteger(movieId) || movieId <= 0 || seen.has(movieId)) continue;
    if (isMovieBlockedById(movieId)) continue;

    const status: WatchStatus =
      item.status === 'plan_to_watch' || item.status === 'watching' || item.status === 'watched'
        ? item.status
        : 'plan_to_watch';

    seen.add(movieId);
    result.push({
      movieId,
      title: typeof item.title === 'string' ? item.title : 'Untitled',
      originalTitle: typeof item.originalTitle === 'string' ? item.originalTitle : undefined,
      posterPath: typeof item.posterPath === 'string' ? item.posterPath : null,
      backdropPath: typeof item.backdropPath === 'string' ? item.backdropPath : null,
      releaseDate: typeof item.releaseDate === 'string' ? item.releaseDate : '',
      originalLanguage: typeof item.originalLanguage === 'string' ? item.originalLanguage : 'en',
      voteAverage: typeof item.voteAverage === 'number' ? item.voteAverage : 0,
      genreIds: Array.isArray(item.genreIds)
        ? item.genreIds.filter((g): g is number => typeof g === 'number')
        : [],
      runtime: typeof item.runtime === 'number' ? item.runtime : null,
      status,
      isFavourite: Boolean(item.isFavourite),
      addedAt: typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    });
  }

  return result;
}

function sanitizeDiary(raw: unknown): DiaryEntry[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const result: DiaryEntry[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = typeof item.id === 'string' ? item.id : '';
    const movieId = typeof item.movieId === 'number' ? item.movieId : NaN;
    if (!id || seenIds.has(id) || !Number.isInteger(movieId) || movieId <= 0) continue;
    if (isMovieBlockedById(movieId)) continue;

    seenIds.add(id);
    const rating =
      typeof item.personalRating === 'number' && Number.isFinite(item.personalRating)
        ? Math.min(10, Math.max(1, item.personalRating))
        : 7;

    result.push({
      id,
      movieId,
      title: typeof item.title === 'string' ? item.title : 'Untitled',
      posterPath: typeof item.posterPath === 'string' ? item.posterPath : null,
      backdropPath: typeof item.backdropPath === 'string' ? item.backdropPath : null,
      releaseDate: typeof item.releaseDate === 'string' ? item.releaseDate : '',
      originalLanguage: typeof item.originalLanguage === 'string' ? item.originalLanguage : 'en',
      genreIds: Array.isArray(item.genreIds)
        ? item.genreIds.filter((g): g is number => typeof g === 'number')
        : [],
      runtime: typeof item.runtime === 'number' ? item.runtime : null,
      watchedDate: typeof item.watchedDate === 'string' ? item.watchedDate : '',
      personalRating: rating,
      reviewText: typeof item.reviewText === 'string' ? item.reviewText : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    });
  }

  return result;
}

function sanitizePersonalReviews(raw: unknown): Record<number, PersonalReview> {
  if (!isRecord(raw)) return {};
  const result: Record<number, PersonalReview> = {};
  for (const [key, val] of Object.entries(raw)) {
    const movieId = Number(key);
    if (!Number.isInteger(movieId) || movieId <= 0 || !isRecord(val)) continue;
    const rating =
      typeof val.rating === 'number' && Number.isFinite(val.rating)
        ? Math.min(10, Math.max(1, val.rating))
        : 7;
    result[movieId] = {
      movieId,
      rating,
      reviewText: typeof val.reviewText === 'string' ? val.reviewText : '',
      updatedAt: typeof val.updatedAt === 'string' ? val.updatedAt : new Date().toISOString(),
    };
  }
  return result;
}

function sanitizeQuizScores(raw: unknown): Record<QuizModeId, QuizHighScore> {
  const base: Record<QuizModeId, QuizHighScore> = {
    poster: { ...DEFAULT_QUIZ_SCORES.poster },
    emoji: { ...DEFAULT_QUIZ_SCORES.emoji },
    actor: { ...DEFAULT_QUIZ_SCORES.actor },
    trivia: { ...DEFAULT_QUIZ_SCORES.trivia },
  };
  if (!isRecord(raw)) return base;

  const modes: QuizModeId[] = ['poster', 'emoji', 'actor', 'trivia'];
  for (const mode of modes) {
    const entry = raw[mode];
    if (!isRecord(entry)) continue;
    base[mode] = {
      mode,
      bestScore: typeof entry.bestScore === 'number' ? entry.bestScore : 0,
      totalQuestions: typeof entry.totalQuestions === 'number' ? entry.totalQuestions : 0,
      accuracyPercent: typeof entry.accuracyPercent === 'number' ? entry.accuracyPercent : 0,
      lastPlayedAt: typeof entry.lastPlayedAt === 'string' ? entry.lastPlayedAt : '',
    };
  }
  return base;
}

export function loadStorageState(): CineScopeStorageV1 {
  const fallback = createDefaultStorageState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) return fallback;

    const parsed: unknown = JSON.parse(rawText);
    if (!isRecord(parsed)) return fallback;

    const theme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark';
    const blockedMovieIds = Array.isArray(parsed.blockedMovieIds)
      ? Array.from(
          new Set(
            parsed.blockedMovieIds.filter(
              (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0
            )
          )
        )
      : [];

    const rawPrefs = isRecord(parsed.preferences) ? parsed.preferences : {};
    const validLangs = new Set(['ml', 'ta', 'te', 'hi', 'kn', 'en']);
    const preferredLanguages = Array.isArray(rawPrefs.preferredLanguages)
      ? rawPrefs.preferredLanguages.filter(
          (l): l is UserPreferences['preferredLanguages'][number] =>
            typeof l === 'string' && validLangs.has(l)
        )
      : DEFAULT_PREFERENCES.preferredLanguages;

    const preferredGenres = Array.isArray(rawPrefs.preferredGenres)
      ? rawPrefs.preferredGenres.filter((g): g is number => typeof g === 'number')
      : [];

    const preferences: UserPreferences = {
      preferredLanguages:
        preferredLanguages.length > 0
          ? preferredLanguages
          : DEFAULT_PREFERENCES.preferredLanguages,
      preferredGenres,
      watchRegion:
        typeof rawPrefs.watchRegion === 'string' && rawPrefs.watchRegion.length === 2
          ? rawPrefs.watchRegion.toUpperCase()
          : 'IN',
      showInrConversionNote: Boolean(rawPrefs.showInrConversionNote),
    };

    return {
      version: CURRENT_VERSION,
      theme,
      watchlist: sanitizeWatchlist(parsed.watchlist),
      diary: sanitizeDiary(parsed.diary),
      personalReviews: sanitizePersonalReviews(parsed.personalReviews),
      blockedMovieIds,
      preferences,
      quizHighScores: sanitizeQuizScores(parsed.quizHighScores),
    };
  } catch {
    return fallback;
  }
}

export function saveStorageState(state: CineScopeStorageV1): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const STORAGE_CHANGE_EVENT = 'cinescope:storage-updated';

export function updateStorageState(
  updater: (prev: CineScopeStorageV1) => CineScopeStorageV1
): CineScopeStorageV1 {
  const prev = loadStorageState();
  const next = updater(prev);
  saveStorageState(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORAGE_CHANGE_EVENT, { detail: next }));
  }
  return next;
}

