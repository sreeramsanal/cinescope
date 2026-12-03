import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Search, X } from 'lucide-react';
import { searchMovies } from '../../api/movieApi';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { MovieSummary } from '../../types/movie';
import { getLanguageLabel, getPosterUrl } from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { SafeImage } from './SafeImage';
import { RatingBadge } from './RatingBadge';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 320);
  const [results, setResults] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { blockedIdsSet } = useAppContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    searchMovies(trimmed, 1, undefined, controller.signal)
      .then((res) => {
        setResults(filterSafeMovies(res.results, blockedIdsSet).slice(0, 8));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Search failed.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, open, blockedIdsSet]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    navigate(`/discover?q=${encodeURIComponent(query.trim())}`);
  };

  const handleSelectMovie = (movieId: number) => {
    onClose();
    navigate(`/movie/${movieId}`);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick film search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-surface-container-low border border-outline-variant/40 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 px-4 py-3.5 border-b border-outline-variant/30 bg-surface-container-lowest"
        >
          <Search className="w-5 h-5 text-primary shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Malayalam, Tamil, Telugu, Hindi, Kannada, or Hollywood films..."
            className="flex-1 bg-transparent text-sm sm:text-base text-on-surface placeholder:text-outline focus:outline-none"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {error ? (
            <p className="p-4 text-xs sm:text-sm text-error text-center">{error}</p>
          ) : !query.trim() ? (
            <div className="p-6 text-center text-xs sm:text-sm text-on-surface-variant">
              Type a movie title to search TMDb instantly, or press Enter for full filters in{' '}
              <span className="text-primary font-semibold">Discover</span>.
            </div>
          ) : !loading && results.length === 0 ? (
            <div className="p-6 text-center text-sm text-on-surface-variant">
              No safe matching movies found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1.5">
              {results.map((movie) => (
                <button
                  key={movie.id}
                  type="button"
                  onClick={() => handleSelectMovie(movie.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-container-high transition text-left cursor-pointer"
                >
                  <div className="w-11 h-16 rounded-lg overflow-hidden bg-surface-container shrink-0">
                    <SafeImage
                      src={getPosterUrl(movie.poster_path, 'w185')}
                      alt={movie.title}
                      fallbackLabel={movie.title}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-on-surface truncate">
                      {movie.title}
                    </div>
                    <div className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-2">
                      <span>{getReleaseYear(movie.release_date)}</span>
                      <span>•</span>
                      <span>{getLanguageLabel(movie.original_language)}</span>
                    </div>
                  </div>
                  <RatingBadge rating={movie.vote_average} />
                </button>
              ))}
            </div>
          )}
        </div>

        {query.trim() && (
          <div className="px-4 py-2.5 border-t border-outline-variant/25 bg-surface-container flex items-center justify-between">
            <span className="text-xs text-on-surface-variant">
              Want language, year, or rating filters?
            </span>
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              <span>View all results in Discover</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

