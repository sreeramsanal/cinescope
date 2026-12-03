import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import type { MovieSummary } from '../../types/movie';
import { MovieCard } from './MovieCard';
import { CarouselSkeleton, ErrorState } from '../common/StateFeedback';

interface MovieCarouselProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  movies: MovieSummary[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  viewAllTo?: string;
  viewAllLabel?: string;
  accentDot?: boolean;
}

export const MovieCarousel: React.FC<MovieCarouselProps> = ({
  title,
  eyebrow,
  subtitle,
  movies,
  loading = false,
  error = null,
  onRetry,
  viewAllTo,
  viewAllLabel = 'Explore All',
  accentDot = false,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.75, 280);
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section className="w-full max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-6 md:py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          {eyebrow && (
            <div className="flex items-center gap-2 mb-1">
              {accentDot && (
                <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse" />
              )}
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                {eyebrow}
              </span>
            </div>
          )}
          <h2 className="font-headline text-2xl md:text-3xl font-semibold text-on-surface tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-on-surface-variant mt-1 max-w-2xl">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-end">
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface-variant hover:text-primary border border-outline-variant/30 transition mr-1"
            >
              <span>{viewAllLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => scrollTrack('prev')}
            aria-label={`Scroll ${title} left`}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/30 flex items-center justify-center text-on-surface-variant hover:text-primary transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack('next')}
            aria-label={`Scroll ${title} right`}
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/30 flex items-center justify-center text-on-surface-variant hover:text-primary transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading ? (
        <CarouselSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} compact />
      ) : movies.length === 0 ? (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/20 p-6 text-sm text-on-surface-variant">
          No eligible titles found in this section right now.
        </div>
      ) : (
        <div
          ref={trackRef}
          className="flex items-stretch gap-4 overflow-x-auto pb-3 scroll-smooth scrollbar-hide snap-x snap-mandatory"
        >
          {movies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              className="snap-start shrink-0 w-44 sm:w-52 md:w-56"
            />
          ))}
        </div>
      )}
    </section>
  );
};

