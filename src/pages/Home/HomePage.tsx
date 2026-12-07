import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import {
  discoverMovies,
  getMovieGenres,
  getMovieVideos,
  getTopRatedMovies,
  getTrendingMovies,
  getUpcomingMovies,
} from '../../api/movieApi';
import { useAppContext } from '../../context/PreferencesContext';
import { useWatchlist } from '../../hooks/useWatchlist';
import { selectDistinctMovies } from '../../services/recommendationService';
import type { Genre, MovieSummary } from '../../types/movie';
import {
  getBackdropUrl,
  getGenreNames,
  getLanguageLabel,
  INDIAN_LANGUAGES,
} from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { MovieCarousel } from '../../components/movies/MovieCarousel';
import { RatingBadge } from '../../components/common/RatingBadge';
import { ErrorState } from '../../components/common/StateFeedback';

interface HomeFeedState {
  trending: MovieSummary[];
  ml: MovieSummary[];
  ta: MovieSummary[];
  te: MovieSummary[];
  hi: MovieSummary[];
  kn: MovieSummary[];
  hollywood: MovieSummary[];
  topRated: MovieSummary[];
  upcoming: MovieSummary[];
  recommended: MovieSummary[];
  genres: Genre[];
}

const INITIAL_FEED: HomeFeedState = {
  trending: [],
  ml: [],
  ta: [],
  te: [],
  hi: [],
  kn: [],
  hollywood: [],
  topRated: [],
  upcoming: [],
  recommended: [],
  genres: [],
};

export const HomePage: React.FC = () => {
  const { blockedIdsSet, preferences, pushToast } = useAppContext();
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const [feed, setFeed] = useState<HomeFeedState>(INITIAL_FEED);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);

  const loadHome = useCallback(
    (signal: AbortSignal) => {
      setLoading(true);
      setError(null);

      const prefLangs = preferences.preferredLanguages.join('|');
      const prefGenres =
        preferences.preferredGenres.length > 0
          ? preferences.preferredGenres.join('|')
          : undefined;

      Promise.allSettled([
        getTrendingMovies('week', 1, signal),
        discoverMovies(
          { with_original_language: 'ml', origin_country: 'IN', sort_by: 'popularity.desc', page: 1 },
          signal
        ),
        discoverMovies(
          { with_original_language: 'ta', origin_country: 'IN', sort_by: 'popularity.desc', page: 1 },
          signal
        ),
        discoverMovies(
          { with_original_language: 'te', origin_country: 'IN', sort_by: 'popularity.desc', page: 1 },
          signal
        ),
        discoverMovies(
          { with_original_language: 'hi', origin_country: 'IN', sort_by: 'popularity.desc', page: 1 },
          signal
        ),
        discoverMovies(
          { with_original_language: 'kn', origin_country: 'IN', sort_by: 'popularity.desc', page: 1 },
          signal
        ),
        discoverMovies(
          { with_original_language: 'en', sort_by: 'popularity.desc', vote_count_gte: 200, page: 1 },
          signal
        ),
        getTopRatedMovies(1, signal),
        getUpcomingMovies(1, undefined, signal),
        discoverMovies(
          {
            with_original_language: prefLangs || undefined,
            with_genres: prefGenres,
            vote_average_gte: 7.0,
            vote_count_gte: 50,
            sort_by: 'vote_average.desc',
            page: 1,
          },
          signal
        ),
        getMovieGenres(signal),
      ])
        .then((settled) => {
          if (signal.aborted) return;

          const allRejected = settled.every((r) => r.status === 'rejected');
          if (allRejected) {
            const firstErr = (settled[0] as PromiseRejectedResult).reason;
            if (firstErr instanceof DOMException && firstErr.name === 'AbortError') return;
            setError(
              firstErr instanceof Error ? firstErr.message : 'Unable to load CineScope feed.'
            );
            setLoading(false);
            return;
          }

          const val = <T,>(idx: number, fallback: T): T => {
            const r = settled[idx];
            return r && r.status === 'fulfilled' ? (r.value as T) : fallback;
          };

          const emptyPage = { page: 1, results: [] as MovieSummary[], total_pages: 1, total_results: 0 };
          const trendingRes = val(0, emptyPage);
          const mlRes = val(1, emptyPage);
          const taRes = val(2, emptyPage);
          const teRes = val(3, emptyPage);
          const hiRes = val(4, emptyPage);
          const knRes = val(5, emptyPage);
          const hollywoodRes = val(6, emptyPage);
          const topRatedRes = val(7, emptyPage);
          const upcomingRes = val(8, emptyPage);
          const recommendedRes = val(9, emptyPage);
          const genresList = val<Genre[]>(10, []);

          const usedIds = new Set<number>();

          const trending = selectDistinctMovies(trendingRes.results, usedIds, 14, blockedIdsSet);
          const ml = selectDistinctMovies(mlRes.results, usedIds, 12, blockedIdsSet);
          const ta = selectDistinctMovies(taRes.results, usedIds, 12, blockedIdsSet);
          const te = selectDistinctMovies(teRes.results, usedIds, 12, blockedIdsSet);
          const hi = selectDistinctMovies(hiRes.results, usedIds, 12, blockedIdsSet);
          const kn = selectDistinctMovies(knRes.results, usedIds, 12, blockedIdsSet);
          const hollywood = selectDistinctMovies(hollywoodRes.results, usedIds, 12, blockedIdsSet);
          const topRated = selectDistinctMovies(topRatedRes.results, usedIds, 12, blockedIdsSet);
          const upcoming = selectDistinctMovies(upcomingRes.results, usedIds, 12, blockedIdsSet);
          const recommended = selectDistinctMovies(recommendedRes.results, usedIds, 12, blockedIdsSet);

          setFeed({
            trending,
            ml,
            ta,
            te,
            hi,
            kn,
            hollywood,
            topRated,
            upcoming,
            recommended,
            genres: genresList,
          });
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to load CineScope feed.');
          setLoading(false);
        });
    },
    [blockedIdsSet, preferences.preferredLanguages, preferences.preferredGenres]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadHome(controller.signal);
    return () => controller.abort();
  }, [loadHome, retryTick]);

  // Hero slides prioritize a blend of Indian & trending cinema with backdrops
  const heroSlides = useMemo(() => {
    const pool = [...feed.ml.slice(0, 2), ...feed.trending.slice(0, 4), ...feed.ta.slice(0, 1)];
    const unique = new Map<number, MovieSummary>();
    for (const m of pool) {
      if (m.backdrop_path && !unique.has(m.id)) {
        unique.set(m.id, m);
      }
    }
    return Array.from(unique.values()).slice(0, 5);
  }, [feed.ml, feed.ta, feed.trending]);

  const activeHero = heroSlides[heroIndex % Math.max(1, heroSlides.length)] ?? null;

  const handleWatchTrailer = async (movieId: number) => {
    try {
      const videos = await getMovieVideos(movieId);
      const trailer =
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ??
        videos.find((v) => v.site === 'YouTube');
      if (trailer?.key) {
        setTrailerKey(trailer.key);
      } else {
        pushToast('No official YouTube trailer available for this title.', 'info');
      }
    } catch {
      pushToast('Unable to load trailer right now.', 'error');
    }
  };

  return (
    <div className="w-full pb-8">
      {/* 1. CINEMATIC HERO BANNER */}
      {loading ? (
        <section className="w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 pt-4 pb-8">
          <div className="w-full h-[520px] md:h-[600px] rounded-2xl skeleton-shimmer" />
        </section>
      ) : error ? (
        <section className="w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10">
          <ErrorState message={error} onRetry={() => setRetryTick((t) => t + 1)} />
        </section>
      ) : activeHero ? (
        <section className="relative w-full min-h-[540px] md:min-h-[640px] flex items-end overflow-hidden border-b border-outline-variant/20">
          <div
            className="absolute inset-0 bg-cover bg-center transition-all duration-700"
            style={{
              backgroundImage: activeHero.backdrop_path
                ? `url('${getBackdropUrl(activeHero.backdrop_path, 'original')}')`
                : undefined,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/65 to-surface/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/80 to-transparent max-w-4xl" />

          <div className="relative z-10 w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-12 md:py-16 flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold uppercase tracking-wider shadow-md">
                <Sparkles className="w-3.5 h-3.5" />
                Curator&apos;s Spotlight
              </span>
              <span className="px-3 py-1 rounded-full bg-surface-container-high/90 backdrop-blur text-primary text-xs font-bold uppercase tracking-wider border border-outline-variant/30">
                {getLanguageLabel(activeHero.original_language)}
              </span>
              <RatingBadge rating={activeHero.vote_average} size="md" />
            </div>

            <div className="max-w-3xl space-y-2">
              <div className="flex items-center gap-3 text-xs md:text-sm text-on-surface-variant font-semibold">
                <span className="text-primary">{getReleaseYear(activeHero.release_date)}</span>
                <span>•</span>
                <span>{getGenreNames(activeHero.genre_ids, 3).join(' / ') || 'Feature Film'}</span>
              </div>
              <h1 className="font-headline text-4xl sm:text-5xl md:text-6xl font-bold text-on-surface tracking-tight leading-tight">
                {activeHero.title}
              </h1>
            </div>

            <p className="text-sm sm:text-base md:text-lg text-on-surface-variant max-w-2xl line-clamp-3 leading-relaxed">
              {activeHero.overview || 'Explore cast, crew, financial metrics, and reviews on CineScope.'}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={`/movie/${activeHero.id}`}
                  className="cinescope-btn-lift inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm shadow-lg"
                >
                  <Film className="w-4 h-4" />
                  View Full Details
                </Link>
                <button
                  type="button"
                  onClick={() => handleWatchTrailer(activeHero.id)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-surface-container-high/85 hover:bg-surface-container-highest backdrop-blur text-on-surface font-semibold text-sm border border-outline-variant/30 transition cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4 text-primary" />
                  Watch Trailer
                </button>
                <button
                  type="button"
                  onClick={() =>
                    isInWatchlist(activeHero.id)
                      ? removeFromWatchlist(activeHero.id, activeHero.title)
                      : addToWatchlist(activeHero, 'plan_to_watch')
                  }
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container-low/90 hover:bg-surface-container-high text-on-surface font-semibold text-sm border border-outline-variant/30 transition cursor-pointer"
                >
                  {isInWatchlist(activeHero.id) ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 text-primary" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4 text-primary" />
                      Watchlist
                    </>
                  )}
                </button>
              </div>

              {heroSlides.length > 1 && (
                <div className="flex items-center gap-2 p-1.5 rounded-full bg-surface-container-lowest/85 backdrop-blur border border-outline-variant/30">
                  <button
                    type="button"
                    aria-label="Previous spotlight"
                    onClick={() =>
                      setHeroIndex((i) => (i - 1 + heroSlides.length) % heroSlides.length)
                    }
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container-high cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5 px-1">
                    {heroSlides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Spotlight ${idx + 1}`}
                        onClick={() => setHeroIndex(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === heroIndex % heroSlides.length
                            ? 'w-6 bg-primary-container'
                            : 'w-2 bg-outline-variant'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Next spotlight"
                    onClick={() => setHeroIndex((i) => (i + 1) % heroSlides.length)}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container-high cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {/* INDIAN CINEMA REGIONAL HUB QUICK STRIP */}
      <section className="w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 pt-8 pb-2">
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary">
              Indian Cinema Showcase
            </span>
            <h2 className="font-headline text-xl md:text-2xl font-semibold text-on-surface mt-0.5">
              Explore Regional Masterworks Across India
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {INDIAN_LANGUAGES.map((lang) => (
              <Link
                key={lang.code}
                to={`/indian-cinema?lang=${lang.code}`}
                className="px-3.5 py-2 rounded-full bg-surface-container hover:bg-primary-container hover:text-on-primary-container text-xs font-semibold text-on-surface border border-outline-variant/30 transition"
              >
                {lang.label} <span className="opacity-70">({lang.industry})</span>
              </Link>
            ))}
            <Link
              to="/indian-cinema?lang=all"
              className="px-4 py-2 rounded-full bg-primary-container text-on-primary-container text-xs font-bold transition hover:brightness-110"
            >
              All Indian Cinema
            </Link>
          </div>
        </div>
      </section>

      {/* 2. TRENDING MOVIES */}
      <MovieCarousel
        eyebrow="Real-time Surge"
        accentDot
        title="Trending Movies"
        subtitle="Global standouts and Indian crowd-favorites capturing audiences this week."
        movies={feed.trending}
        loading={loading}
        error={error}
        onRetry={() => setRetryTick((t) => t + 1)}
        viewAllTo="/discover?sort=popularity.desc"
      />

      {/* 3. POPULAR MALAYALAM MOVIES */}
      <MovieCarousel
        eyebrow="Mollywood"
        title="Popular Malayalam Movies"
        movies={feed.ml}
        loading={loading}
        error={error}
        viewAllTo="/indian-cinema?lang=ml"
        viewAllLabel="Malayalam Hub"
      />

      {/* 4. POPULAR TAMIL MOVIES */}
      <MovieCarousel
        eyebrow="Kollywood"
        title="Popular Tamil Movies"
        movies={feed.ta}
        loading={loading}
        error={error}
        viewAllTo="/indian-cinema?lang=ta"
        viewAllLabel="Tamil Hub"
      />

      {/* 5. POPULAR TELUGU MOVIES */}
      <MovieCarousel
        eyebrow="Tollywood"
        title="Popular Telugu Movies"
        movies={feed.te}
        loading={loading}
        error={error}
        viewAllTo="/indian-cinema?lang=te"
        viewAllLabel="Telugu Hub"
      />

      {/* 6. POPULAR HINDI MOVIES */}
      <MovieCarousel
        eyebrow="Bollywood"
        title="Popular Hindi Movies"
        movies={feed.hi}
        loading={loading}
        error={error}
        viewAllTo="/indian-cinema?lang=hi"
        viewAllLabel="Hindi Hub"
      />

      {/* 7. POPULAR KANNADA MOVIES */}
      <MovieCarousel
        eyebrow="Sandalwood"
        title="Popular Kannada Movies"
        movies={feed.kn}
        loading={loading}
        error={error}
        viewAllTo="/indian-cinema?lang=kn"
        viewAllLabel="Kannada Hub"
      />

      {/* 8. HOLLYWOOD SPOTLIGHT */}
      <div className="bg-surface-container-low/60 border-y border-outline-variant/20 my-4">
        <MovieCarousel
          eyebrow="English & International"
          title="Hollywood Spotlight"
          subtitle="High-acclaim English-language features from studio spectacles to auteur cinema."
          movies={feed.hollywood}
          loading={loading}
          error={error}
          viewAllTo="/hollywood"
          viewAllLabel="Hollywood Hub"
        />
      </div>

      {/* 9. TOP RATED MOVIES */}
      <MovieCarousel
        eyebrow="Critical Pantheon"
        title="Top Rated Movies"
        movies={feed.topRated}
        loading={loading}
        error={error}
        viewAllTo="/discover?sort=vote_average.desc"
      />

      {/* 10. UPCOMING RELEASES */}
      <MovieCarousel
        eyebrow="Coming Soon to Theatres"
        title="Upcoming Releases"
        movies={feed.upcoming}
        loading={loading}
        error={error}
        viewAllTo="/discover?sort=primary_release_date.desc"
      />

      {/* 11. POPULAR GENRES */}
      <section className="w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8">
        <div className="flex items-end justify-between mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Curatorial Categories
            </span>
            <h2 className="font-headline text-2xl md:text-3xl font-semibold text-on-surface">
              Popular Genres
            </h2>
          </div>
          <Link to="/discover" className="text-xs font-semibold text-primary hover:underline">
            Browse All Filters →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {feed.genres.slice(0, 12).map((genre) => (
            <Link
              key={genre.id}
              to={`/discover?genre=${genre.id}`}
              className="group p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 hover:border-primary-container/60 hover:-translate-y-1 transition-all flex flex-col justify-between gap-3"
            >
              <Clapperboard className="w-6 h-6 text-primary group-hover:scale-110 transition-transform" />
              <div>
                <h3 className="font-headline text-base font-semibold text-on-surface group-hover:text-primary transition-colors">
                  {genre.name}
                </h3>
                <span className="text-[11px] text-on-surface-variant">Explore Archive</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 12. RECOMMENDED MOVIES */}
      <MovieCarousel
        eyebrow="Tailored to Your Language Preferences"
        title="Recommended Movies"
        subtitle="Curated using your selected languages and genres in Preferences."
        movies={feed.recommended}
        loading={loading}
        error={error}
        viewAllTo="/movie-picker"
        viewAllLabel="Open Movie Picker"
      />

      {/* Trailer Modal */}
      {trailerKey && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setTrailerKey(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Official trailer player"
        >
          <div
            className="w-full max-w-4xl aspect-video rounded-2xl overflow-hidden bg-black border border-outline-variant/40 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1`}
              title="Movie Trailer"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <button
              type="button"
              onClick={() => setTrailerKey(null)}
              className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-black/80 text-white text-xs font-semibold hover:bg-black cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
