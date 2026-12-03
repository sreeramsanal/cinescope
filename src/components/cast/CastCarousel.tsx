import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import type { CastMember, CrewMember } from '../../types/movie';
import { getProfileUrl } from '../../utils/formatting';
import { SafeImage } from '../common/SafeImage';

interface CastCarouselProps {
  cast: CastMember[];
  crew: CrewMember[];
}

export const CastCarousel: React.FC<CastCarouselProps> = ({ cast, crew }) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const directors = crew.filter((c) => c.job === 'Director');
  const writers = crew.filter(
    (c) =>
      c.department === 'Writing' ||
      ['Writer', 'Screenplay', 'Story', 'Dialogue'].includes(c.job)
  );
  const producers = crew.filter((c) => c.job === 'Producer');
  const cinematographers = crew.filter(
    (c) => c.job === 'Director of Photography' || c.job === 'Cinematography'
  );
  const musicDirectors = crew.filter(
    (c) =>
      c.job === 'Original Music Composer' ||
      c.job === 'Music' ||
      c.job === 'Music Director'
  );

  const dedupeNames = (list: CrewMember[]) =>
    Array.from(new Set(list.map((item) => item.name))).slice(0, 4);

  const crewHighlights = [
    { label: 'Director', names: dedupeNames(directors) },
    { label: 'Writers', names: dedupeNames(writers) },
    { label: 'Producers', names: dedupeNames(producers) },
    { label: 'Cinematographer', names: dedupeNames(cinematographers) },
    { label: 'Music Director', names: dedupeNames(musicDirectors) },
  ];

  const scrollTrack = (dir: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir === 'next' ? 420 : -420,
      behavior: 'smooth',
    });
  };

  return (
    <section className="space-y-6">
      {/* Key Crew Grid */}
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          Craft &amp; Direction
        </span>
        <h2 className="font-headline text-2xl font-semibold text-on-surface mt-1 mb-4">
          Key Crew Credits
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {crewHighlights.map((role) => (
            <div
              key={role.label}
              className="rounded-xl bg-surface-container p-4 border border-outline-variant/25"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-outline block mb-1">
                {role.label}
              </span>
              <p className="text-sm font-semibold text-on-surface">
                {role.names.length > 0 ? role.names.join(', ') : 'Not listed'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cast Carousel */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Top Billed Cast
            </h2>
          </div>
          {cast.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack('prev')}
                aria-label="Previous cast members"
                className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/30 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack('next')}
                aria-label="Next cast members"
                className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/30 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {cast.length === 0 ? (
          <p className="text-sm text-on-surface-variant">
            No cast credits available for this title.
          </p>
        ) : (
          <div
            ref={trackRef}
            className="flex gap-4 overflow-x-auto pb-3 scroll-smooth scrollbar-hide snap-x"
          >
            {cast.slice(0, 20).map((actor) => (
              <div
                key={`${actor.id}-${actor.character}`}
                className="snap-start shrink-0 w-36 sm:w-40 rounded-xl bg-surface-container-low border border-outline-variant/25 overflow-hidden"
              >
                <div className="aspect-[3/4] bg-surface-container">
                  <SafeImage
                    src={getProfileUrl(actor.profile_path, 'w185')}
                    alt={actor.name}
                    fallbackType="profile"
                    fallbackLabel={actor.name}
                  />
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold text-on-surface truncate" title={actor.name}>
                    {actor.name}
                  </p>
                  <p
                    className="text-xs text-on-surface-variant truncate mt-0.5"
                    title={actor.character}
                  >
                    {actor.character || 'Cast'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

