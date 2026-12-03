import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { discoverMovies, getMovieGenres, searchMovies } from '../../api/movieApi';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { DiscoverFilters, Genre, MovieSummary, SupportedLanguageCode } from '../../types/movie';
import {
  ALL_SUPPORTED_LANGUAGES,
  getGenreNames,
  getLanguageLabel,
  getPosterUrl,
} from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { MovieCard } from '../../components/movies/MovieCard';
import { SafeImage } from '../../components/common/SafeImage';
import { RatingBadge } from '../../components/common/RatingBadge';
import { EmptyState, ErrorState, PosterSkeletonGrid } from '../../components/common/StateFeedback';

type SortOption = NonNullable<DiscoverFilters['sort_by']>;

export const DiscoverPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { blockedIdsSet } = useAppContext();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const debouncedQuery = useDebounce(query, 400);

  const [selectedLanguages, setSelectedLanguages] = useState<SupportedLanguageCode[]>(() => {
    const langParam = searchParams.get('lang');
    if (langParam && ['ml', 'ta', 'te', 'hi', 'kn', 'en'].includes(langParam)) {
      return [langParam as SupportedLanguageCode];
    }
    return [];
  });
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get('genre') ?? '');
  const [exactYear, setExactYear] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [minRating, setMinRating] = useState<number>(0);
  const [minVotes, setMinVotes] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption | null) ?? 'popularity.desc'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);

  const [genres, setGenres] = useState<Genre[]>([]);
  const [rawResults, setRawResults] = useState<MovieSummary[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getMovieGenres(controller.signal)
      .then(setGenres)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Sync URL params if user navigates from external links
  useEffect(() => {
    const q = searchParams.get('q');
    const g = searchParams.get('genre');
    const s = searchParams.get('sort') as SortOption | null;
    if (q !== null) setQuery(q);
    if (g !== null) setSelectedGenre(g);
    if (s) setSortBy(s);
  }, [searchParams]);

  const toggleLanguage = (code: SupportedLanguageCode) => {
    setPage(1);
    setSelectedLanguages((prev) =>
      prev.includes(code) ? prev.filter((l) => l !== code) : [...prev, code]
    );
  };

  const clearAllFilters = () => {
    setQuery('');
    setSelectedLanguages([]);
    setSelectedGenre('');
    setExactYear('');
    setYearFrom('');
    setYearTo('');
    setMinRating(0);
    setMinVotes(0);
    setSortBy('popularity.desc');
    setPage(1);
    setSearchParams({});
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const trimmed = debouncedQuery.trim();
    const parsedExactYear = /^\d{4}$/.test(exactYear.trim()) ? Number(exactYear.trim()) : undefined;

    if (trimmed) {
      searchMovies(trimmed, page, parsedExactYear, controller.signal)
        .then((res) => {
          setRawResults(res.results);
          setTotalPages(Math.min(res.total_pages || 1, 500));
          setTotalResults(res.total_results || res.results.length);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Search failed.');
          setLoading(false);
        });
    } else {
      const langParam = selectedLanguages.length > 0 ? selectedLanguages.join('|') : undefined;
      discoverMovies(
        {
          with_original_language: langParam,
          with_genres: selectedGenre || undefined,
          primary_release_year: parsedExactYear,
          release_date_gte: !parsedExactYear && /^\d{4}$/.test(yearFrom) ? `${yearFrom}-01-01` : undefined,
          release_date_lte: !parsedExactYear && /^\d{4}$/.test(yearTo) ? `${yearTo}-12-31` : undefined,
          vote_average_gte: minRating > 0 ? minRating : undefined,
          vote_count_gte:
            minVotes > 0
              ? minVotes
              : sortBy === 'vote_average.desc'
                ? 50
                : undefined,
          sort_by: sortBy,
          page,
        },
        controller.signal
      )
        .then((res) => {
          setRawResults(res.results);
          setTotalPages(Math.min(res.total_pages || 1, 500));
          setTotalResults(res.total_results || res.results.length);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Discovery query failed.');
          setLoading(false);
        });
    }

    return () => controller.abort();
  }, [
    debouncedQuery,
    selectedLanguages,
    selectedGenre,
    exactYear,
    yearFrom,
    yearTo,
    minRating,
    minVotes,
    sortBy,
    page,
    retryTick,
  ]);

  // Apply content filter + client-side secondary filtering when using title search
  const filteredResults = useMemo(() => {
    let list = filterSafeMovies(rawResults, blockedIdsSet);

    if (debouncedQuery.trim()) {
      if (selectedLanguages.length > 0) {
        list = list.filter((m) =>
          selectedLanguages.includes(m.original_language as SupportedLanguageCode)
        );
      }
      if (selectedGenre) {
        const gId = Number(selectedGenre);
        list = list.filter((m) => m.genre_ids.includes(gId));
      }
      if (/^\d{4}$/.test(yearFrom)) {
        list = list.filter((m) => Number(getReleaseYear(m.release_date)) >= Number(yearFrom));
      }
      if (/^\d{4}$/.test(yearTo)) {
        list = list.filter((m) => Number(getReleaseYear(m.release_date)) <= Number(yearTo));
      }
      if (minRating > 0) {
        list = list.filter((m) => m.vote_average >= minRating);
      }
      if (minVotes > 0) {
        list = list.filter((m) => m.vote_count >= minVotes);
      }
      if (sortBy === 'vote_average.desc') {
        list = [...list].sort((a, b) => b.vote_average - a.vote_average);
      } else if (sortBy === 'primary_release_date.desc') {
        list = [...list].sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
      }
    }

    return list;
  }, [
    rawResults,
    blockedIdsSet,
    debouncedQuery,
    selectedLanguages,
    selectedGenre,
    yearFrom,
    yearTo,
    minRating,
    minVotes,
    sortBy,
  ]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      {/* Header & Search */}
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Search &amp; Multi-Facet Filtering
            </span>
            <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface mt-1">
              Discover Movies
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Filter across Indian regional industries and world cinema with strict adult-content
              exclusion.
            </p>
          </div>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/35 text-xs font-semibold text-on-surface transition self-start cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-primary" />
            Clear Filters
          </button>
        </div>

        {/* Title Search Bar */}
        <div className="relative">
          <Search className="w-5 h-5 text-primary absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by movie title (e.g. Manjummel Boys, Maharaja, Kalki, Oppenheimer, Dune)..."
            className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/40 pl-12 pr-4 py-3 text-sm md:text-base text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        {/* Language Multi-Selection Pills */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
            <span>Original Languages (select one or multiple):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_SUPPORTED_LANGUAGES.map((lang) => {
              const active = selectedLanguages.includes(lang.code);
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => toggleLanguage(lang.code)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30'
                  }`}
                >
                  {lang.label} ({lang.industry})
                </button>
              );
            })}
          </div>
        </div>

        {/* Advanced Filter Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-outline-variant/25">
          <div>
            <label htmlFor="disc-genre" className="block text-xs font-semibold text-on-surface-variant mb-1">
              Genre
            </label>
            <select
              id="disc-genre"
              value={selectedGenre}
              onChange={(e) => {
                setSelectedGenre(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface"
            >
              <option value="">All Genres</option>
              {genres.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="disc-year" className="block text-xs font-semibold text-on-surface-variant mb-1">
              Release Year
            </label>
            <input
              id="disc-year"
              type="number"
              min={1920}
              max={2030}
              placeholder="e.g. 2024"
              value={exactYear}
              onChange={(e) => {
                setExactYear(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface"
            />
          </div>

          <div>
            <label htmlFor="disc-from" className="block text-xs font-semibold text-on-surface-variant mb-1">
              Year From
            </label>
            <input
              id="disc-from"
              type="number"
              min={1920}
              max={2030}
              placeholder="2015"
              value={yearFrom}
              disabled={Boolean(exactYear)}
              onChange={(e) => {
                setYearFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface disabled:opacity-40"
            />
          </div>

          <div>
            <label htmlFor="disc-to" className="block text-xs font-semibold text-on-surface-variant mb-1">
              Year To
            </label>
            <input
              id="disc-to"
              type="number"
              min={1920}
              max={2030}
              placeholder="2025"
              value={yearTo}
              disabled={Boolean(exactYear)}
              onChange={(e) => {
                setYearTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface disabled:opacity-40"
            />
          </div>

          <div>
            <label htmlFor="disc-rating" className="block text-xs font-semibold text-on-surface-variant mb-1">
              Min Rating / Votes
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                id="disc-rating"
                aria-label="Minimum TMDb rating"
                value={minRating}
                onChange={(e) => {
                  setMinRating(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-xl bg-surface-container border border-outline-variant/35 px-2 py-2 text-xs text-on-surface"
              >
                <option value={0}>Any ★</option>
                <option value={6}>6.0+</option>
                <option value={7}>7.0+</option>
                <option value={8}>8.0+</option>
              </select>
              <select
                aria-label="Minimum vote count"
                value={minVotes}
                onChange={(e) => {
                  setMinVotes(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-xl bg-surface-container border border-outline-variant/35 px-2 py-2 text-xs text-on-surface"
              >
                <option value={0}>Any Votes</option>
                <option value={50}>50+</option>
                <option value={200}>200+</option>
                <option value={1000}>1k+</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="disc-sort" className="block text-xs font-semibold text-on-surface-variant mb-1">
              Sort By
            </label>
            <select
              id="disc-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface"
            >
              <option value="popularity.desc">Popularity (High → Low)</option>
              <option value="vote_average.desc">Rating (High → Low)</option>
              <option value="primary_release_date.desc">Release Date (Newest)</option>
              <option value="primary_release_date.asc">Release Date (Oldest)</option>
              <option value="revenue.desc">Reported Revenue (High → Low)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-on-surface-variant">
          Showing <span className="font-semibold text-on-surface">{filteredResults.length}</span>{' '}
          safe films on page {page}{' '}
          {totalResults > 0 && !debouncedQuery && (
            <span>({totalResults.toLocaleString()} total matches)</span>
          )}
        </p>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant/30">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="List view"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <PosterSkeletonGrid count={12} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setRetryTick((t) => t + 1)} />
      ) : filteredResults.length === 0 ? (
        <EmptyState
          title="No Film Matches in the Archives"
          description="No safe movies matched your active title, language, year, or rating filters."
          actionLabel="Clear All Filters"
          onAction={clearAllFilters}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredResults.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredResults.map((movie) => (
            <Link
              key={movie.id}
              to={`/movie/${movie.id}`}
              className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/25 hover:border-primary-container/50 transition group"
            >
              <div className="w-24 sm:w-28 aspect-[2/3] rounded-xl overflow-hidden bg-surface-container shrink-0">
                <SafeImage
                  src={getPosterUrl(movie.poster_path, 'w342')}
                  alt={movie.title}
                  fallbackLabel={movie.title}
                />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded bg-surface-container-high text-[10px] font-bold uppercase tracking-wider text-primary">
                      {getLanguageLabel(movie.original_language)}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      {getReleaseYear(movie.release_date)}
                    </span>
                    <RatingBadge rating={movie.vote_average} />
                  </div>
                  <h3 className="font-headline text-xl font-semibold text-on-surface group-hover:text-primary transition-colors">
                    {movie.title}
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {getGenreNames(movie.genre_ids, 4).join(' • ') || 'Feature Film'}
                  </p>
                  <p className="text-sm text-on-surface-variant mt-2 line-clamp-2">
                    {movie.overview || 'No synopsis provided by TMDb.'}
                  </p>
                </div>
                <div className="text-xs text-primary font-semibold">View Film Details →</div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && filteredResults.length > 0 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline-variant/35 text-sm font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm font-medium text-on-surface-variant">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline-variant/35 text-sm font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

