import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Clock, Film, Globe, Star, Trophy } from 'lucide-react';
import { useMovieDiary } from '../../hooks/useMovieDiary';
import { useWatchlist } from '../../hooks/useWatchlist';
import { formatMonthLabel, getMonthKey } from '../../utils/date';
import { getLanguageLabel, TMDB_GENRE_MAP } from '../../utils/formatting';
import { EmptyState } from '../../components/common/StateFeedback';

const CHART_COLORS = ['#f59e0b', '#4edea3', '#38bdf8', '#fb7185', '#a78bfa', '#f97316'];

export const StatisticsPage: React.FC = () => {
  const { diary } = useMovieDiary();
  const { watchlist } = useWatchlist();
  const navigate = useNavigate();

  const watchedWatchlist = useMemo(
    () => watchlist.filter((w) => w.status === 'watched'),
    [watchlist]
  );

  // Deduplicate unique watched movies across diary + watched watchlist
  const stats = useMemo(() => {
    const uniqueWatchedMap = new Map<
      number,
      {
        movieId: number;
        title: string;
        language: string;
        genreIds: number[];
        runtime: number | null;
      }
    >();

    for (const w of watchedWatchlist) {
      uniqueWatchedMap.set(w.movieId, {
        movieId: w.movieId,
        title: w.title,
        language: w.originalLanguage,
        genreIds: w.genreIds,
        runtime: w.runtime ?? null,
      });
    }
    for (const d of diary) {
      uniqueWatchedMap.set(d.movieId, {
        movieId: d.movieId,
        title: d.title,
        language: d.originalLanguage,
        genreIds: d.genreIds,
        runtime: d.runtime ?? uniqueWatchedMap.get(d.movieId)?.runtime ?? null,
      });
    }

    const uniqueWatched = Array.from(uniqueWatchedMap.values());
    const totalMoviesWatched = uniqueWatched.length;

    // Total estimated watching hours (uses actual runtime when known, else 120m fallback noted clearly)
    const knownMinutes = uniqueWatched.reduce((acc, m) => acc + (m.runtime && m.runtime > 0 ? m.runtime : 120), 0);
    const hasEstimatedRuntimes = uniqueWatched.some((m) => !m.runtime || m.runtime <= 0);
    const totalHours = Math.round((knownMinutes / 60) * 10) / 10;

    // Average personal rating from diary
    const avgPersonalRating =
      diary.length > 0
        ? diary.reduce((acc, d) => acc + d.personalRating, 0) / diary.length
        : null;

    // Language distribution
    const langCounts = new Map<string, number>();
    for (const m of uniqueWatched) {
      const label = getLanguageLabel(m.language);
      langCounts.set(label, (langCounts.get(label) ?? 0) + 1);
    }
    const languageDistribution = Array.from(langCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Genre distribution
    const genreCounts = new Map<string, number>();
    for (const m of uniqueWatched) {
      for (const gid of m.genreIds) {
        const gName = TMDB_GENRE_MAP[gid];
        if (gName) {
          genreCounts.set(gName, (genreCounts.get(gName) ?? 0) + 1);
        }
      }
    }
    const genreDistribution = Array.from(genreCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Movies watched per month (from Diary entries)
    const monthCounts = new Map<string, number>();
    for (const d of diary) {
      const mk = getMonthKey(d.watchedDate);
      if (mk !== 'Unknown') {
        monthCounts.set(mk, (monthCounts.get(mk) ?? 0) + 1);
      }
    }
    const monthlyDistribution = Array.from(monthCounts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({
        month: formatMonthLabel(month),
        count,
      }));

    // Highest-rated personal movies
    const highestRated = [...diary]
      .sort((a, b) => b.personalRating - a.personalRating)
      .slice(0, 6);

    return {
      totalMoviesWatched,
      totalHours,
      hasEstimatedRuntimes,
      avgPersonalRating,
      favouriteLanguage: languageDistribution[0]?.name ?? 'N/A',
      favouriteGenres: genreDistribution.slice(0, 3).map((g) => g.name),
      languageDistribution,
      genreDistribution,
      monthlyDistribution,
      highestRated,
    };
  }, [diary, watchedWatchlist]);

  if (stats.totalMoviesWatched === 0) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-12 space-y-6">
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8">
          <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface">
            Cinephile Statistics
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            All analytics are calculated strictly from your locally saved Movie Diary and Watched
            films.
          </p>
        </div>

        <EmptyState
          icon={<BarChart3 className="w-8 h-8" />}
          title="No Viewing Analytics Yet"
          description="Log screenings in your Movie Diary or mark films as Watched in your Watchlist to unlock hours watched, monthly cadence, language spectrum, and top-rated personal favourites."
          actionLabel="Log Your First Screening"
          onAction={() => navigate('/diary')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          LocalStorage Viewing Telemetry
        </span>
        <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface mt-1">
          Cinephile Statistics
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Computed live from your {diary.length} diary entries and {watchedWatchlist.length}{' '}
          watched watchlist titles.
        </p>
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 border-t-2 border-t-primary-container">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <Film className="w-4 h-4 text-primary" />
            Movies Watched
          </div>
          <p className="text-3xl font-bold text-on-surface mt-2">{stats.totalMoviesWatched}</p>
        </div>

        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 border-t-2 border-t-secondary">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <Clock className="w-4 h-4 text-secondary" />
            Est. Watching Hours
          </div>
          <p className="text-3xl font-bold text-on-surface mt-2">{stats.totalHours}h</p>
          {stats.hasEstimatedRuntimes && (
            <span className="text-[10px] text-outline">Uses 2h fallback where runtime missing</span>
          )}
        </div>

        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 border-t-2 border-t-primary">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <Star className="w-4 h-4 text-primary" />
            Avg Personal Rating
          </div>
          <p className="text-3xl font-bold text-primary mt-2">
            {stats.avgPersonalRating !== null ? `${stats.avgPersonalRating.toFixed(1)}/10` : 'N/A'}
          </p>
        </div>

        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 border-t-2 border-t-secondary">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <Globe className="w-4 h-4 text-secondary" />
            Favourite Language
          </div>
          <p className="text-2xl font-bold text-on-surface mt-2">{stats.favouriteLanguage}</p>
        </div>

        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-5 border-t-2 border-t-primary-container">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <Trophy className="w-4 h-4 text-primary" />
            Favourite Genres
          </div>
          <p className="text-sm font-bold text-on-surface mt-2">
            {stats.favouriteGenres.length > 0 ? stats.favouriteGenres.join(', ') : 'N/A'}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Movies Watched Per Month */}
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6">
          <h2 className="font-headline text-xl font-semibold text-on-surface mb-4">
            Movies Watched per Month
          </h2>
          {stats.monthlyDistribution.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-12 text-center">
              Log screenings with dates in Movie Diary to see monthly cadence.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1a1c20',
                      borderColor: '#534434',
                      borderRadius: '0.75rem',
                      color: '#e2e2e8',
                    }}
                  />
                  <Bar dataKey="count" name="Movies" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Language Distribution */}
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6">
          <h2 className="font-headline text-xl font-semibold text-on-surface mb-4">
            Language Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.languageDistribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label={(entry) => `${entry.name} (${entry.count})`}
                >
                  {stats.languageDistribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1c20',
                    borderColor: '#534434',
                    borderRadius: '0.75rem',
                    color: '#e2e2e8',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Genre Distribution */}
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6">
          <h2 className="font-headline text-xl font-semibold text-on-surface mb-4">
            Genre Distribution
          </h2>
          {stats.genreDistribution.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-12 text-center">
              Genre breakdown appears once watched films include genre tags.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.genreDistribution} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={90}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1a1c20',
                      borderColor: '#534434',
                      borderRadius: '0.75rem',
                      color: '#e2e2e8',
                    }}
                  />
                  <Bar dataKey="count" name="Films" fill="#4edea3" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Highest-Rated Personal Movies */}
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 space-y-4">
          <h2 className="font-headline text-xl font-semibold text-on-surface">
            Highest-Rated Personal Movies
          </h2>
          {stats.highestRated.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-8 text-center">
              Rate films in your Movie Diary to rank your personal favourites.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.highestRated.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-container border border-outline-variant/25"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{item.title}</p>
                    <p className="text-xs text-on-surface-variant">
                      {getLanguageLabel(item.originalLanguage)} • {item.watchedDate}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-primary-container/20 text-primary font-bold text-xs shrink-0">
                    ★ {item.personalRating} / 10
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

