import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Edit3,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getMovieDetailsFull, searchMovies } from '../../api/movieApi';
import { useMovieDiary } from '../../hooks/useMovieDiary';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppContext } from '../../context/PreferencesContext';
import { filterSafeMovies } from '../../services/contentFilter';
import type { MovieSummary } from '../../types/movie';
import type { DiaryEntry } from '../../types/storage';
import { ALL_SUPPORTED_LANGUAGES, getLanguageLabel, getPosterUrl } from '../../utils/formatting';
import {
  formatMonthLabel,
  formatReleaseDate,
  formatRuntime,
  getMonthKey,
  getReleaseYear,
  getTodayIsoDate,
} from '../../utils/date';
import { SafeImage } from '../../components/common/SafeImage';
import { EmptyState } from '../../components/common/StateFeedback';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const MovieDiaryPage: React.FC = () => {
  const { diary, addDiaryEntry, updateDiaryEntry, deleteDiaryEntry } = useMovieDiary();
  const { blockedIdsSet } = useAppContext();

  const [monthFilter, setMonthFilter] = useState('all');
  const [langFilter, setLangFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Edit entry modal
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editRating, setEditRating] = useState(8);
  const [editReview, setEditReview] = useState('');

  // Log New Screening modal
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [movieSearch, setMovieSearch] = useState('');
  const debouncedSearch = useDebounce(movieSearch, 350);
  const [searchResults, setSearchResults] = useState<MovieSummary[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<MovieSummary | null>(null);
  const [logDate, setLogDate] = useState(getTodayIsoDate());
  const [logRating, setLogRating] = useState(8);
  const [logReview, setLogReview] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);

  useEffect(() => {
    if (!logModalOpen || !debouncedSearch.trim()) {
      setSearchResults([]);
      return;
    }
    const controller = new AbortController();
    setSearchLoading(true);
    searchMovies(debouncedSearch, 1, undefined, controller.signal)
      .then((res) => {
        setSearchResults(filterSafeMovies(res.results, blockedIdsSet).slice(0, 6));
        setSearchLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSearchLoading(false);
      });
    return () => controller.abort();
  }, [logModalOpen, debouncedSearch, blockedIdsSet]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const entry of diary) {
      if (entry.watchedDate) months.add(getMonthKey(entry.watchedDate));
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [diary]);

  const filteredDiary = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return diary
      .filter((entry) => {
        if (monthFilter !== 'all' && getMonthKey(entry.watchedDate) !== monthFilter) return false;
        if (langFilter !== 'all' && entry.originalLanguage !== langFilter) return false;
        if (
          q &&
          !entry.title.toLowerCase().includes(q) &&
          !entry.reviewText.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.watchedDate || '').localeCompare(a.watchedDate || ''));
  }, [diary, monthFilter, langFilter, searchText]);

  const avgPersonalRating = useMemo(() => {
    if (diary.length === 0) return 0;
    const sum = diary.reduce((acc, d) => acc + d.personalRating, 0);
    return sum / diary.length;
  }, [diary]);

  const openEditModal = (entry: DiaryEntry) => {
    setEditingEntry(entry);
    setEditDate(entry.watchedDate);
    setEditRating(entry.personalRating);
    setEditReview(entry.reviewText);
  };

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    updateDiaryEntry(editingEntry.id, {
      watchedDate: editDate,
      personalRating: editRating,
      reviewText: editReview,
    });
    setEditingEntry(null);
  };

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovie) return;
    setSubmittingLog(true);
    try {
      // Fetch full details so runtime is accurately captured when available
      const details = await getMovieDetailsFull(selectedMovie.id);
      addDiaryEntry(details, {
        watchedDate: logDate,
        personalRating: logRating,
        reviewText: logReview,
      });
    } catch {
      addDiaryEntry(selectedMovie, {
        watchedDate: logDate,
        personalRating: logRating,
        reviewText: logReview,
      });
    } finally {
      setSubmittingLog(false);
      setLogModalOpen(false);
      setSelectedMovie(null);
      setMovieSearch('');
      setLogReview('');
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      {/* Header & Summary Stats */}
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Personal Screening Journal
            </span>
            <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface mt-1">
              Movie Diary
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Record watched dates, personal ratings out of 10, and screening notes in
              LocalStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLogModalOpen(true)}
            className="cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container text-sm font-bold self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Log New Screening
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-surface-container p-4 border-t-2 border-primary-container/60">
            <span className="text-xs text-on-surface-variant uppercase font-semibold">
              Total Logged Screenings
            </span>
            <p className="text-2xl font-bold text-on-surface mt-1">{diary.length}</p>
          </div>
          <div className="rounded-xl bg-surface-container p-4 border-t-2 border-secondary/60">
            <span className="text-xs text-on-surface-variant uppercase font-semibold">
              Average Personal Rating
            </span>
            <p className="text-2xl font-bold text-primary mt-1">
              {diary.length > 0 ? `${avgPersonalRating.toFixed(1)} / 10` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-surface-container p-4 border-t-2 border-outline/60">
            <span className="text-xs text-on-surface-variant uppercase font-semibold">
              Active Months Logged
            </span>
            <p className="text-2xl font-bold text-on-surface mt-1">{availableMonths.length}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter diary by film title or review notes..."
            className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/40 pl-10 pr-4 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <select
          aria-label="Filter diary by month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-xl bg-surface-container border border-outline-variant/35 px-3 py-2.5 text-sm text-on-surface"
        >
          <option value="all">All Months</option>
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter diary by language"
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
      </div>

      {/* Diary Entries */}
      {filteredDiary.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-8 h-8" />}
          title={diary.length === 0 ? 'Your Critical Diary is Blank' : 'No Matching Diary Entries'}
          description={
            diary.length === 0
              ? 'Log a screening with a watched date, rating out of 10, and personal thoughts to build your viewing chronicle.'
              : 'No diary entries matched your month, language, or text filters.'
          }
          actionLabel={diary.length === 0 ? 'Log Your First Screening' : 'Clear Filters'}
          onAction={() => {
            if (diary.length === 0) {
              setLogModalOpen(true);
            } else {
              setMonthFilter('all');
              setLangFilter('all');
              setSearchText('');
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {filteredDiary.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl bg-surface-container-low border border-outline-variant/25 p-4 md:p-6 flex flex-col sm:flex-row gap-5"
            >
              <Link
                to={`/movie/${entry.movieId}`}
                className="w-24 sm:w-28 aspect-[2/3] rounded-xl overflow-hidden bg-surface-container shrink-0"
              >
                <SafeImage
                  src={getPosterUrl(entry.posterPath, 'w342')}
                  alt={entry.title}
                  fallbackLabel={entry.title}
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container-high text-xs font-semibold text-on-surface">
                        <Calendar className="w-3 h-3 text-primary" />
                        Watched {formatReleaseDate(entry.watchedDate)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container text-[10px] font-bold uppercase text-primary">
                        {getLanguageLabel(entry.originalLanguage)}
                      </span>
                      {entry.runtime ? (
                        <span className="text-xs text-outline">{formatRuntime(entry.runtime)}</span>
                      ) : null}
                    </div>

                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container/20 text-primary font-bold text-sm border border-primary-container/40">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{entry.personalRating} / 10</span>
                    </div>
                  </div>

                  <Link
                    to={`/movie/${entry.movieId}`}
                    className="font-headline text-xl md:text-2xl font-semibold text-on-surface hover:text-primary transition-colors"
                  >
                    {entry.title}{' '}
                    <span className="text-sm font-normal text-on-surface-variant">
                      ({getReleaseYear(entry.releaseDate)})
                    </span>
                  </Link>

                  <p className="text-sm text-on-surface-variant mt-2 leading-relaxed whitespace-pre-line">
                    {entry.reviewText || 'No written notes added for this screening.'}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/20">
                  <button
                    type="button"
                    onClick={() => openEditModal(entry)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-primary" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(entry.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-error/15 text-xs font-semibold text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Log New Screening Modal */}
      {logModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log new screening"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface-container-low border border-outline-variant/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/25">
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Log New Screening
              </h2>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-container-high cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLogSubmit} className="p-5 space-y-4">
              {!selectedMovie ? (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-on-surface-variant">
                    Search TMDb to select a film
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={movieSearch}
                      onChange={(e) => setMovieSearch(e.target.value)}
                      placeholder="Type movie title..."
                      className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/40 pl-10 pr-4 py-2.5 text-sm text-on-surface"
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1.5">
                    {searchLoading ? (
                      <div className="py-6 flex justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      </div>
                    ) : (
                      searchResults.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMovie(m)}
                          className="w-full flex items-center gap-3 p-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-left cursor-pointer"
                        >
                          <div className="w-9 h-12 rounded overflow-hidden shrink-0">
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
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container border border-outline-variant/30">
                    <div>
                      <p className="font-semibold text-sm text-on-surface">{selectedMovie.title}</p>
                      <p className="text-xs text-on-surface-variant">
                        {getReleaseYear(selectedMovie.release_date)} •{' '}
                        {getLanguageLabel(selectedMovie.original_language)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMovie(null)}
                      className="text-xs text-primary hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label htmlFor="new-log-date" className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Watched Date
                    </label>
                    <input
                      id="new-log-date"
                      type="date"
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      required
                      className="w-full rounded-xl bg-surface-container border border-outline-variant/40 px-3 py-2 text-sm text-on-surface"
                    />
                  </div>

                  <div>
                    <label htmlFor="new-log-rating" className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Personal Rating: <span className="text-primary font-bold">{logRating} / 10</span>
                    </label>
                    <input
                      id="new-log-rating"
                      type="range"
                      min={1}
                      max={10}
                      step={0.5}
                      value={logRating}
                      onChange={(e) => setLogRating(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="new-log-review" className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Personal Review
                    </label>
                    <textarea
                      id="new-log-review"
                      rows={3}
                      value={logReview}
                      onChange={(e) => setLogReview(e.target.value)}
                      placeholder="Write your critique or screening memories..."
                      className="w-full rounded-xl bg-surface-container border border-outline-variant/40 p-3 text-sm text-on-surface"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setLogModalOpen(false)}
                      className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingLog}
                      className="px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {submittingLog ? 'Saving...' : 'Save Diary Entry'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Edit Entry Modal */}
      {editingEntry && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit diary entry"
        >
          <form
            onSubmit={handleEditSave}
            className="w-full max-w-md rounded-2xl bg-surface-container-low border border-outline-variant/40 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                Edit Entry: {editingEntry.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="p-1.5 rounded-lg hover:bg-surface-container-high cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="edit-log-date" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Watched Date
              </label>
              <input
                id="edit-log-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                required
                className="w-full rounded-xl bg-surface-container border border-outline-variant/40 px-3 py-2 text-sm text-on-surface"
              />
            </div>
            <div>
              <label htmlFor="edit-log-rating" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Personal Rating: <span className="text-primary font-bold">{editRating} / 10</span>
              </label>
              <input
                id="edit-log-rating"
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={editRating}
                onChange={(e) => setEditRating(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label htmlFor="edit-log-review" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Review Notes
              </label>
              <textarea
                id="edit-log-review"
                rows={4}
                value={editReview}
                onChange={(e) => setEditReview(e.target.value)}
                className="w-full rounded-xl bg-surface-container border border-outline-variant/40 p-3 text-sm text-on-surface"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete Diary Entry"
        description="Are you sure you want to permanently delete this screening log?"
        confirmLabel="Delete Entry"
        destructive
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteDiaryEntry(deleteTargetId);
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
};

