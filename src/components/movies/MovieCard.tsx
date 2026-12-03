import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, EyeOff, Heart } from 'lucide-react';
import type { MovieSummary } from '../../types/movie';
import {
  getGenreNames,
  getLanguageLabel,
  getPosterUrl,
} from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { useWatchlist } from '../../hooks/useWatchlist';
import { usePreferences } from '../../hooks/usePreferences';
import { SafeImage } from '../common/SafeImage';
import { RatingBadge } from '../common/RatingBadge';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface MovieCardProps {
  movie: MovieSummary;
  className?: string;
  compact?: boolean;
}

export const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  className = '',
  compact = false,
}) => {
  const { getEntry, addToWatchlist, removeFromWatchlist, toggleFavourite } = useWatchlist();
  const { reportHideMovie } = usePreferences();
  const [confirmHideOpen, setConfirmHideOpen] = useState(false);

  const entry = getEntry(movie.id);
  const inWatchlist = Boolean(entry);
  const isFav = Boolean(entry?.isFavourite);
  const posterUrl = getPosterUrl(movie.poster_path, 'w500');
  const year = getReleaseYear(movie.release_date);
  const languageLabel = getLanguageLabel(movie.original_language);
  const genres = getGenreNames(movie.genre_ids, 2);

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inWatchlist) {
      removeFromWatchlist(movie.id, movie.title);
    } else {
      addToWatchlist(movie, 'plan_to_watch');
    }
  };

  const handleFavClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(movie);
  };

  const handleHideClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setConfirmHideOpen(true);
  };

  return (
    <>
      <div
        className={`group flex flex-col bg-surface-container-low rounded-xl overflow-hidden border border-outline-variant/20 hover:border-primary-container/50 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 ${className}`}
      >
        <Link to={`/movie/${movie.id}`} className="block relative">
          <div className="poster-zoom-container relative aspect-[2/3] w-full bg-surface-container-lowest">
            <SafeImage
              src={posterUrl}
              alt={`${movie.title} poster`}
              fallbackType="poster"
              fallbackLabel={movie.title}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-container-low via-transparent to-transparent opacity-80" />

            {/* Top-Right Rating */}
            <div className="absolute top-2.5 right-2.5 z-10">
              <RatingBadge rating={movie.vote_average} />
            </div>

            {/* Top-Left Quick Actions */}
            <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label={inWatchlist ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
                title={inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition cursor-pointer ${
                  inWatchlist
                    ? 'bg-primary-container text-on-primary-container shadow-md'
                    : 'bg-surface-container-lowest/80 text-on-surface hover:text-primary'
                }`}
              >
                {inWatchlist ? (
                  <BookmarkCheck className="w-4 h-4" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleFavClick}
                aria-label={isFav ? `Unfavourite ${movie.title}` : `Favourite ${movie.title}`}
                title={isFav ? 'Favourited' : 'Mark Favourite'}
                className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100 ${
                  isFav
                    ? 'opacity-100 bg-tertiary/20 text-tertiary border border-tertiary/40'
                    : 'bg-surface-container-lowest/80 text-on-surface hover:text-tertiary'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Bottom-Left Language Label + Bottom-Right Hide Action */}
            <div className="absolute bottom-2.5 inset-x-2.5 z-10 flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded bg-surface-container-high/90 backdrop-blur-md text-on-surface text-[10px] uppercase font-bold tracking-wider border border-outline-variant/30">
                {languageLabel}
              </span>

              <button
                type="button"
                onClick={handleHideClick}
                aria-label={`Hide or report ${movie.title}`}
                title="Hide / Report Movie"
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-full bg-surface-container-lowest/85 text-on-surface-variant hover:text-error flex items-center justify-center transition cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className={`${compact ? 'p-2.5' : 'p-3.5'} flex flex-col justify-between`}>
            <h3
              className="font-semibold text-sm md:text-[15px] text-on-surface truncate group-hover:text-primary transition-colors"
              title={movie.title}
            >
              {movie.title}
            </h3>
            <p className="text-xs text-on-surface-variant mt-1 truncate">
              {year}
              {genres.length > 0 ? ` • ${genres.join(' / ')}` : ''}
            </p>
          </div>
        </Link>
      </div>

      <ConfirmDialog
        open={confirmHideOpen}
        title="Hide & Report Film"
        description={`Hide "${movie.title}" from all CineScope discovery feeds, recommendations, and quizzes? You can restore hidden titles later in Preferences.`}
        confirmLabel="Hide Movie"
        destructive
        onCancel={() => setConfirmHideOpen(false)}
        onConfirm={() => {
          setConfirmHideOpen(false);
          reportHideMovie(movie.id, movie.title);
        }}
      />
    </>
  );
};

