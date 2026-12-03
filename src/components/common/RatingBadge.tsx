import React from 'react';
import { Star } from 'lucide-react';
import { formatRating } from '../../utils/formatting';

interface RatingBadgeProps {
  rating?: number | null;
  size?: 'sm' | 'md';
  className?: string;
}

export const RatingBadge: React.FC<RatingBadgeProps> = ({
  rating,
  size = 'sm',
  className = '',
}) => {
  const num = typeof rating === 'number' && !Number.isNaN(rating) ? rating : 0;
  const label = formatRating(num);

  let tierClass =
    'bg-surface-container-highest/90 text-on-surface-variant border-outline-variant/40';
  if (num >= 8.0) {
    tierClass = 'bg-secondary/20 text-secondary border-secondary/40';
  } else if (num >= 7.0) {
    tierClass = 'bg-primary-container/20 text-primary border-primary-container/40';
  }

  const sizeClass =
    size === 'md' ? 'px-3 py-1 text-xs gap-1.5' : 'px-2 py-0.5 text-[11px] gap-1';

  return (
    <span
      className={`inline-flex items-center font-bold rounded-md border backdrop-blur-md shadow-sm ${tierClass} ${sizeClass} ${className}`}
    >
      <Star className={`${size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'} fill-current`} />
      <span>{label}</span>
    </span>
  );
};

