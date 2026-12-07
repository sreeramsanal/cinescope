import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { discoverMovies, getMovieGenres } from '../../api/movieApi';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { Genre, IndianLanguageCode, MovieSummary } from '../../types/movie';
import { INDIAN_LANGUAGES } from '../../utils/formatting';
import { MovieCard } from '../../components/movies/MovieCard';
import { MovieCarousel } from '../../components/movies/MovieCarousel';
import { EmptyState, ErrorState, PosterSkeletonGrid } from '../../components/common/StateFeedback';

type IndianTab = IndianLanguageCode | 'all';

interface IndianSections {
  trending: MovieSummary[];
  popular: MovieSummary[];
  topRated: MovieSummary[];
  latest: MovieSummary[];
  upcoming: MovieSummary[];
  genrePicks: MovieSummary[];
}

const EMPTY_SECTIONS: IndianSections = {
  trending: [],
  popular: [],
  topRated: [],
  latest: [],
  upcoming: [],
  genrePicks: [],
};

export const IndianCinemaPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLang = (searchParams.get('lang') as IndianTab | null) ?? 'ml';
  const [activeTab, setActiveTab] = useState<IndianTab>(
    ['ml', 'ta', 'te', 'hi', 'kn', 'all'].includes(initialLang) ? initialLang : 'ml'
  );

  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc'>('popularity.desc');
  const [page, setPage] = useState(1);

  const [genres, setGenres] = useState<Genre[]>([]);
  const [sections, setSections] = useState<IndianSections>(EMPTY_SECTIONS);
  const [browseResults, setBrowseResults] = useState<MovieSummary[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [browseLoading, setBrowseLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const { blockedIdsSet } = useAppContext();

  useEffect(() => {
    const paramLang = searchParams.get('lang') as IndianTab | null;
    if (paramLang && ['ml', 'ta', 'te', 'hi', 'kn', 'all'].includes(paramLang)) {
      setActiveTab(paramLang);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    getMovieGenres(controller.signal)
      .then(setGenres)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const handleTabChange = (tab: IndianTab) => {
    setActiveTab(tab);
    setPage(1);
    setSearchParams({ lang: tab });
  };

  // Load curated sections for the active language tab
  useEffect(() => {
    const controller = new AbortController();
    setSectionsLoading(true);
    setError(null);

    const today = new Date().toISOString().slice(0, 10);
    const sixMonthsAgo = new Date(Date.now() - 180 * 86400_000).toISOString().slice(0, 10);

    const baseLangParams =
      activeTab === 'all'
        ? { origin_country: 'IN' }
        : { with_original_language: activeTab, origin_country: 'IN' };

    Promise.allSettled([
      discoverMovies(
        { ...baseLangParams, sort_by: 'popularity.desc', release_date_gte: sixMonthsAgo, release_date_lte: today },
        controller.signal
      ),
      discoverMovies({ ...baseLangParams, sort_by: 'popularity.desc' }, controller.signal),
      discoverMovies(
        { ...baseLangParams, sort_by: 'vote_average.desc', vote_count_gte: 40 },
        controller.signal
      ),
      discoverMovies(
        { ...baseLangParams, sort_by: 'primary_release_date.desc', release_date_lte: today },
        controller.signal
      ),
      discoverMovies(
        { ...baseLangParams, sort_by: 'popularity.desc', release_date_gte: today },
        controller.signal
      ),
      discoverMovies(
        {
          ...baseLangParams,
          with_genres: selectedGenre || '18|53|28',
          sort_by: 'vote_average.desc',
          vote_count_gte: 25,
        },
        controller.signal
      ),
    ])
      .then((settled) => {
        if (controller.signal.aborted) return;
        const allRejected = settled.every((r) => r.status === 'rejected');
        if (allRejected) {
          const firstErr = (settled[0] as PromiseRejectedResult).reason;
          if (firstErr instanceof DOMException && firstErr.name === 'AbortError') return;
          setError(
            firstErr instanceof Error ? firstErr.message : 'Unable to load Indian Cinema feed.'
          );
          setSectionsLoading(false);
          return;
        }
        const getList = (idx: number) => {
          const r = settled[idx];
          return r && r.status === 'fulfilled' ? r.value.results : [];
        };
        setSections({
          trending: filterSafeMovies(getList(0), blockedIdsSet),
          popular: filterSafeMovies(getList(1), blockedIdsSet),
          topRated: filterSafeMovies(getList(2), blockedIdsSet),
          latest: filterSafeMovies(getList(3), blockedIdsSet),
          upcoming: filterSafeMovies(getList(4), blockedIdsSet),
          genrePicks: filterSafeMovies(getList(5), blockedIdsSet),
        });
        setSectionsLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load Indian Cinema feed.');
        setSectionsLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, selectedGenre, blockedIdsSet, retryTick]);

  // Load paginated filtered catalog
  useEffect(() => {
    const controller = new AbortController();
    setBrowseLoading(true);

    const baseLangParams =
      activeTab === 'all'
        ? { origin_country: 'IN' }
        : { with_original_language: activeTab, origin_country: 'IN' };

    discoverMovies(
      {
        ...baseLangParams,
        with_genres: selectedGenre || undefined,
        vote_average_gte: minRating > 0 ? minRating : undefined,
        vote_count_gte: sortBy === 'vote_average.desc' ? 30 : undefined,
        sort_by: sortBy,
        page,
      },
      controller.signal
    )
      .then((res) => {
        setBrowseResults(filterSafeMovies(res.results, blockedIdsSet));
        setTotalPages(Math.min(res.total_pages || 1, 500));
        setBrowseLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setBrowseLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, selectedGenre, minRating, sortBy, page, blockedIdsSet, retryTick]);

  const activeMeta =
    activeTab === 'all'
      ? { label: 'All Indian Cinema', industry: 'Pan-India & Regional Industries' }
      : INDIAN_LANGUAGES.find((l) => l.code === activeTab)!;

  return (
    <div className="w-full pb-12">
      {/* Header Banner */}
      <section className="w-full bg-surface-container-low border-b border-outline-variant/25">
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container/15 text-primary text-xs font-bold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Indian Cinema Hub
              </div>
              <h1 className="font-headline text-3xl sm:text-4xl md:text-5xl font-bold text-on-surface">
                {activeMeta.label}
              </h1>
              <p className="text-sm md:text-base text-on-surface-variant mt-2 max-w-2xl">
                {activeMeta.industry} — Explore trending releases, critically acclaimed classics,
                upcoming theatrical drops, and genre discoveries.
              </p>
            </div>
          </div>

          {/* Language Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {INDIAN_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleTabChange(lang.code)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === lang.code
                    ? 'bg-primary-container text-on-primary-container shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30'
                }`}
              >
                {lang.label}{' '}
                <span className="opacity-75 hidden sm:inline">({lang.industry})</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleTabChange('all')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-primary-container text-on-primary-container shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30'
              }`}
            >
              All Indian Movies
            </button>
          </div>

          {/* Interactive Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label htmlFor="ic-genre" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Genre Focus
              </label>
              <select
                id="ic-genre"
                value={selectedGenre}
                onChange={(e) => {
                  setSelectedGenre(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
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
              <label htmlFor="ic-rating" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Minimum TMDb Rating
              </label>
              <select
                id="ic-rating"
                value={minRating}
                onChange={(e) => {
                  setMinRating(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value={0}>Any Rating</option>
                <option value={6}>6.0+ Good</option>
                <option value={7}>7.0+ Acclaimed</option>
                <option value={8}>8.0+ Masterpiece</option>
              </select>
            </div>

            <div>
              <label htmlFor="ic-sort" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Sort Archive Grid
              </label>
              <select
                id="ic-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as typeof sortBy);
                  setPage(1);
                }}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="popularity.desc">Most Popular</option>
                <option value="vote_average.desc">Highest Rated</option>
                <option value="primary_release_date.desc">Latest Release Date</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10">
          <ErrorState message={error} onRetry={() => setRetryTick((t) => t + 1)} />
        </div>
      ) : (
        <>
          <MovieCarousel
            eyebrow="Recent Momentum"
            title={`Trending in ${activeMeta.label}`}
            movies={sections.trending}
            loading={sectionsLoading}
          />
          <MovieCarousel
            eyebrow="Audience Favorites"
            title={`Popular ${activeMeta.label}`}
            movies={sections.popular}
            loading={sectionsLoading}
          />
          <MovieCarousel
            eyebrow="Critical Acclaim"
            title={`Top Rated ${activeMeta.label}`}
            movies={sections.topRated}
            loading={sectionsLoading}
          />
          <MovieCarousel
            eyebrow="Now & Recently Released"
            title={`Latest Releases`}
            movies={sections.latest}
            loading={sectionsLoading}
          />
          <MovieCarousel
            eyebrow="Upcoming Slate"
            title={`Upcoming ${activeMeta.label}`}
            movies={sections.upcoming}
            loading={sectionsLoading}
          />
          <MovieCarousel
            eyebrow="Curated by Genre"
            title={
              selectedGenre
                ? `${genres.find((g) => String(g.id) === selectedGenre)?.name ?? 'Genre'} Recommendations`
                : 'Drama, Thriller & Action Recommendations'
            }
            movies={sections.genrePicks}
            loading={sectionsLoading}
          />
        </>
      )}

      {/* Paginated Filtered Grid */}
      <section className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 border-t border-outline-variant/25 pt-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Complete Filtered Catalog
            </span>
            <h2 className="font-headline text-2xl md:text-3xl font-semibold text-on-surface">
              Browse {activeMeta.label}
            </h2>
          </div>
          <span className="text-xs text-on-surface-variant">
            Page {page} of {totalPages}
          </span>
        </div>

        {browseLoading ? (
          <PosterSkeletonGrid count={12} />
        ) : browseResults.length === 0 ? (
          <EmptyState
            title="No Matching Indian Films"
            description="Try adjusting your genre or minimum rating filter to broaden the selection."
            actionLabel="Reset Filters"
            onAction={() => {
              setSelectedGenre('');
              setMinRating(0);
              setSortBy('popularity.desc');
              setPage(1);
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {browseResults.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline-variant/35 text-sm font-semibold disabled:opacity-40 hover:bg-surface-container-high cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="text-sm font-medium text-on-surface-variant px-2">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline-variant/35 text-sm font-semibold disabled:opacity-40 hover:bg-surface-container-high cursor-pointer disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

