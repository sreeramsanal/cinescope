import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Heart,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { searchMovies } from '../../api/movieApi';
import { useWatchlist } from '../../hooks/useWatchlist';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { MovieSummary } from '../../types/movie';
import type { WatchStatus } from '../../types/storage';
import {
  ALL_SUPPORTED_LANGUAGES,
  getLanguageLabel,
  getPosterUrl,
} from '../../utils/formatting';
import { getReleaseYear } from '../../utils/date';
import { SafeImage } from '../../components/common/SafeImage';
import { RatingBadge } from '../../components/common/RatingBadge';
import { EmptyState } from '../../components/common/StateFeedback';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

type CategoryTab = 'all' | WatchStatus | 'favourites';

export const WatchlistPage: React.FC = () => {
  const {
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    updateStatus,
    toggleFavouriteById,
    isInWatchlist,
  } = useWatchlist();
  const { blockedIdsSet } = useAppContext();

  const [activeTab, setActiveTab] = useState<CategoryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'added' | 'rating' | 'release'>('added');
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string } | null>(null);

  // Quick Add modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const debouncedAddSearch = useDebounce(addSearch, 350);
  const [addResults, setAddResults] = useState<MovieSummary[]>([]);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    if (!addModalOpen || !debouncedAddSearch.trim()) {
      setAddResults([]);
      setAddError(null);
      return;
    }
    const controller = new AbortController();
    setAddLoading(true);
    setAddError(null);
    searchMovies(debouncedAddSearch, 1, undefined, controller.signal)
      .then((res) => {
        setAddResults(filterSafeMovies(res.results, blockedIdsSet).slice(0, 8));
        setAddLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setAddError(err instanceof Error ? err.message : 'Unable to search TMDb.');
        setAddLoading(false);
      });
    return () => controller.abort();
  }, [addModalOpen, debouncedAddSearch, blockedIdsSet]);

  const counts = useMemo(
    () => ({
      all: watchlist.length,
      plan_to_watch: watchlist.filter((w) => w.status === 'plan_to_watch').length,
      watching: watchlist.filter((w) => w.status === 'watching').length,
      watched: watchlist.filter((w) => w.status === 'watched').length,
      favourites: watchlist.filter((w) => w.isFavourite).length,
    }),
    [watchlist]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = watchlist.filter((item) => {
      if (activeTab === 'favourites' && !item.isFavourite) return false;
      if (activeTab !== 'all' && activeTab !== 'favourites' && item.status !== activeTab) {
        return false;
      }
      if (langFilter !== 'all' && item.originalLanguage !== langFilter) return false;
      if (q && !item.title.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'rating') {
      list = [...list].sort((a, b) => b.voteAverage - a.voteAverage);
    } else if (sortBy === 'release') {
      list = [...list].sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''));
    } else {
      list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    }
    return list;
  }, [watchlist, activeTab, langFilter, searchQuery, sortBy]);

  const tabs: { id: CategoryTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Saved', count: counts.all },
    { id: 'plan_to_watch', label: 'Plan to Watch', count: counts.plan_to_watch },
    { id: 'watching', label: 'Watching', count: counts.watching },
    { id: 'watched', label: 'Watched', count: counts.watched },
    { id: 'favourites', label: 'Favourites', count: counts.favourites },
  ];

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      {/* Header */}
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            LocalStorage Cinema Vault
          </span>
          <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface mt-1">
            My Watchlist
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Organize films across Plan to Watch, Watching, Watched, and Favourites — stored
            persistently in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container text-sm font-bold self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Movie to Watchlist
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === tab.id
                ? 'bg-primary-container text-on-primary-container shadow-sm'
                : 'bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/30'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Search, Language & Sort Controls */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved titles..."
            className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/40 pl-10 pr-4 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <select
          aria-label="Filter watchlist by language"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
          className="rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2.5 text-sm text-on-surface"
        >
          <option value="all">All Languages</option>
          {ALL_SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort watchlist"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2.5 text-sm text-on-surface"
        >
          <option value="added">Recently Added</option>
          <option value="rating">Highest TMDb Rating</option>
          <option value="release">Newest Release Date</option>
        </select>
      </div>

      {/* Watchlist Items */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-8 h-8" />}
          title={
            watchlist.length === 0
              ? 'Your Projection Hall Awaits Its First Reel'
              : 'No Saved Films Match These Filters'
          }
          description={
            watchlist.length === 0
              ? 'Add films from Discover, Home, or click "Add Movie to Watchlist" to start building your personal screening queue.'
              : 'Try switching tabs or clearing your search and language filters.'
          }
          actionLabel={watchlist.length === 0 ? 'Add Movie to Watchlist' : 'Show All Saved'}
          onAction={() => {
            if (watchlist.length === 0) {
              setAddModalOpen(true);
            } else {
              setActiveTab('all');
              setSearchQuery('');
              setLangFilter('all');
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((entry) => (
            <div
              key={entry.movieId}
              className="flex flex-col rounded-2xl bg-surface-container-low border border-outline-variant/25 overflow-hidden shadow-md"
            >
              <Link to={`/movie/${entry.movieId}`} className="flex gap-4 p-4 hover:bg-surface-container transition">
                <div className="w-20 aspect-[2/3] rounded-lg overflow-hidden bg-surface-container shrink-0">
                  <SafeImage
                    src={getPosterUrl(entry.posterPath, 'w185')}
                    alt={entry.title}
                    fallbackLabel={entry.title}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container-high text-primary">
                        {getLanguageLabel(entry.originalLanguage)}
                      </span>
                      <RatingBadge rating={entry.voteAverage} />
                    </div>
                    <h3 className="font-headline text-base font-semibold text-on-surface line-clamp-2">
                      {entry.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {getReleaseYear(entry.releaseDate)}
                    </p>
                  </div>
                </div>
              </Link>

              <div className="px-4 py-3 bg-surface-container border-t border-outline-variant/20 flex items-center justify-between gap-2">
                <select
                  aria-label={`Watch status for ${entry.title}`}
                  value={entry.status}
                  onChange={(e) => updateStatus(entry.movieId, e.target.value as WatchStatus)}
                  className="rounded-lg bg-surface-container-lowest border border-outline-variant/35 px-2.5 py-1.5 text-xs font-semibold text-on-surface"
                >
                  <option value="plan_to_watch">Plan to Watch</option>
                  <option value="watching">Watching</option>
                  <option value="watched">Watched</option>
                </select>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleFavouriteById(entry.movieId)}
                    aria-label={entry.isFavourite ? 'Remove from favourites' : 'Mark favourite'}
                    className={`p-2 rounded-lg border transition cursor-pointer ${
                      entry.isFavourite
                        ? 'bg-tertiary/20 text-tertiary border-tertiary/40'
                        : 'bg-surface-container-lowest text-on-surface-variant hover:text-tertiary border-outline-variant/30'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${entry.isFavourite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ id: entry.movieId, title: entry.title })}
                    aria-label={`Remove ${entry.title}`}
                    className="p-2 rounded-lg bg-surface-container-lowest text-on-surface-variant hover:text-error border border-outline-variant/30 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Movie Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 backdrop-blur-sm p-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Add movie to watchlist"
        >
          <div className="w-full max-w-xl rounded-2xl bg-surface-container-low border border-outline-variant/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/25">
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Add Movie to Watchlist
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-container-high cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="Search TMDb by title..."
                  className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/40 pl-10 pr-4 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="max-h-80 overflow-y-auto space-y-2">
                {addLoading ? (
                  <div className="py-8 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : addError ? (
                  <p className="text-xs text-error p-3">{addError}</p>
                ) : addResults.length === 0 ? (
                  <p className="text-xs text-on-surface-variant text-center py-6">
                    {addSearch.trim()
                      ? 'No safe matching movies found.'
                      : 'Start typing a film title to search TMDb.'}
                  </p>
                ) : (
                  addResults.map((m) => {
                    const saved = isInWatchlist(m.id);
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-container border border-outline-variant/25"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-14 rounded overflow-hidden shrink-0">
                            <SafeImage
                              src={getPosterUrl(m.poster_path, 'w185')}
                              alt={m.title}
                              fallbackLabel={m.title}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-on-surface truncate">
                              {m.title}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {getReleaseYear(m.release_date)} •{' '}
                              {getLanguageLabel(m.original_language)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={saved}
                          onClick={() => addToWatchlist(m, 'plan_to_watch')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${
                            saved
                              ? 'bg-secondary/20 text-secondary cursor-default'
                              : 'bg-primary-container text-on-primary-container hover:brightness-110'
                          }`}
                        >
                          {saved ? 'Saved' : '+ Add'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove from Watchlist"
        description={`Remove "${deleteTarget?.title}" from your local watchlist?`}
        confirmLabel="Remove"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) removeFromWatchlist(deleteTarget.id, deleteTarget.title);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

