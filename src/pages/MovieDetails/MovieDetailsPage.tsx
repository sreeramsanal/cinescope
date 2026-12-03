import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Globe,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  PlayCircle,
  Scale,
  Star,
  Tv,
  X,
} from 'lucide-react';
import { useMovieDetails } from '../../hooks/useMovieDetails';
import { useWatchlist } from '../../hooks/useWatchlist';
import { useMovieDiary } from '../../hooks/useMovieDiary';
import { usePreferences } from '../../hooks/usePreferences';
import {
  formatVoteCount,
  getBackdropUrl,
  getLanguageLabel,
  getPosterUrl,
} from '../../utils/formatting';
import { formatReleaseDate, formatRuntime, getReleaseYear, getTodayIsoDate } from '../../utils/date';
import { SafeImage } from '../../components/common/SafeImage';
import { RatingBadge } from '../../components/common/RatingBadge';
import { DetailsSkeleton, ErrorState } from '../../components/common/StateFeedback';
import { FinancialSection } from '../../components/financial/FinancialSection';
import { CastCarousel } from '../../components/cast/CastCarousel';
import { MovieCarousel } from '../../components/movies/MovieCarousel';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const MovieDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const movieId = id ? Number(id) : null;
  const navigate = useNavigate();

  const { movie, loading, error, retry } = useMovieDetails(movieId);
  const { getEntry, addToWatchlist, removeFromWatchlist, toggleFavourite } = useWatchlist();
  const { addDiaryEntry, getPersonalReview, savePersonalReview } = useMovieDiary();
  const { preferences, reportHideMovie } = usePreferences();

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [selectedVideoKey, setSelectedVideoKey] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [confirmHideOpen, setConfirmHideOpen] = useState(false);

  // Local review & watched modal state
  const existingReview = movieId ? getPersonalReview(movieId) : undefined;
  const [localRating, setLocalRating] = useState<number>(existingReview?.rating ?? 8);
  const [localReviewText, setLocalReviewText] = useState<string>(existingReview?.reviewText ?? '');
  const [watchedModalOpen, setWatchedModalOpen] = useState(false);
  const [watchedDate, setWatchedDate] = useState(getTodayIsoDate());

  useEffect(() => {
    setLocalRating(existingReview?.rating ?? 8);
    setLocalReviewText(existingReview?.reviewText ?? '');
    setTrailerOpen(false);
    setSelectedVideoKey(null);
    setLightboxImage(null);
  }, [movieId, existingReview?.rating, existingReview?.reviewText]);

  const watchlistEntry = movie ? getEntry(movie.id) : undefined;

  const trailers = useMemo(() => {
    const all = movie?.videos?.results ?? [];
    return all
      .filter((v) => v.site === 'YouTube' && Boolean(v.key))
      .sort((a, b) => {
        const aScore = (a.type === 'Trailer' ? 4 : 0) + (a.official ? 2 : 0);
        const bScore = (b.type === 'Trailer' ? 4 : 0) + (b.official ? 2 : 0);
        return bScore - aScore;
      });
  }, [movie?.videos?.results]);

  const primaryTrailer = trailers[0] ?? null;

  const regionProviders = useMemo(() => {
    const allRegions = movie?.['watch/providers']?.results;
    if (!allRegions) return null;
    return allRegions[preferences.watchRegion] ?? allRegions['IN'] ?? allRegions['US'] ?? null;
  }, [movie, preferences.watchRegion]);

  const activeRegionCode = useMemo(() => {
    const allRegions = movie?.['watch/providers']?.results;
    if (!allRegions) return preferences.watchRegion;
    if (allRegions[preferences.watchRegion]) return preferences.watchRegion;
    if (allRegions['IN']) return 'IN';
    if (allRegions['US']) return 'US';
    return preferences.watchRegion;
  }, [movie, preferences.watchRegion]);

  if (loading) return <DetailsSkeleton />;
  if (error || !movie) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-12">
        <ErrorState message={error ?? 'Movie not found.'} onRetry={retry} />
      </div>
    );
  }

  const backdropUrl = getBackdropUrl(movie.backdrop_path, 'original');
  const posterUrl = getPosterUrl(movie.poster_path, 'w500');
  const backdrops = movie.images?.backdrops ?? [];
  const posters = movie.images?.posters ?? [];
  const tmdbReviews = movie.reviews?.results ?? [];

  const handleSaveLocalReview = (e: React.FormEvent) => {
    e.preventDefault();
    savePersonalReview(movie.id, localRating, localReviewText);
  };

  const handleMarkWatchedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addDiaryEntry(movie, {
      watchedDate,
      personalRating: localRating,
      reviewText: localReviewText,
    });
    setWatchedModalOpen(false);
  };

  return (
    <div className="w-full pb-16">
      {/* 1. CINEMATIC HERO HEADER */}
      <section className="relative w-full min-h-[540px] flex items-end overflow-hidden border-b border-outline-variant/25">
        {backdropUrl && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${backdropUrl}')` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-surface/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-transparent" />

        <div className="relative z-10 w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            {/* Poster (2:3) */}
            <div className="lg:col-span-3 max-w-[260px] mx-auto lg:mx-0 w-full">
              <div className="aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-outline-variant/40 bg-surface-container-lowest">
                <SafeImage
                  src={posterUrl}
                  alt={`${movie.title} poster`}
                  fallbackLabel={movie.title}
                />
              </div>
            </div>

            {/* Movie Header Details */}
            <div className="lg:col-span-9 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold uppercase tracking-wider">
                  {getLanguageLabel(movie.original_language)}
                </span>
                <RatingBadge rating={movie.vote_average} size="md" />
                <span className="text-xs text-on-surface-variant font-medium">
                  ({formatVoteCount(movie.vote_count)} votes)
                </span>
                {movie.status && (
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-xs font-semibold text-on-surface-variant border border-outline-variant/30">
                    {movie.status}
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-headline text-3xl sm:text-4xl md:text-5xl font-bold text-on-surface tracking-tight">
                  {movie.title}
                </h1>
                {movie.original_title && movie.original_title !== movie.title && (
                  <p className="text-sm text-on-surface-variant mt-1">
                    Original Title: <span className="font-semibold text-on-surface">{movie.original_title}</span>
                  </p>
                )}
                {movie.tagline && (
                  <p className="font-headline italic text-base md:text-lg text-primary mt-2">
                    &ldquo;{movie.tagline}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-on-surface-variant">
                <span className="font-semibold text-on-surface">
                  {formatReleaseDate(movie.release_date)} ({getReleaseYear(movie.release_date)})
                </span>
                <span>•</span>
                <span>{formatRuntime(movie.runtime)}</span>
                <span>•</span>
                <div className="flex flex-wrap gap-1.5">
                  {movie.genres.map((g) => (
                    <span
                      key={g.id}
                      className="px-2.5 py-0.5 rounded-full bg-surface-container text-xs font-medium text-on-surface border border-outline-variant/30"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    watchlistEntry
                      ? removeFromWatchlist(movie.id, movie.title)
                      : addToWatchlist(movie, 'plan_to_watch')
                  }
                  className={`cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer ${
                    watchlistEntry
                      ? 'bg-secondary text-on-secondary'
                      : 'bg-primary-container text-on-primary-container'
                  }`}
                >
                  {watchlistEntry ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" />
                      In Watchlist ({watchlistEntry.status.replace(/_/g, ' ')})
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      Add to Watchlist
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setWatchedModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-semibold text-sm border border-outline-variant/35 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-secondary" />
                  Mark as Watched
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavourite(movie)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm border transition cursor-pointer ${
                    watchlistEntry?.isFavourite
                      ? 'bg-tertiary/20 text-tertiary border-tertiary/40'
                      : 'bg-surface-container-low hover:bg-surface-container-high text-on-surface border-outline-variant/35'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${watchlistEntry?.isFavourite ? 'fill-current' : ''}`} />
                  {watchlistEntry?.isFavourite ? 'Favourited' : 'Favourite'}
                </button>

                {primaryTrailer ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVideoKey(primaryTrailer.key);
                      setTrailerOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface font-semibold text-sm border border-outline-variant/35 transition cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4 text-primary" />
                    Watch Trailer
                  </button>
                ) : (
                  <span className="text-xs text-outline px-2">Trailer unavailable</span>
                )}

                <button
                  type="button"
                  onClick={() => navigate(`/compare?a=${movie.id}`)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface font-semibold text-sm border border-outline-variant/35 transition cursor-pointer"
                >
                  <Scale className="w-4 h-4 text-primary" />
                  Compare
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmHideOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-surface-container-low hover:bg-error/15 text-on-surface-variant hover:text-error text-xs font-semibold border border-outline-variant/30 transition cursor-pointer"
                  title="Report or hide this film"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Report / Hide
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BODY */}
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10 space-y-10">
        {/* 2. SYNOPSIS & MOVIE INFORMATION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Narrative Overview
            </span>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">Synopsis</h2>
            <p className="text-base text-on-surface-variant leading-relaxed">
              {movie.overview || 'No synopsis is currently available for this title on TMDb.'}
            </p>

            {/* Watch Providers */}
            <div className="pt-4 border-t border-outline-variant/25 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-on-surface flex items-center gap-2">
                  <Tv className="w-4 h-4 text-primary" />
                  Watch Providers ({activeRegionCode})
                </h3>
                {regionProviders?.link && (
                  <a
                    href={regionProviders.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                  >
                    View on TMDb / JustWatch <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {regionProviders &&
              (regionProviders.flatrate?.length ||
                regionProviders.rent?.length ||
                regionProviders.buy?.length ||
                regionProviders.free?.length) ? (
                <div className="space-y-3">
                  {(
                    [
                      { label: 'Stream', items: regionProviders.flatrate },
                      { label: 'Free / Ads', items: [...(regionProviders.free ?? []), ...(regionProviders.ads ?? [])] },
                      { label: 'Rent', items: regionProviders.rent },
                      { label: 'Buy', items: regionProviders.buy },
                    ] as const
                  ).map((group) =>
                    group.items && group.items.length > 0 ? (
                      <div key={group.label} className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-on-surface-variant w-20">
                          {group.label}:
                        </span>
                        {group.items.map((p) => (
                          <div
                            key={`${group.label}-${p.provider_id}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant/25 text-xs font-medium text-on-surface"
                          >
                            {p.logo_path && (
                              <img
                                src={`https://image.tmdb.org/t/p/w45${p.logo_path}`}
                                alt={p.provider_name}
                                className="w-4 h-4 rounded"
                                loading="lazy"
                              />
                            )}
                            <span>{p.provider_name}</span>
                          </div>
                        ))}
                      </div>
                    ) : null
                  )}
                  <p className="text-[11px] text-outline">
                    Streaming availability data sourced from TMDb &amp; JustWatch for region{' '}
                    {activeRegionCode}.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  No verified streaming/rental provider listings returned by TMDb for region{' '}
                  {activeRegionCode}.
                </p>
              )}
            </div>
          </div>

          {/* Movie Info Specifications */}
          <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Production Specifications
            </span>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Film Information
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant">Status</dt>
                <dd className="font-semibold text-on-surface text-right">{movie.status || 'Unknown'}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant">Release Date</dt>
                <dd className="font-semibold text-on-surface text-right">
                  {formatReleaseDate(movie.release_date)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant">Runtime</dt>
                <dd className="font-semibold text-on-surface text-right">
                  {formatRuntime(movie.runtime)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant">Original Language</dt>
                <dd className="font-semibold text-on-surface text-right">
                  {getLanguageLabel(movie.original_language)}
                </dd>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant mb-1">Spoken Languages</dt>
                <dd className="font-medium text-on-surface text-xs">
                  {movie.spoken_languages.length > 0
                    ? movie.spoken_languages.map((l) => l.english_name || l.name).join(', ')
                    : 'Not specified'}
                </dd>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant mb-1">Production Countries</dt>
                <dd className="font-medium text-on-surface text-xs">
                  {movie.production_countries.length > 0
                    ? movie.production_countries.map((c) => c.name).join(', ')
                    : 'Not specified'}
                </dd>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <dt className="text-on-surface-variant mb-1">Production Companies</dt>
                <dd className="font-medium text-on-surface text-xs">
                  {movie.production_companies.length > 0
                    ? movie.production_companies.map((c) => c.name).join(', ')
                    : 'Not specified'}
                </dd>
              </div>
              {movie.homepage && (
                <div className="pt-1">
                  <a
                    href={movie.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Official Website
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* 3. FINANCIAL INFORMATION */}
        <FinancialSection budget={movie.budget} revenue={movie.revenue} />

        {/* 4. CAST & CREW */}
        <CastCarousel
          cast={movie.credits?.cast ?? []}
          crew={movie.credits?.crew ?? []}
        />

        {/* 5. TRAILERS & IMAGES GALLERY */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-primary" />
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Trailers, Stills &amp; Posters
            </h2>
          </div>

          {trailers.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {trailers.slice(0, 4).map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => {
                    setSelectedVideoKey(video.key);
                    setTrailerOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high border border-outline-variant/30 text-xs font-semibold text-on-surface cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4 text-primary" />
                  <span>{video.name}</span>
                  <span className="text-[10px] text-outline uppercase">({video.type})</span>
                </button>
              ))}
            </div>
          )}

          {backdrops.length > 0 || posters.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {backdrops.slice(0, 4).map((img, i) => {
                const url = getBackdropUrl(img.file_path, 'w780');
                const fullUrl = getBackdropUrl(img.file_path, 'original');
                return (
                  <button
                    key={`bd-${i}`}
                    type="button"
                    onClick={() => fullUrl && setLightboxImage(fullUrl)}
                    className="aspect-video rounded-xl overflow-hidden bg-surface-container border border-outline-variant/25 hover:border-primary/50 transition cursor-pointer"
                  >
                    <SafeImage src={url} alt={`${movie.title} still ${i + 1}`} />
                  </button>
                );
              })}
              {posters.slice(0, 4).map((img, i) => {
                const url = getPosterUrl(img.file_path, 'w342');
                const fullUrl = getPosterUrl(img.file_path, 'original');
                return (
                  <button
                    key={`pt-${i}`}
                    type="button"
                    onClick={() => fullUrl && setLightboxImage(fullUrl)}
                    className="aspect-[2/3] rounded-xl overflow-hidden bg-surface-container border border-outline-variant/25 hover:border-primary/50 transition cursor-pointer"
                  >
                    <SafeImage src={url} alt={`${movie.title} poster ${i + 1}`} />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant">
              No additional stills or poster assets available on TMDb.
            </p>
          )}
        </section>

        {/* 6. REVIEWS (TMDB + LOCAL PERSONAL REVIEW) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal Local Rating & Review */}
          <form
            onSubmit={handleSaveLocalReview}
            className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-primary" />
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Your Personal Rating &amp; Review
              </h2>
            </div>
            <p className="text-xs text-on-surface-variant">
              Saved locally in your browser&apos;s LocalStorage.
            </p>

            <div>
              <label htmlFor="personal-rating-range" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Personal Score: <span className="text-primary font-bold">{localRating} / 10</span>
              </label>
              <input
                id="personal-rating-range"
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={localRating}
                onChange={(e) => setLocalRating(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label htmlFor="personal-review-box" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Personal Notes / Critique
              </label>
              <textarea
                id="personal-review-box"
                rows={4}
                value={localReviewText}
                onChange={(e) => setLocalReviewText(e.target.value)}
                placeholder="Write your thoughts on cinematography, performances, or pacing..."
                className="w-full rounded-xl bg-surface-container border border-outline-variant/40 p-3 text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-primary-container text-on-primary-container text-sm font-bold hover:brightness-110 transition cursor-pointer"
            >
              Save Local Review
            </button>
          </form>

          {/* TMDb Community Reviews */}
          <div className="lg:col-span-2 rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                TMDb Community Reviews ({tmdbReviews.length})
              </h2>
            </div>

            {tmdbReviews.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                No TMDb community reviews have been posted for this film yet.
              </p>
            ) : (
              <div className="space-y-4">
                {tmdbReviews.slice(0, 4).map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl bg-surface-container p-4 border border-outline-variant/25 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-on-surface">
                        {rev.author_details?.name || rev.author}
                      </span>
                      {rev.author_details?.rating && (
                        <RatingBadge rating={rev.author_details.rating} />
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-on-surface-variant line-clamp-5 leading-relaxed">
                      {rev.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 7. SIMILAR & RECOMMENDED MOVIES (CONTENT FILTERED) */}
      {(movie.recommendations?.results?.length ?? 0) > 0 && (
        <MovieCarousel
          eyebrow="Curated Connections"
          title="Recommended Movies"
          movies={movie.recommendations?.results ?? []}
        />
      )}
      {(movie.similar?.results?.length ?? 0) > 0 && (
        <MovieCarousel
          eyebrow="Thematic Counterparts"
          title="Similar Movies"
          movies={movie.similar?.results ?? []}
        />
      )}

      {/* Trailer Modal */}
      {trailerOpen && selectedVideoKey && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setTrailerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="YouTube trailer player"
        >
          <div
            className="w-full max-w-4xl aspect-video rounded-2xl overflow-hidden bg-black relative border border-outline-variant/40"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${selectedVideoKey}?autoplay=1`}
              title={`${movie.title} trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <button
              type="button"
              onClick={() => setTrailerOpen(false)}
              className="absolute top-3 right-3 p-2 rounded-lg bg-black/80 text-white hover:bg-black cursor-pointer"
              aria-label="Close trailer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Lightbox Image */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <img
            src={lightboxImage}
            alt="Full resolution still"
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}

      {/* Mark as Watched / Log to Diary Modal */}
      {watchedModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log watched film to diary"
        >
          <form
            onSubmit={handleMarkWatchedSubmit}
            className="w-full max-w-md rounded-2xl bg-surface-container-low border border-outline-variant/40 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl font-semibold text-on-surface flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-primary" />
                Mark as Watched
              </h3>
              <button
                type="button"
                onClick={() => setWatchedModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-container-high cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Logs <strong className="text-on-surface">{movie.title}</strong> to your Movie Diary
              and marks it Watched in your Watchlist.
            </p>
            <div>
              <label htmlFor="log-watched-date" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Watched Date
              </label>
              <input
                id="log-watched-date"
                type="date"
                value={watchedDate}
                onChange={(e) => setWatchedDate(e.target.value)}
                required
                className="w-full rounded-xl bg-surface-container border border-outline-variant/40 px-3 py-2 text-sm text-on-surface"
              />
            </div>
            <div>
              <label htmlFor="log-watched-rating" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Personal Rating: <span className="text-primary font-bold">{localRating} / 10</span>
              </label>
              <input
                id="log-watched-rating"
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={localRating}
                onChange={(e) => setLocalRating(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label htmlFor="log-watched-review" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Review / Screening Note (optional)
              </label>
              <textarea
                id="log-watched-review"
                rows={3}
                value={localReviewText}
                onChange={(e) => setLocalReviewText(e.target.value)}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/40 p-3 text-sm text-on-surface"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWatchedModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold cursor-pointer"
              >
                Save Screening
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report / Hide Confirmation */}
      <ConfirmDialog
        open={confirmHideOpen}
        title="Hide & Report Film"
        description={`Hide "${movie.title}" from all CineScope feeds and remove it from your watchlist?`}
        confirmLabel="Hide Movie"
        destructive
        onCancel={() => setConfirmHideOpen(false)}
        onConfirm={() => {
          setConfirmHideOpen(false);
          reportHideMovie(movie.id, movie.title);
          navigate('/');
        }}
      />
    </div>
  );
};
