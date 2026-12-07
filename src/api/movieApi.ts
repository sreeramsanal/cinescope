import { tmdbGet } from './tmdbClient';
import {
  filterSafeMovies,
  isMovieSafe,
  PROHIBITED_TMDB_KEYWORD_IDS,
} from '../services/contentFilter';
import type {
  DiscoverFilters,
  ExternalIds,
  Genre,
  KeywordItem,
  MovieCredits,
  MovieDetails,
  MovieImage,
  MovieReview,
  MovieSummary,
  MovieVideo,
  PaginatedResponse,
  WatchProvidersResponse,
} from '../types/movie';

const WITHOUT_KEYWORDS_PARAM = PROHIBITED_TMDB_KEYWORD_IDS.join('|');
const KEYWORD_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const movieKeywordsCache = new Map<number, KeywordItem[]>();

export async function getMovieKeywords(
  movieId: number,
  signal?: AbortSignal
): Promise<KeywordItem[]> {
  const cached = movieKeywordsCache.get(movieId);
  if (cached) return cached;

  const res = await tmdbGet<{ id?: number; keywords?: KeywordItem[] }>(
    `/movie/${movieId}/keywords`,
    {
      signal,
      ttlMs: KEYWORD_CACHE_TTL_MS,
    }
  );
  const items = Array.isArray(res.keywords) ? res.keywords : [];
  movieKeywordsCache.set(movieId, items);
  return items;
}

/**
 * Ensures every movie returned to any list/carousel/search/picker/quiz
 * passes the same keyword-aware safety check used on Movie Details BEFORE rendering.
 */
async function filterSafeMoviesWithKeywords(
  movies: readonly MovieSummary[],
  signal?: AbortSignal
): Promise<MovieSummary[]> {
  const preliminary = filterSafeMovies(movies);
  if (preliminary.length === 0) return [];

  const concurrency = 6;
  const results: (MovieSummary | null)[] = new Array(preliminary.length).fill(null);
  let cursor = 0;

  const worker = async () => {
    while (cursor < preliminary.length) {
      if (signal?.aborted) return;
      const idx = cursor++;
      const movie = preliminary[idx]!;
      try {
        const keywords = await getMovieKeywords(movie.id, signal);
        if (isMovieSafe({ ...movie, keywords })) {
          results[idx] = movie;
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        // Fail-safe: if a low-vote/unverified movie cannot have its keywords
        // assessed, exclude it rather than risking questionable content.
        if ((movie.vote_count ?? 0) >= 20 && isMovieSafe(movie)) {
          results[idx] = movie;
        }
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, preliminary.length) }, () => worker())
  );

  return results.filter((m): m is MovieSummary => m !== null);
}

async function filterPaginatedMovies(
  res: PaginatedResponse<MovieSummary>,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const safeResults = await filterSafeMoviesWithKeywords(res.results, signal);
  return {
    ...res,
    results: safeResults,
  };
}

export async function getTrendingMovies(
  timeWindow: 'day' | 'week' = 'week',
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>(
    `/trending/movie/${timeWindow}`,
    {
      params: { page, language: 'en-US' },
      signal,
    }
  );
  return filterPaginatedMovies(res, signal);
}

export async function getPopularMovies(
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>('/movie/popular', {
    params: { page, language: 'en-US' },
    signal,
  });
  return filterPaginatedMovies(res, signal);
}

export async function getTopRatedMovies(
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>('/movie/top_rated', {
    params: { page, language: 'en-US' },
    signal,
  });
  return filterPaginatedMovies(res, signal);
}

export async function getUpcomingMovies(
  page = 1,
  region?: string,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>('/movie/upcoming', {
    params: { page, language: 'en-US', region },
    signal,
  });
  return filterPaginatedMovies(res, signal);
}

export async function getNowPlayingMovies(
  page = 1,
  region?: string,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>('/movie/now_playing', {
    params: { page, language: 'en-US', region },
    signal,
  });
  return filterPaginatedMovies(res, signal);
}

export async function searchMovies(
  query: string,
  page = 1,
  year?: number,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 };
  }
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>('/search/movie', {
    params: {
      query: trimmed,
      include_adult: false,
      page,
      primary_release_year: year,
      language: 'en-US',
    },
    signal,
    ttlMs: 2 * 60 * 1000,
    abortable: true,
  });
  return filterPaginatedMovies(res, signal);
}

export async function discoverMovies(
  filters: DiscoverFilters,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>('/discover/movie', {
    params: {
      include_adult: false,
      include_video: false,
      language: 'en-US',
      page: filters.page ?? 1,
      sort_by: filters.sort_by ?? 'popularity.desc',
      with_original_language: filters.with_original_language,
      with_origin_country: filters.origin_country,
      with_genres: filters.with_genres,
      without_keywords: WITHOUT_KEYWORDS_PARAM,
      primary_release_year: filters.primary_release_year,
      'primary_release_date.gte': filters.release_date_gte,
      'primary_release_date.lte': filters.release_date_lte,
      'vote_average.gte': filters.vote_average_gte,
      'vote_count.gte': filters.vote_count_gte,
    },
    signal,
  });
  return {
    ...res,
    results: filterSafeMovies(res.results),
  };
}

export async function getMovieGenres(signal?: AbortSignal): Promise<Genre[]> {
  const res = await tmdbGet<{ genres: Genre[] }>('/genre/movie/list', {
    params: { language: 'en-US' },
    signal,
    ttlMs: 60 * 60 * 1000,
  });
  return res.genres;
}

export async function getMovieDetailsFull(
  movieId: number,
  signal?: AbortSignal
): Promise<MovieDetails> {
  const details = await tmdbGet<MovieDetails>(`/movie/${movieId}`, {
    params: {
      language: 'en-US',
      append_to_response:
        'credits,videos,images,reviews,similar,recommendations,watch/providers,external_ids,keywords',
      include_image_language: 'en,ml,ta,te,hi,kn,null',
    },
    signal,
  });

  if (details.keywords?.keywords) {
    movieKeywordsCache.set(movieId, details.keywords.keywords);
  }

  if (!isMovieSafe(details)) {
    throw new Error('This film is restricted by CineScope content safety policies.');
  }

  const [safeSimilar, safeRecommended] = await Promise.all([
    details.similar
      ? filterSafeMoviesWithKeywords(details.similar.results, signal)
      : Promise.resolve(undefined),
    details.recommendations
      ? filterSafeMoviesWithKeywords(details.recommendations.results, signal)
      : Promise.resolve(undefined),
  ]);

  return {
    ...details,
    similar: safeSimilar ? { results: safeSimilar } : undefined,
    recommendations: safeRecommended ? { results: safeRecommended } : undefined,
  };
}

export async function getMovieCredits(
  movieId: number,
  signal?: AbortSignal
): Promise<MovieCredits> {
  return tmdbGet<MovieCredits>(`/movie/${movieId}/credits`, { signal });
}

export async function getMovieImages(
  movieId: number,
  signal?: AbortSignal
): Promise<{ backdrops: MovieImage[]; posters: MovieImage[] }> {
  return tmdbGet<{ backdrops: MovieImage[]; posters: MovieImage[] }>(
    `/movie/${movieId}/images`,
    {
      params: { include_image_language: 'en,ml,ta,te,hi,kn,null' },
      signal,
    }
  );
}

export async function getMovieVideos(
  movieId: number,
  signal?: AbortSignal
): Promise<MovieVideo[]> {
  const res = await tmdbGet<{ results: MovieVideo[] }>(`/movie/${movieId}/videos`, {
    params: { language: 'en-US' },
    signal,
  });
  return res.results;
}

export async function getMovieReviews(
  movieId: number,
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieReview>> {
  return tmdbGet<PaginatedResponse<MovieReview>>(`/movie/${movieId}/reviews`, {
    params: { page, language: 'en-US' },
    signal,
  });
}

export async function getSimilarMovies(
  movieId: number,
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>(`/movie/${movieId}/similar`, {
    params: { page, language: 'en-US' },
    signal,
  });
  return filterPaginatedMovies(res, signal);
}

export async function getRecommendedMovies(
  movieId: number,
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<MovieSummary>> {
  const res = await tmdbGet<PaginatedResponse<MovieSummary>>(
    `/movie/${movieId}/recommendations`,
    {
      params: { page, language: 'en-US' },
      signal,
    }
  );
  return filterPaginatedMovies(res, signal);
}

export async function getWatchProviders(
  movieId: number,
  signal?: AbortSignal
): Promise<WatchProvidersResponse> {
  return tmdbGet<WatchProvidersResponse>(`/movie/${movieId}/watch/providers`, {
    signal,
  });
}

export async function getMovieExternalIds(
  movieId: number,
  signal?: AbortSignal
): Promise<ExternalIds> {
  return tmdbGet<ExternalIds>(`/movie/${movieId}/external_ids`, { signal });
}
