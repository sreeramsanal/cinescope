import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clapperboard, Film } from 'lucide-react';
import { discoverMovies, getMovieGenres } from '../../api/movieApi';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { Genre, MovieSummary } from '../../types/movie';
import { getBackdropUrl } from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { MovieCard } from '../../components/movies/MovieCard';
import { MovieCarousel } from '../../components/movies/MovieCarousel';
import { RatingBadge } from '../../components/common/RatingBadge';
import { EmptyState, ErrorState, PosterSkeletonGrid } from '../../components/common/StateFeedback';

export const HollywoodPage: React.FC = () => {
  const { blockedIdsSet } = useAppContext();
  const [trending, setTrending] = useState<MovieSummary[]>([]);
  const [popular, setPopular] = useState<MovieSummary[]>([]);
  const [topRated, setTopRated] = useState<MovieSummary[]>([]);
  const [upcoming, setUpcoming] = useState<MovieSummary[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [genreMovies, setGenreMovies] = useState<MovieSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [genreLoading, setGenreLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const today = new Date().toISOString().slice(0, 10);
    const sixMonthsAgo = new Date(Date.now() - 180 * 86400_000).toISOString().slice(0, 10);

    // Note: prioritize English-language cinema (with_original_language=en) without mandating US production country
    Promise.allSettled([
      discoverMovies(
        {
          with_original_language: 'en',
          sort_by: 'popularity.desc',
          release_date_gte: sixMonthsAgo,
          release_date_lte: today,
          vote_count_gte: 50,
        },
        controller.signal
      ),
      discoverMovies(
        { with_original_language: 'en', sort_by: 'popularity.desc', vote_count_gte: 150 },
        controller.signal
      ),
      discoverMovies(
        { with_original_language: 'en', sort_by: 'vote_average.desc', vote_count_gte: 500 },
        controller.signal
      ),
      discoverMovies(
        { with_original_language: 'en', sort_by: 'popularity.desc', release_date_gte: today },
        controller.signal
      ),
      getMovieGenres(controller.signal),
    ])
      .then((settled) => {
        if (controller.signal.aborted) return;
        const allRejected = settled.every((r) => r.status === 'rejected');
        if (allRejected) {
          const firstErr = (settled[0] as PromiseRejectedResult).reason;
          if (firstErr instanceof DOMException && firstErr.name === 'AbortError') return;
          setError(
            firstErr instanceof Error ? firstErr.message : 'Unable to load Hollywood cinema.'
          );
          setLoading(false);
          return;
        }
        const getList = (idx: number) => {
          const r = settled[idx];
          return r && r.status === 'fulfilled'
            ? (r.value as { results: MovieSummary[] }).results
            : [];
        };
        const genresRes =
          settled[4]?.status === 'fulfilled' ? (settled[4].value as Genre[]) : [];
        setTrending(filterSafeMovies(getList(0), blockedIdsSet));
        setPopular(filterSafeMovies(getList(1), blockedIdsSet));
        setTopRated(filterSafeMovies(getList(2), blockedIdsSet));
        setUpcoming(filterSafeMovies(getList(3), blockedIdsSet));
        setGenres(genresRes);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load Hollywood cinema.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [blockedIdsSet, retryTick]);

  useEffect(() => {
    const controller = new AbortController();
    setGenreLoading(true);

    discoverMovies(
      {
        with_original_language: 'en',
        with_genres: selectedGenre || undefined,
        sort_by: 'popularity.desc',
        vote_count_gte: 100,
        page,
      },
      controller.signal
    )
      .then((res) => {
        setGenreMovies(filterSafeMovies(res.results, blockedIdsSet));
        setTotalPages(Math.min(res.total_pages || 1, 500));
        setGenreLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setGenreLoading(false);
      });

    return () => controller.abort();
  }, [selectedGenre, page, blockedIdsSet, retryTick]);

  const hero = trending.find((m) => m.backdrop_path) ?? popular[0] ?? null;

  return (
    <div className="w-full pb-12">
      {/* Hollywood Spotlight Hero */}
      {hero && !loading && !error && (
        <section className="relative w-full min-h-[460px] flex items-end overflow-hidden border-b border-outline-variant/25">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: hero.backdrop_path
                ? `url('${getBackdropUrl(hero.backdrop_path, 'original')}')`
                : undefined,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-surface/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/80 to-transparent max-w-4xl" />

          <div className="relative z-10 max-w-[1600px] w-full mx-auto px-4 md:px-8 lg:px-12 py-12 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold uppercase tracking-wider">
                Hollywood &amp; English Cinema
              </span>
              <RatingBadge rating={hero.vote_average} size="md" />
              <span className="text-xs font-semibold text-on-surface-variant">
                {getReleaseYear(hero.release_date)}
              </span>
            </div>
            <h1 className="font-headline text-4xl sm:text-5xl font-bold text-on-surface max-w-3xl">
              {hero.title}
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant max-w-2xl line-clamp-3">
              {hero.overview}
            </p>
            <div className="pt-2">
              <Link
                to={`/movie/${hero.id}`}
                className="cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm"
              >
                <Film className="w-4 h-4" />
                Inspect Film Details
              </Link>
            </div>
          </div>
        </section>
      )}

      {error ? (
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10">
          <ErrorState message={error} onRetry={() => setRetryTick((t) => t + 1)} />
        </div>
      ) : (
        <>
          <MovieCarousel
            eyebrow="Box Office & Buzz"
            title="Trending in Hollywood"
            movies={trending}
            loading={loading}
          />
          <MovieCarousel
            eyebrow="Global Studio & Indie Hits"
            title="Popular English-Language Cinema"
            movies={popular}
            loading={loading}
          />
          <MovieCarousel
            eyebrow="All-Time Pantheon"
            title="Top Rated Hollywood"
            movies={topRated}
            loading={loading}
          />
          <MovieCarousel
            eyebrow="Upcoming Slate"
            title="Upcoming Hollywood Releases"
            movies={upcoming}
            loading={loading}
          />
        </>
      )}

      {/* Genre-Based Discovery */}
      <section className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 pt-8">
        <div className="border-t border-outline-variant/25 pt-8 mb-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-primary" />
            <h2 className="font-headline text-2xl md:text-3xl font-semibold text-on-surface">
              Genre-Based Discovery
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedGenre('');
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                selectedGenre === ''
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30'
              }`}
            >
              All Genres
            </button>
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSelectedGenre(String(g.id));
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  selectedGenre === String(g.id)
                    ? 'bg-primary-container text-on-primary-container'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        {genreLoading ? (
          <PosterSkeletonGrid count={12} />
        ) : genreMovies.length === 0 ? (
          <EmptyState
            title="No English-Language Films Found"
            description="No films matched this genre filter. Try selecting another genre."
            actionLabel="Show All Genres"
            onAction={() => {
              setSelectedGenre('');
              setPage(1);
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {genreMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline-variant/35 text-sm font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-on-surface-variant">
                Page {page} / {totalPages}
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
          </>
        )}
      </section>
    </div>
  );
};

