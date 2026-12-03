import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Scale, Search, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getMovieDetailsFull, searchMovies } from '../../api/movieApi';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { MovieDetails, MovieSummary } from '../../types/movie';
import { formatUsdCompact, isFinancialValueAvailable } from '../../utils/currency';
import { formatRuntime, getReleaseYear } from '../../utils/date';
import { formatRating, formatVoteCount, getLanguageLabel, getPosterUrl } from '../../utils/formatting';
import { SafeImage } from '../../components/common/SafeImage';
import { EmptyState, ErrorState } from '../../components/common/StateFeedback';

interface MovieSelectorSlotProps {
  label: string;
  selected: MovieDetails | null;
  loading: boolean;
  onSelect: (movieId: number) => void;
  onClear: () => void;
}

const MovieSelectorSlot: React.FC<MovieSelectorSlotProps> = ({
  label,
  selected,
  loading,
  onSelect,
  onClear,
}) => {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 320);
  const [results, setResults] = useState<MovieSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const { blockedIdsSet } = useAppContext();

  useEffect(() => {
    if (!debounced.trim()) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    searchMovies(debounced, 1, undefined, controller.signal)
      .then((res) => {
        setResults(filterSafeMovies(res.results, blockedIdsSet).slice(0, 6));
        setSearching(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSearching(false);
      });
    return () => controller.abort();
  }, [debounced, blockedIdsSet]);

  return (
    <div className="rounded-2xl bg-surface-container-low border border-outline-variant/35 p-4 space-y-3 relative">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">{label}</span>
        {selected && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-error cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Change
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          Loading TMDb film details...
        </div>
      ) : selected ? (
        <div className="flex items-center gap-3">
          <div className="w-14 h-20 rounded-lg overflow-hidden shrink-0 bg-surface-container">
            <SafeImage
              src={getPosterUrl(selected.poster_path, 'w185')}
              alt={selected.title}
              fallbackLabel={selected.title}
            />
          </div>
          <div className="min-w-0">
            <Link
              to={`/movie/${selected.id}`}
              className="font-headline text-lg font-semibold text-on-surface hover:text-primary line-clamp-1"
            >
              {selected.title}
            </Link>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {getReleaseYear(selected.release_date)} •{' '}
              {getLanguageLabel(selected.original_language)}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movie to compare..."
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/40 pl-9 pr-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          {searching && (
            <div className="text-xs text-on-surface-variant flex items-center gap-1.5 px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> Searching...
            </div>
          )}
          {results.length > 0 && (
            <div className="max-h-52 overflow-y-auto space-y-1 border-t border-outline-variant/20 pt-2">
              {results.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    onSelect(m.id);
                  }}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-surface-container-high text-left cursor-pointer"
                >
                  <div className="w-8 h-12 rounded overflow-hidden shrink-0">
                    <SafeImage
                      src={getPosterUrl(m.poster_path, 'w185')}
                      alt={m.title}
                      fallbackLabel={m.title}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-on-surface truncate">{m.title}</p>
                    <p className="text-[11px] text-on-surface-variant">
                      {getReleaseYear(m.release_date)} • {getLanguageLabel(m.original_language)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [movieAId, setMovieAId] = useState<number | null>(() => {
    const p = Number(searchParams.get('a'));
    return Number.isInteger(p) && p > 0 ? p : null;
  });
  const [movieBId, setMovieBId] = useState<number | null>(() => {
    const p = Number(searchParams.get('b'));
    return Number.isInteger(p) && p > 0 ? p : null;
  });

  const [movieA, setMovieA] = useState<MovieDetails | null>(null);
  const [movieB, setMovieB] = useState<MovieDetails | null>(null);
  const [loadingA, setLoadingA] = useState(false);
  const [loadingB, setLoadingB] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!movieAId) {
      setMovieA(null);
      return;
    }
    const controller = new AbortController();
    setLoadingA(true);
    setError(null);
    getMovieDetailsFull(movieAId, controller.signal)
      .then((d) => {
        setMovieA(d);
        setLoadingA(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load Movie A.');
        setLoadingA(false);
      });
    return () => controller.abort();
  }, [movieAId]);

  useEffect(() => {
    if (!movieBId) {
      setMovieB(null);
      return;
    }
    const controller = new AbortController();
    setLoadingB(true);
    setError(null);
    getMovieDetailsFull(movieBId, controller.signal)
      .then((d) => {
        setMovieB(d);
        setLoadingB(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load Movie B.');
        setLoadingB(false);
      });
    return () => controller.abort();
  }, [movieBId]);

  const updateUrlIds = (a: number | null, b: number | null) => {
    const next: Record<string, string> = {};
    if (a) next.a = String(a);
    if (b) next.b = String(b);
    setSearchParams(next);
  };

  const getDirector = (m: MovieDetails) => {
    const dirs = m.credits?.crew.filter((c) => c.job === 'Director').map((d) => d.name) ?? [];
    return dirs.length > 0 ? dirs.join(', ') : 'N/A';
  };

  const getLeadCast = (m: MovieDetails) => {
    const cast = m.credits?.cast.slice(0, 5).map((c) => c.name) ?? [];
    return cast.length > 0 ? cast.join(', ') : 'N/A';
  };

  const formatCompareFinance = (val: number) =>
    isFinancialValueAvailable(val) ? formatUsdCompact(val) : 'N/A';

  const bothSelected = Boolean(movieA && movieB);

  const financialChartData =
    movieA && movieB
      ? [
          {
            metric: 'Production Budget (M)',
            [movieA.title]: isFinancialValueAvailable(movieA.budget)
              ? Number((movieA.budget / 1_000_000).toFixed(1))
              : 0,
            [movieB.title]: isFinancialValueAvailable(movieB.budget)
              ? Number((movieB.budget / 1_000_000).toFixed(1))
              : 0,
          },
          {
            metric: 'Reported Revenue (M)',
            [movieA.title]: isFinancialValueAvailable(movieA.revenue)
              ? Number((movieA.revenue / 1_000_000).toFixed(1))
              : 0,
            [movieB.title]: isFinancialValueAvailable(movieB.revenue)
              ? Number((movieB.revenue / 1_000_000).toFixed(1))
              : 0,
          },
        ]
      : [];

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary mb-2">
          <Scale className="w-4 h-4" />
          Side-by-Side Film Analytics
        </div>
        <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface">
          Compare Movies
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Search and select any two safe films from TMDb to compare ratings, runtime, crew, cast,
          and reported financials side-by-side.
        </p>
      </div>

      {/* Two Selection Slots */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <MovieSelectorSlot
          label="Film Slot A"
          selected={movieA}
          loading={loadingA}
          onSelect={(id) => {
            setMovieAId(id);
            updateUrlIds(id, movieBId);
          }}
          onClear={() => {
            setMovieAId(null);
            setMovieA(null);
            updateUrlIds(null, movieBId);
          }}
        />
        <MovieSelectorSlot
          label="Film Slot B"
          selected={movieB}
          loading={loadingB}
          onSelect={(id) => {
            setMovieBId(id);
            updateUrlIds(movieAId, id);
          }}
          onClear={() => {
            setMovieBId(null);
            setMovieB(null);
            updateUrlIds(movieAId, null);
          }}
        />
      </div>

      {error && <ErrorState message={error} compact />}

      {!bothSelected ? (
        <EmptyState
          icon={<Scale className="w-8 h-8" />}
          title="Select Two Films to Begin Side-by-Side Comparison"
          description="Use the search inputs above to pick Film A and Film B from TMDb (for example, RRR vs Oppenheimer, or Manjummel Boys vs Dune: Part Two)."
        />
      ) : (
        movieA &&
        movieB && (
          <div className="space-y-8">
            {/* Poster & Headline Duel */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[movieA, movieB].map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 flex gap-5 items-center"
                >
                  <div className="w-28 aspect-[2/3] rounded-xl overflow-hidden shrink-0 bg-surface-container">
                    <SafeImage
                      src={getPosterUrl(m.poster_path, 'w342')}
                      alt={m.title}
                      fallbackLabel={m.title}
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <span className="px-2.5 py-0.5 rounded bg-primary-container/20 text-primary text-[11px] font-bold uppercase">
                      {getLanguageLabel(m.original_language)}
                    </span>
                    <h2 className="font-headline text-2xl font-bold text-on-surface">
                      {m.title}
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      {getReleaseYear(m.release_date)} • {formatRuntime(m.runtime)}
                    </p>
                    <p className="text-xs text-on-surface-variant line-clamp-2">{m.overview}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Structured Comparison Matrix */}
            <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container border-b border-outline-variant/30 text-xs uppercase tracking-wider text-on-surface-variant">
                      <th className="py-3.5 px-5 w-48">Attribute</th>
                      <th className="py-3.5 px-5 text-primary">{movieA.title}</th>
                      <th className="py-3.5 px-5 text-secondary">{movieB.title}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20 text-sm">
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">
                        Release Year
                      </td>
                      <td className="py-3.5 px-5 font-semibold">{getReleaseYear(movieA.release_date)}</td>
                      <td className="py-3.5 px-5 font-semibold">{getReleaseYear(movieB.release_date)}</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">Language</td>
                      <td className="py-3.5 px-5">{getLanguageLabel(movieA.original_language)}</td>
                      <td className="py-3.5 px-5">{getLanguageLabel(movieB.original_language)}</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">Genres</td>
                      <td className="py-3.5 px-5">
                        {movieA.genres.map((g) => g.name).join(', ') || 'N/A'}
                      </td>
                      <td className="py-3.5 px-5">
                        {movieB.genres.map((g) => g.name).join(', ') || 'N/A'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">Runtime</td>
                      <td className="py-3.5 px-5">{formatRuntime(movieA.runtime)}</td>
                      <td className="py-3.5 px-5">{formatRuntime(movieB.runtime)}</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">
                        TMDb Rating
                      </td>
                      <td className="py-3.5 px-5 font-bold text-primary">
                        {formatRating(movieA.vote_average)} / 10
                      </td>
                      <td className="py-3.5 px-5 font-bold text-secondary">
                        {formatRating(movieB.vote_average)} / 10
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">
                        Vote Count
                      </td>
                      <td className="py-3.5 px-5">{formatVoteCount(movieA.vote_count)}</td>
                      <td className="py-3.5 px-5">{formatVoteCount(movieB.vote_count)}</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">
                        Production Budget
                      </td>
                      <td className="py-3.5 px-5 font-semibold">
                        {formatCompareFinance(movieA.budget)}
                      </td>
                      <td className="py-3.5 px-5 font-semibold">
                        {formatCompareFinance(movieB.budget)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">
                        Reported Box Office Revenue
                      </td>
                      <td className="py-3.5 px-5 font-semibold">
                        {formatCompareFinance(movieA.revenue)}
                      </td>
                      <td className="py-3.5 px-5 font-semibold">
                        {formatCompareFinance(movieB.revenue)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">Director</td>
                      <td className="py-3.5 px-5">{getDirector(movieA)}</td>
                      <td className="py-3.5 px-5">{getDirector(movieB)}</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-semibold text-on-surface-variant">
                        Lead Cast
                      </td>
                      <td className="py-3.5 px-5 text-xs">{getLeadCast(movieA)}</td>
                      <td className="py-3.5 px-5 text-xs">{getLeadCast(movieB)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Comparison Chart (only when at least one movie has financial data) */}
            {(isFinancialValueAvailable(movieA.budget) ||
              isFinancialValueAvailable(movieA.revenue) ||
              isFinancialValueAvailable(movieB.budget) ||
              isFinancialValueAvailable(movieB.revenue)) && (
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6">
                <h3 className="font-headline text-xl font-semibold text-on-surface mb-1">
                  Financial Comparison (USD Millions)
                </h3>
                <p className="text-xs text-on-surface-variant mb-4">
                  Unavailable TMDb figures are shown as N/A in the table above and omitted from
                  financial totals.
                </p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={financialChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                      <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1a1c20',
                          borderColor: '#534434',
                          borderRadius: '0.75rem',
                          color: '#e2e2e8',
                        }}
                      />
                      <Legend />
                      <Bar dataKey={movieA.title} fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      <Bar dataKey={movieB.title} fill="#4edea3" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};

