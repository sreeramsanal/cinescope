import type { MovieSummary } from '../types/movie';
import { filterSafeMovies } from './contentFilter';

/**
 * Picks unique movies for a carousel, prioritizing titles not already displayed
 * in earlier carousels on the same page, while falling back if the pool is small.
 */
export function selectDistinctMovies(
  candidates: readonly MovieSummary[],
  alreadyUsedIds: Set<number>,
  limit = 12,
  userBlockedIds?: ReadonlySet<number>
): MovieSummary[] {
  const safe = filterSafeMovies(candidates, userBlockedIds);
  const fresh: MovieSummary[] = [];
  const reused: MovieSummary[] = [];

  for (const movie of safe) {
    if (alreadyUsedIds.has(movie.id)) {
      reused.push(movie);
    } else {
      fresh.push(movie);
    }
  }

  const chosen = fresh.slice(0, limit);
  if (chosen.length < limit) {
    for (const fallbackMovie of reused) {
      if (chosen.length >= limit) break;
      chosen.push(fallbackMovie);
    }
  }

  for (const movie of chosen) {
    alreadyUsedIds.add(movie.id);
  }

  return chosen;
}

export interface MoodPreset {
  id: string;
  label: string;
  description: string;
  genreIds: number[];
  minRating: number;
  sortBy: 'vote_average.desc' | 'popularity.desc';
}

export const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'mind-bending',
    label: 'Mind-Bending',
    description: 'Labyrinthine mysteries, sci-fi puzzles & psychological twists',
    genreIds: [9648, 878, 53],
    minRating: 7.0,
    sortBy: 'vote_average.desc',
  },
  {
    id: 'adrenaline',
    label: 'Adrenaline & Grit',
    description: 'High-stakes action, neo-noir crime & kinetic thrillers',
    genreIds: [28, 80, 53],
    minRating: 6.5,
    sortBy: 'popularity.desc',
  },
  {
    id: 'soul-stirring',
    label: 'Soul-Stirring',
    description: 'Deeply human dramas, character studies & emotional resonance',
    genreIds: [18, 10749],
    minRating: 7.2,
    sortBy: 'vote_average.desc',
  },
  {
    id: 'haunting',
    label: 'Atmospheric & Eerie',
    description: 'Folklore horror, shadowy suspense & slow-burn dread',
    genreIds: [27, 9648],
    minRating: 6.4,
    sortBy: 'popularity.desc',
  },
  {
    id: 'lighthearted',
    label: 'Warm & Lighthearted',
    description: 'Witty comedies, family adventures & uplifting stories',
    genreIds: [35, 10751, 12],
    minRating: 6.5,
    sortBy: 'popularity.desc',
  },
  {
    id: 'epic',
    label: 'Epic Worldbuilding',
    description: 'Sweeping historical sagas, fantasy realms & grand spectacles',
    genreIds: [12, 14, 36],
    minRating: 7.0,
    sortBy: 'popularity.desc',
  },
];

export type ReleasePeriodPreset = 'all' | 'recent' | '2020s' | '2010s' | '2000s' | 'classics';

export function getReleaseDateRangeForPeriod(period: ReleasePeriodPreset): {
  gte?: string;
  lte?: string;
} {
  switch (period) {
    case 'recent':
      return { gte: '2023-01-01' };
    case '2020s':
      return { gte: '2020-01-01', lte: '2029-12-31' };
    case '2010s':
      return { gte: '2010-01-01', lte: '2019-12-31' };
    case '2000s':
      return { gte: '2000-01-01', lte: '2009-12-31' };
    case 'classics':
      return { lte: '1999-12-31' };
    default:
      return {};
  }
}

