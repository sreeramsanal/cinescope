import type { IndianLanguageCode, SupportedLanguageCode } from '../types/movie';

export const LANGUAGE_META: Record<
  SupportedLanguageCode,
  { label: string; industry: string; badge: string }
> = {
  ml: { label: 'Malayalam', industry: 'Mollywood', badge: 'ML' },
  ta: { label: 'Tamil', industry: 'Kollywood', badge: 'TA' },
  te: { label: 'Telugu', industry: 'Tollywood', badge: 'TE' },
  hi: { label: 'Hindi', industry: 'Bollywood', badge: 'HI' },
  kn: { label: 'Kannada', industry: 'Sandalwood', badge: 'KN' },
  en: { label: 'English', industry: 'Hollywood', badge: 'EN' },
};

export const INDIAN_LANGUAGES: { code: IndianLanguageCode; label: string; industry: string }[] = [
  { code: 'ml', label: 'Malayalam', industry: 'Mollywood' },
  { code: 'ta', label: 'Tamil', industry: 'Kollywood' },
  { code: 'te', label: 'Telugu', industry: 'Tollywood' },
  { code: 'hi', label: 'Hindi', industry: 'Bollywood' },
  { code: 'kn', label: 'Kannada', industry: 'Sandalwood' },
];

export const ALL_SUPPORTED_LANGUAGES: { code: SupportedLanguageCode; label: string; industry: string }[] = [
  ...INDIAN_LANGUAGES,
  { code: 'en', label: 'English', industry: 'Hollywood' },
];

const EXTRA_LANGUAGE_NAMES: Record<string, string> = {
  ja: 'Japanese',
  ko: 'Korean',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  zh: 'Chinese',
  pa: 'Punjabi',
  bn: 'Bengali',
  mr: 'Marathi',
  gu: 'Gujarati',
};

export function getLanguageLabel(code?: string | null): string {
  if (!code) return 'Unknown';
  const normalized = code.toLowerCase();
  if (normalized in LANGUAGE_META) {
    return LANGUAGE_META[normalized as SupportedLanguageCode].label;
  }
  return EXTRA_LANGUAGE_NAMES[normalized] ?? normalized.toUpperCase();
}

export function getLanguageIndustryLabel(code?: string | null): string {
  if (!code) return 'Cinema';
  const normalized = code.toLowerCase();
  if (normalized in LANGUAGE_META) {
    const meta = LANGUAGE_META[normalized as SupportedLanguageCode];
    return `${meta.label}`;
  }
  return getLanguageLabel(code);
}

export function formatVoteCount(count?: number | null): string {
  if (!count || count <= 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(count);
}

export function formatRating(rating?: number | null): string {
  if (typeof rating !== 'number' || Number.isNaN(rating) || rating <= 0) return 'NR';
  return rating.toFixed(1);
}

export const TMDB_GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

export function getGenreNames(genreIds?: number[], limit = 2): string[] {
  if (!genreIds || genreIds.length === 0) return [];
  return genreIds
    .map((id) => TMDB_GENRE_MAP[id])
    .filter((name): name is string => Boolean(name))
    .slice(0, limit);
}

export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/';

export type PosterSize = 'w185' | 'w342' | 'w500' | 'w780' | 'original';
export type BackdropSize = 'w300' | 'w780' | 'w1280' | 'original';
export type ProfileSize = 'w185' | 'h632' | 'original';

export function getPosterUrl(path: string | null | undefined, size: PosterSize = 'w500'): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}${size}${path}`;
}

export function getBackdropUrl(path: string | null | undefined, size: BackdropSize = 'w1280'): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}${size}${path}`;
}

export function getProfileUrl(path: string | null | undefined, size: ProfileSize = 'w185'): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}${size}${path}`;
}

