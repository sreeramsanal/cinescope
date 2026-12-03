import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  Dices,
  Film,
  Loader2,
  RefreshCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { discoverMovies, getMovieGenres } from '../../api/movieApi';
import { useAppContext } from '../../context/PreferencesContext';
import { useWatchlist } from '../../hooks/useWatchlist';
import { filterSafeMovies } from '../../services/contentFilter';
import {
  getReleaseDateRangeForPeriod,
  MOOD_PRESETS,
  type ReleasePeriodPreset,
} from '../../services/recommendationService';
import type { Genre, MovieSummary, SupportedLanguageCode } from '../../types/movie';
import {
  ALL_SUPPORTED_LANGUAGES,
  getGenreNames,
  getLanguageLabel,
  getPosterUrl,
} from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { SafeImage } from '../../components/common/SafeImage';
import { RatingBadge } from '../../components/common/RatingBadge';
import { EmptyState, ErrorState } from '../../components/common/StateFeedback';

export const MoviePickerPage: React.FC = () => {
  const { blockedIdsSet, pushToast } = useAppContext();
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();

  const [language, setLanguage] = useState<'all' | 'indian' | SupportedLanguageCode>('all');
  const [genreId, setGenreId] = useState<string>('');
  const [moodId, setMoodId] = useState<string>('');
  const [period, setPeriod] = useState<ReleasePeriodPreset>('all');
  const [minRating, setMinRating] = useState<number>(6.5);

  const [genres, setGenres] = useState<Genre[]>([]);
  const [pickedMovie, setPickedMovie] = useState<MovieSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noMatch, setNoMatch] = useState(false);

  const shownIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const controller = new AbortController();
    getMovieGenres(controller.signal)
      .then(setGenres)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const spinRoulette = async (surpriseMode = false) => {
    setLoading(true);
    setSpinning(true);
    setError(null);
    setNoMatch(false);

    try {
      const mood = MOOD_PRESETS.find((m) => m.id === moodId);
      const dateRange = getReleaseDateRangeForPeriod(period);

      let langParam: string | undefined;
      let originCountry: string | undefined;

      if (surpriseMode) {
        const surpriseLangs: SupportedLanguageCode[] = ['ml', 'ta', 'te', 'hi', 'kn', 'en'];
        const chosenLang = surpriseLangs[Math.floor(Math.random() * surpriseLangs.length)];
        langParam = chosenLang;
        if (chosenLang !== 'en') originCountry = 'IN';
      } else if (language === 'indian') {
        langParam = 'ml|ta|te|hi|kn';
        originCountry = 'IN';
      } else if (language !== 'all') {
        langParam = language;
        if (language !== 'en') originCountry = 'IN';
      }

      const genreParam =
        !surpriseMode && genreId
          ? genreId
          : !surpriseMode && mood
            ? mood.genreIds.join('|')
            : undefined;

      const effectiveMinRating = surpriseMode
        ? 7.0
        : Math.max(minRating, mood?.minRating ?? 0);

      // Query page 1 first to discover total_pages, then pick a random page among top pages for variety
      const firstPage = await discoverMovies({
        with_original_language: langParam,
        origin_country: originCountry,
        with_genres: genreParam,
        release_date_gte: surpriseMode ? undefined : dateRange.gte,
        release_date_lte: surpriseMode ? undefined : dateRange.lte,
        vote_average_gte: effectiveMinRating > 0 ? effectiveMinRating : undefined,
        vote_count_gte: 30,
        sort_by: mood?.sortBy ?? 'popularity.desc',
        page: 1,
      });

      const maxSamplePage = Math.min(firstPage.total_pages || 1, 8);
      const randomPage = maxSamplePage > 1 ? Math.floor(Math.random() * maxSamplePage) + 1 : 1;

      const targetRes =
        randomPage === 1
          ? firstPage
          : await discoverMovies({
              with_original_language: langParam,
              origin_country: originCountry,
              with_genres: genreParam,
              release_date_gte: surpriseMode ? undefined : dateRange.gte,
              release_date_lte: surpriseMode ? undefined : dateRange.lte,
              vote_average_gte: effectiveMinRating > 0 ? effectiveMinRating : undefined,
              vote_count_gte: 30,
              sort_by: mood?.sortBy ?? 'popularity.desc',
              page: randomPage,
            });

      let candidates = filterSafeMovies(targetRes.results, blockedIdsSet);
      if (candidates.length === 0) {
        candidates = filterSafeMovies(firstPage.results, blockedIdsSet);
      }

      if (candidates.length === 0) {
        setPickedMovie(null);
        setNoMatch(true);
        setLoading(false);
        setSpinning(false);
        return;
      }

      const unseen = candidates.filter((m) => !shownIdsRef.current.has(m.id));
      const pool = unseen.length > 0 ? unseen : candidates;
      if (unseen.length === 0) {
        shownIdsRef.current.clear();
      }

      const chosen = pool[Math.floor(Math.random() * pool.length)]!;
      shownIdsRef.current.add(chosen.id);

      // Brief spin reveal animation
      window.setTimeout(() => {
        setPickedMovie(chosen);
        setLoading(false);
        setSpinning(false);
      }, 450);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to pick a movie.');
      setLoading(false);
      setSpinning(false);
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Interactive Discovery Roulette
          </span>
          <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface mt-1">
            Movie Picker
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Set your language, mood, era, and rating bar—then spin the reel to pick your next
            screening without repeating recent picks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => spinRoulette(true)}
          disabled={loading}
          className="cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-secondary text-on-secondary text-sm font-bold cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          Surprise Me!
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Filter Console */}
        <div className="lg:col-span-5 rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 space-y-5">
          <h2 className="font-headline text-xl font-semibold text-on-surface">
            Curate Your Spin
          </h2>

          <div>
            <label htmlFor="picker-lang" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Language / Industry
            </label>
            <select
              id="picker-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as typeof language)}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2.5 text-sm text-on-surface"
            >
              <option value="all">All Supported Languages</option>
              <option value="indian">All Indian Cinema (ML / TA / TE / HI / KN)</option>
              {ALL_SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.industry})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Mood &amp; Tone
            </span>
            <div className="grid grid-cols-2 gap-2">
              {MOOD_PRESETS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMoodId((prev) => (prev === m.id ? '' : m.id))}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    moodId === m.id
                      ? 'bg-primary-container text-on-primary-container border-primary-container'
                      : 'bg-surface-container text-on-surface border-outline-variant/30 hover:border-primary/40'
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className="text-[10px] opacity-80 line-clamp-1">{m.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="picker-genre" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                Specific Genre
              </label>
              <select
                id="picker-genre"
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2.5 text-sm text-on-surface"
              >
                <option value="">Any Genre</option>
                {genres.map((g) => (
                  <option key={g.id} value={String(g.id)}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="picker-period" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                Release Period
              </label>
              <select
                id="picker-period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as ReleasePeriodPreset)}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2.5 text-sm text-on-surface"
              >
                <option value="all">All Eras</option>
                <option value="recent">Recent (2023+)</option>
                <option value="2020s">2020s</option>
                <option value="2010s">2010s</option>
                <option value="2000s">2000s</option>
                <option value="classics">Classics (Pre-2000)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="picker-rating" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Minimum TMDb Rating: <span className="text-primary font-bold">{minRating.toFixed(1)}+</span>
            </label>
            <input
              id="picker-rating"
              type="range"
              min={0}
              max={8.5}
              step={0.5}
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>

          <button
            type="button"
            onClick={() => spinRoulette(false)}
            disabled={loading}
            className="cinescope-btn-lift w-full py-3.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Dices className="w-5 h-5" />
            )}
            {loading ? 'Spinning the Reel...' : 'Spin Movie Roulette'}
          </button>
        </div>

        {/* Right: Roulette Reveal Stage */}
        <div className="lg:col-span-7">
          {error ? (
            <ErrorState message={error} onRetry={() => spinRoulette(false)} />
          ) : noMatch ? (
            <EmptyState
              title="No Safe Movies Matched Those Criteria"
              description="Try lowering the minimum rating or broadening the language and release period."
              actionLabel="Try Surprise Me Instead"
              onAction={() => spinRoulette(true)}
            />
          ) : !pickedMovie && !loading ? (
            <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-10 md:p-14 text-center flex flex-col items-center justify-center min-h-[420px]">
              <motion.div
                animate={{ rotate: spinning ? 360 : 0 }}
                transition={{ duration: 0.6 }}
                className="w-20 h-20 rounded-full bg-primary-container/15 text-primary flex items-center justify-center mb-5 border border-primary-container/30"
              >
                <Shuffle className="w-9 h-9" />
              </motion.div>
              <h2 className="font-headline text-2xl font-semibold text-on-surface mb-2">
                Ready to Roll the Projector
              </h2>
              <p className="text-sm text-on-surface-variant max-w-md mb-6">
                Choose your preferences on the left and press <strong>Spin Movie Roulette</strong>,
                or hit <strong>Surprise Me!</strong> for a curated random pick across Indian and
                Hollywood cinema.
              </p>
              <button
                type="button"
                onClick={() => spinRoulette(false)}
                className="cinescope-btn-lift px-6 py-3 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm cursor-pointer"
              >
                Pick a Random Movie
              </button>
            </div>
          ) : loading ? (
            <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-12 flex flex-col items-center justify-center min-h-[420px] gap-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                className="w-16 h-16 rounded-full border-4 border-primary-container/30 border-t-primary-container"
              />
              <p className="font-headline text-xl text-on-surface">
                Spinning the CineScope Archive...
              </p>
            </div>
          ) : pickedMovie ? (
            <motion.div
              key={pickedMovie.id}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl bg-surface-container-low border border-primary-container/40 p-6 md:p-8 shadow-2xl space-y-6"
            >
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="w-44 sm:w-52 aspect-[2/3] rounded-xl overflow-hidden bg-surface-container shrink-0 mx-auto sm:mx-0 shadow-xl">
                  <SafeImage
                    src={getPosterUrl(pickedMovie.poster_path, 'w500')}
                    alt={pickedMovie.title}
                    fallbackLabel={pickedMovie.title}
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold uppercase">
                        Selected For You
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-xs font-semibold text-primary">
                        {getLanguageLabel(pickedMovie.original_language)}
                      </span>
                      <RatingBadge rating={pickedMovie.vote_average} size="md" />
                    </div>

                    <h2 className="font-headline text-3xl font-bold text-on-surface">
                      {pickedMovie.title}
                    </h2>

                    <p className="text-xs font-semibold text-on-surface-variant">
                      {getReleaseYear(pickedMovie.release_date)} •{' '}
                      {getGenreNames(pickedMovie.genre_ids, 3).join(' / ') || 'Feature Film'}
                    </p>

                    <p className="text-sm text-on-surface-variant leading-relaxed">
                      {pickedMovie.overview || 'Explore full cast, trailers, and reviews.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link
                      to={`/movie/${pickedMovie.id}`}
                      className="cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm"
                    >
                      <Film className="w-4 h-4" />
                      Open Details
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        if (isInWatchlist(pickedMovie.id)) {
                          removeFromWatchlist(pickedMovie.id, pickedMovie.title);
                        } else {
                          addToWatchlist(pickedMovie, 'plan_to_watch');
                        }
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-sm font-semibold text-on-surface border border-outline-variant/35 cursor-pointer"
                    >
                      {isInWatchlist(pickedMovie.id) ? (
                        <>
                          <BookmarkCheck className="w-4 h-4 text-secondary" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4 text-primary" />
                          Add to Watchlist
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        pushToast('Spinning for another pick...', 'info');
                        spinRoulette(false);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container border border-outline-variant/35 hover:border-primary/50 text-sm font-semibold text-on-surface cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 text-primary" />
                      Show Another
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

