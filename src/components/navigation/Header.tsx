import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Film,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { useWatchlist } from '../../hooks/useWatchlist';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/indian-cinema', label: 'Indian Cinema' },
  { to: '/hollywood', label: 'Hollywood' },
  { to: '/discover', label: 'Discover' },
  { to: '/watchlist', label: 'My Watchlist' },
  { to: '/diary', label: 'Movie Diary' },
  { to: '/compare', label: 'Compare' },
  { to: '/movie-picker', label: 'Movie Picker' },
  { to: '/quiz', label: 'Movie Quiz' },
  { to: '/statistics', label: 'Statistics' },
];

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenPreferences: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSearch,
  onOpenPreferences,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const { watchlist } = useWatchlist();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenSearch]);

  return (
    <header className="fixed top-0 inset-x-0 z-50 cinescope-header border-b border-outline-variant/20 shadow-sm">
      <div className="h-20 w-full max-w-[1680px] mx-auto px-4 md:px-6 lg:px-8 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 group"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Film className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-xl font-bold text-primary tracking-tight leading-none">
              CineScope
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-on-surface-variant">
              Cinema Curated
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-1 overflow-x-auto py-1 scrollbar-hide"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container shadow-[0_0_12px_rgba(245,158,11,0.28)]'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`
              }
            >
              {item.label}
              {item.to === '/watchlist' && watchlist.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-surface-container-lowest/80 text-[10px] text-primary">
                  {watchlist.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 bg-surface-container-lowest/80 hover:bg-surface-container-high border border-outline-variant/35 rounded-full px-3 py-1.5 text-xs text-on-surface-variant hover:text-on-surface transition cursor-pointer"
            aria-label="Open quick search"
          >
            <Search className="w-4 h-4 text-primary" />
            <span className="hidden sm:inline">Search films...</span>
            <kbd className="hidden md:inline text-[10px] bg-surface-container-high px-1.5 py-0.5 rounded text-on-surface-variant">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Archival Light Theme' : 'Switch to Cinematic Dark Theme'}
            title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            className="cinescope-btn-lift w-9 h-9 rounded-full bg-surface-container-low border border-outline-variant/35 flex items-center justify-center text-on-surface-variant hover:text-primary transition cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenPreferences}
            aria-label="Cinema preferences and safety filters"
            title="Language Preferences & Safety"
            className="cinescope-btn-lift w-9 h-9 rounded-full bg-surface-container-low border border-outline-variant/35 flex items-center justify-center text-on-surface-variant hover:text-primary transition cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="xl:hidden w-9 h-9 rounded-full bg-surface-container-low border border-outline-variant/35 flex items-center justify-center text-on-surface cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-outline-variant/25 bg-surface-container-lowest/95 backdrop-blur-xl px-4 py-4 max-h-[75vh] overflow-y-auto">
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};

