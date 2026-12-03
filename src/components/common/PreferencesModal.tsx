import React from 'react';
import { Check, Eye, Globe, ShieldAlert, SlidersHorizontal, X } from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';
import { ALL_SUPPORTED_LANGUAGES, TMDB_GENRE_MAP } from '../../utils/formatting';
import type { SupportedLanguageCode } from '../../types/movie';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
}

const REGIONS = [
  { code: 'IN', label: 'India (IN)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'AE', label: 'UAE (AE)' },
];

const TOP_GENRES = [28, 12, 16, 35, 80, 18, 14, 36, 27, 9648, 10749, 878, 53];

export const PreferencesModal: React.FC<PreferencesModalProps> = ({ open, onClose }) => {
  const {
    preferences,
    updatePreferences,
    togglePreferredLanguage,
    blockedMovieIds,
    unblockMovie,
  } = usePreferences();

  if (!open) return null;

  const toggleGenre = (genreId: number) => {
    const exists = preferences.preferredGenres.includes(genreId);
    updatePreferences({
      preferredGenres: exists
        ? preferences.preferredGenres.filter((g) => g !== genreId)
        : [...preferences.preferredGenres, genreId],
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preferences-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-surface-container-low border border-outline-variant/40 p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-outline-variant/25 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 id="preferences-modal-title" className="font-headline text-xl font-semibold text-on-surface">
                Cinema Preferences &amp; Safety
              </h2>
              <p className="text-xs text-on-surface-variant">
                Saved locally in your browser. Customizes recommendations &amp; watch providers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preferred Languages */}
        <div>
          <h3 className="text-sm font-semibold text-on-surface mb-1">
            Preferred Cinema Languages
          </h3>
          <p className="text-xs text-on-surface-variant mb-3">
            Used to curate your Recommended Movies row on the Home page.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ALL_SUPPORTED_LANGUAGES.map((lang) => {
              const active = preferences.preferredLanguages.includes(
                lang.code as SupportedLanguageCode
              );
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => togglePreferredLanguage(lang.code)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary-container border-primary-container font-semibold'
                      : 'bg-surface-container text-on-surface-variant border-outline-variant/30 hover:border-primary/40'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">{lang.label}</div>
                    <div className="text-[10px] opacity-80">{lang.industry}</div>
                  </div>
                  {active && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Genres */}
        <div>
          <h3 className="text-sm font-semibold text-on-surface mb-1">Preferred Genres</h3>
          <p className="text-xs text-on-surface-variant mb-3">
            Optional genre focus for personalized discovery.
          </p>
          <div className="flex flex-wrap gap-2">
            {TOP_GENRES.map((genreId) => {
              const active = preferences.preferredGenres.includes(genreId);
              return (
                <button
                  key={genreId}
                  type="button"
                  onClick={() => toggleGenre(genreId)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary-container border-primary-container'
                      : 'bg-surface-container text-on-surface-variant border-outline-variant/30 hover:text-on-surface'
                  }`}
                >
                  {TMDB_GENRE_MAP[genreId]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Watch Provider Region */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline-variant/25">
          <div>
            <label
              htmlFor="pref-watch-region"
              className="flex items-center gap-1.5 text-sm font-semibold text-on-surface mb-2"
            >
              <Globe className="w-4 h-4 text-primary" />
              Watch Provider Region
            </label>
            <select
              id="pref-watch-region"
              value={preferences.watchRegion}
              onChange={(e) => updatePreferences({ watchRegion: e.target.value })}
              className="w-full rounded-xl bg-surface-container border border-outline-variant/40 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
            >
              {REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-container border border-outline-variant/30 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.showInrConversionNote}
                onChange={(e) =>
                  updatePreferences({ showInrConversionNote: e.target.checked })
                }
                className="mt-0.5 accent-amber-500"
              />
              <span className="text-xs text-on-surface-variant leading-relaxed">
                <strong className="text-on-surface block">Show optional INR estimator</strong>
                Enable custom reference-rate INR estimates alongside USD box office data.
              </span>
            </label>
          </div>
        </div>

        {/* Hidden / Blocked Movies */}
        <div className="pt-2 border-t border-outline-variant/25">
          <div className="flex items-center gap-2 mb-2">
            <ShieldAlert className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-on-surface">
              Local Hidden / Reported Films ({blockedMovieIds.length})
            </h3>
          </div>
          <p className="text-xs text-on-surface-variant mb-3">
            Automated content filtering excludes explicit adult content, and any films you hide
            manually are stored here locally.
          </p>
          {blockedMovieIds.length === 0 ? (
            <p className="text-xs text-on-surface-variant italic">No manually hidden films.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {blockedMovieIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => unblockMovie(id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-xs text-on-surface-variant hover:text-primary border border-outline-variant/30 cursor-pointer"
                  title="Restore film"
                >
                  <Eye className="w-3 h-3" />
                  <span>TMDb #{id} (Restore)</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
