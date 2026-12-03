import React from 'react';
import { AlertTriangle, CheckCircle2, Film, Info, KeyRound, RefreshCw, X } from 'lucide-react';
import { useAppContext } from '../../context/PreferencesContext';
import { isTmdbConfigured } from '../../api/tmdbClient';

export const PosterSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="flex flex-col rounded-xl bg-surface-container-low overflow-hidden border border-outline-variant/20"
      >
        <div className="aspect-[2/3] w-full skeleton-shimmer" />
        <div className="p-3 space-y-2">
          <div className="h-4 w-3/4 rounded skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        </div>
      </div>
    ))}
  </div>
);

export const CarouselSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="flex gap-4 overflow-hidden">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="shrink-0 w-48 sm:w-56 md:w-60 rounded-xl bg-surface-container-low overflow-hidden border border-outline-variant/20"
      >
        <div className="aspect-[2/3] w-full skeleton-shimmer" />
        <div className="p-3 space-y-2">
          <div className="h-4 w-3/4 rounded skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        </div>
      </div>
    ))}
  </div>
);

export const DetailsSkeleton: React.FC = () => (
  <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-10 space-y-8">
    <div className="h-[420px] w-full rounded-2xl skeleton-shimmer" />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        <div className="h-8 w-1/3 rounded skeleton-shimmer" />
        <div className="h-32 w-full rounded-xl skeleton-shimmer" />
      </div>
      <div className="h-64 w-full rounded-xl skeleton-shimmer" />
    </div>
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}) => (
  <div className="w-full rounded-2xl bg-surface-container-low border border-outline-variant/30 p-8 md:p-12 flex flex-col items-center justify-center text-center">
    <div className="w-16 h-16 rounded-2xl bg-primary-container/15 text-primary flex items-center justify-center mb-4">
      {icon ?? <Film className="w-8 h-8" />}
    </div>
    <h3 className="font-headline text-2xl font-semibold text-on-surface mb-2">{title}</h3>
    <p className="text-sm md:text-base text-on-surface-variant max-w-md mb-6 leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="cinescope-btn-lift px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-semibold text-sm cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry, compact = false }) => {
  const tokenMissing = !isTmdbConfigured();

  return (
    <div
      className={`w-full rounded-2xl bg-surface-container-low border border-error/30 ${
        compact ? 'p-5' : 'p-8 md:p-12'
      } flex flex-col items-center text-center`}
    >
      <div className="w-12 h-12 rounded-xl bg-error/15 text-error flex items-center justify-center mb-3">
        {tokenMissing ? <KeyRound className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
      </div>
      <h3 className="font-headline text-lg md:text-xl font-semibold text-on-surface mb-2">
        {tokenMissing ? 'TMDb API Token Required' : 'Unable to Load Cinema Data'}
      </h3>
      <p className="text-sm text-on-surface-variant max-w-lg mb-4 leading-relaxed">{message}</p>
      {tokenMissing && (
        <div className="text-xs text-left bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4 mb-5 max-w-lg w-full space-y-1.5 text-on-surface-variant">
          <p className="font-semibold text-on-surface">Local Setup:</p>
          <p>
            1. Copy <code className="px-1.5 py-0.5 rounded bg-surface-container">.env.example</code>{' '}
            to <code className="px-1.5 py-0.5 rounded bg-surface-container">.env</code>
          </p>
          <p>
            2. Set{' '}
            <code className="px-1.5 py-0.5 rounded bg-surface-container">
              VITE_TMDB_READ_ACCESS_TOKEN
            </code>{' '}
            with your TMDb API v3 Read Access Token.
          </p>
          <p>3. Restart the Vite dev server.</p>
        </div>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-container text-on-primary-container font-semibold text-sm hover:brightness-110 transition cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Request
        </button>
      )}
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAppContext();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'border-secondary/40 bg-surface-container-high text-on-surface'
            : toast.tone === 'error'
              ? 'border-error/40 bg-surface-container-high text-error'
              : toast.tone === 'warning'
                ? 'border-primary-container/50 bg-surface-container-high text-primary'
                : 'border-outline-variant/40 bg-surface-container-high text-on-surface';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl ${toneClasses}`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
            ) : toast.tone === 'warning' || toast.tone === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-primary shrink-0" />
            )}
            <p className="text-xs sm:text-sm font-medium flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg hover:bg-surface-container-highest/60 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

