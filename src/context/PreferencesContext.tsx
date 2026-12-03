import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loadStorageState,
  STORAGE_CHANGE_EVENT,
  updateStorageState,
} from '../services/storageService';
import { syncUserBlockedMovieIds } from '../services/contentFilter';
import type { CineScopeStorageV1, ThemeMode, UserPreferences } from '../types/storage';
import type { SupportedLanguageCode } from '../types/movie';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextValue {
  storage: CineScopeStorageV1;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  togglePreferredLanguage: (lang: SupportedLanguageCode) => void;
  blockedIdsSet: ReadonlySet<number>;
  reportHideMovie: (movieId: number, title?: string) => void;
  unblockMovie: (movieId: number) => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const PreferencesContext = createContext<AppContextValue | null>(null);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storage, setStorage] = useState<CineScopeStorageV1>(() => {
    const initial = loadStorageState();
    syncUserBlockedMovieIds(initial.blockedMovieIds);
    return initial;
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Apply dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (storage.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [storage.theme]);

  // Keep user blocked movie IDs synced with centralized contentFilter
  useEffect(() => {
    syncUserBlockedMovieIds(storage.blockedMovieIds);
  }, [storage.blockedMovieIds]);

  // Listen to storage updates from hooks or other tabs
  useEffect(() => {
    const handleCustomUpdate = (e: Event) => {
      const detail = (e as CustomEvent<CineScopeStorageV1>).detail;
      if (detail) {
        syncUserBlockedMovieIds(detail.blockedMovieIds);
        setStorage(detail);
      }
    };
    const handleNativeStorage = () => {
      const fresh = loadStorageState();
      syncUserBlockedMovieIds(fresh.blockedMovieIds);
      setStorage(fresh);
    };

    window.addEventListener(STORAGE_CHANGE_EVENT, handleCustomUpdate);
    window.addEventListener('storage', handleNativeStorage);
    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, handleCustomUpdate);
      window.removeEventListener('storage', handleNativeStorage);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const setTheme = useCallback((mode: ThemeMode) => {
    const next = updateStorageState((prev) => ({ ...prev, theme: mode }));
    setStorage(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = updateStorageState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
    setStorage(next);
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    const next = updateStorageState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...patch,
      },
    }));
    setStorage(next);
  }, []);

  const togglePreferredLanguage = useCallback((lang: SupportedLanguageCode) => {
    const next = updateStorageState((prev) => {
      const current = prev.preferences.preferredLanguages;
      const exists = current.includes(lang);
      const updated = exists ? current.filter((l) => l !== lang) : [...current, lang];
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          preferredLanguages: updated.length > 0 ? updated : current,
        },
      };
    });
    setStorage(next);
  }, []);

  const reportHideMovie = useCallback(
    (movieId: number, title?: string) => {
      const next = updateStorageState((prev) => {
        const blocked = prev.blockedMovieIds.includes(movieId)
          ? prev.blockedMovieIds
          : [...prev.blockedMovieIds, movieId];
        return {
          ...prev,
          blockedMovieIds: blocked,
          watchlist: prev.watchlist.filter((w) => w.movieId !== movieId),
        };
      });
      syncUserBlockedMovieIds(next.blockedMovieIds);
      setStorage(next);
      pushToast(
        title
          ? `"${title}" has been hidden from your CineScope feed.`
          : 'Movie hidden from your CineScope feed.',
        'warning'
      );
    },
    [pushToast]
  );

  const unblockMovie = useCallback(
    (movieId: number) => {
      const next = updateStorageState((prev) => ({
        ...prev,
        blockedMovieIds: prev.blockedMovieIds.filter((id) => id !== movieId),
      }));
      syncUserBlockedMovieIds(next.blockedMovieIds);
      setStorage(next);
      pushToast('Film restored from local blocklist.', 'info');
    },
    [pushToast]
  );

  const blockedIdsSet = useMemo(
    () => new Set(storage.blockedMovieIds),
    [storage.blockedMovieIds]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      storage,
      theme: storage.theme,
      setTheme,
      toggleTheme,
      preferences: storage.preferences,
      updatePreferences,
      togglePreferredLanguage,
      blockedIdsSet,
      reportHideMovie,
      unblockMovie,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      storage,
      setTheme,
      toggleTheme,
      updatePreferences,
      togglePreferredLanguage,
      blockedIdsSet,
      reportHideMovie,
      unblockMovie,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside PreferencesProvider');
  }
  return ctx;
}

