import React from 'react';
import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-surface-container-lowest border-t border-outline-variant/25 mt-12">
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Summary */}
          <div className="lg:col-span-2 space-y-3 pr-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
                <Film className="w-4 h-4" />
              </div>
              <span className="font-headline text-xl font-bold text-primary">CineScope</span>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed max-w-md">
              A frontend-only movie discovery &amp; personal cinema platform celebrating Indian
              regional film industries and global Hollywood cinema, powered by real TMDb data
              and local browser persistence.
            </p>
          </div>

          {/* Language Hubs */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-3">
              Language Hubs
            </h4>
            <ul className="space-y-1.5 text-sm text-on-surface-variant">
              <li>
                <Link to="/indian-cinema?lang=ml" className="hover:text-primary transition">
                  Malayalam (Mollywood)
                </Link>
              </li>
              <li>
                <Link to="/indian-cinema?lang=ta" className="hover:text-primary transition">
                  Tamil (Kollywood)
                </Link>
              </li>
              <li>
                <Link to="/indian-cinema?lang=te" className="hover:text-primary transition">
                  Telugu (Tollywood)
                </Link>
              </li>
              <li>
                <Link to="/indian-cinema?lang=hi" className="hover:text-primary transition">
                  Hindi (Bollywood)
                </Link>
              </li>
              <li>
                <Link to="/indian-cinema?lang=kn" className="hover:text-primary transition">
                  Kannada (Sandalwood)
                </Link>
              </li>
              <li>
                <Link to="/hollywood" className="hover:text-primary transition">
                  Hollywood &amp; English
                </Link>
              </li>
            </ul>
          </div>

          {/* Discovery Modules */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-3">
              Discovery &amp; Games
            </h4>
            <ul className="space-y-1.5 text-sm text-on-surface-variant">
              <li>
                <Link to="/discover" className="hover:text-primary transition">
                  Advanced Discover
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-primary transition">
                  Compare Movies
                </Link>
              </li>
              <li>
                <Link to="/movie-picker" className="hover:text-primary transition">
                  Movie Picker Roulette
                </Link>
              </li>
              <li>
                <Link to="/quiz" className="hover:text-primary transition">
                  Movie Quiz Arena
                </Link>
              </li>
            </ul>
          </div>

          {/* Personal Vault */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-3">
              Personal Archive
            </h4>
            <ul className="space-y-1.5 text-sm text-on-surface-variant">
              <li>
                <Link to="/watchlist" className="hover:text-primary transition">
                  My Watchlist
                </Link>
              </li>
              <li>
                <Link to="/diary" className="hover:text-primary transition">
                  Movie Diary
                </Link>
              </li>
              <li>
                <Link to="/statistics" className="hover:text-primary transition">
                  Viewing Statistics
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
};

