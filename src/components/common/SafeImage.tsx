import React, { useState } from 'react';
import { Film, User } from 'lucide-react';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackType?: 'poster' | 'backdrop' | 'profile';
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackType = 'poster',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-surface-container text-on-surface-variant/60 p-4 text-center select-none"
        role="img"
        aria-label={alt}
      >
        {fallbackType === 'profile' ? (
          <User className="w-10 h-10 mb-2 opacity-60" />
        ) : (
          <Film className="w-10 h-10 mb-2 opacity-60 text-primary/70" />
        )}
        {fallbackLabel && (
          <span className="text-xs font-medium line-clamp-2 max-w-[160px] text-on-surface-variant/80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

