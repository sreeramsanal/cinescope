import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DollarSign, Info } from 'lucide-react';
import {
  formatInrEstimate,
  formatSignedUsdDifference,
  formatUsdCompact,
  formatUsdExact,
  isFinancialValueAvailable,
} from '../../utils/currency';
import { usePreferences } from '../../hooks/usePreferences';

interface FinancialSectionProps {
  budget: number;
  revenue: number;
}

export const FinancialSection: React.FC<FinancialSectionProps> = ({ budget, revenue }) => {
  const { preferences } = usePreferences();
  const [customInrRate, setCustomInrRate] = useState<string>('');
  const parsedRate = Number(customInrRate);
  const showInr = preferences.showInrConversionNote || customInrRate.trim().length > 0;

  const hasBudget = isFinancialValueAvailable(budget);
  const hasRevenue = isFinancialValueAvailable(revenue);
  const hasBoth = hasBudget && hasRevenue;
  const difference = hasBoth ? revenue - budget : null;

  const chartData = [
    ...(hasBudget ? [{ name: 'Production Budget', value: budget, color: '#f59e0b' }] : []),
    ...(hasRevenue ? [{ name: 'Reported Revenue', value: revenue, color: '#10b981' }] : []),
    ...(hasBoth && difference !== null
      ? [
          {
            name: 'Revenue minus Budget',
            value: Math.max(0, difference),
            rawDiff: difference,
            color: difference >= 0 ? '#38bdf8' : '#fb7185',
          },
        ]
      : []),
  ];

  const renderInrNote = (usdValue: number | null) => {
    if (!showInr || !usdValue || !Number.isFinite(parsedRate) || parsedRate <= 0) return null;
    const formatted = formatInrEstimate(usdValue, parsedRate);
    if (!formatted) return null;
    return (
      <span className="block text-xs text-primary mt-1 font-medium">
        Est. {formatted} (at user rate ₹{parsedRate}/USD)
      </span>
    );
  };

  return (
    <section className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/25 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            TMDb Financial Records (USD)
          </span>
          <h2 className="font-headline text-2xl font-semibold text-on-surface flex items-center gap-2 mt-1">
            <DollarSign className="w-5 h-5 text-primary" />
            Financial Information
          </h2>
        </div>

        {/* Optional User-Entered Reference INR Rate */}
        <div className="flex items-center gap-2">
          <label htmlFor="inr-rate-input" className="text-xs text-on-surface-variant whitespace-nowrap">
            Optional INR / USD rate:
          </label>
          <input
            id="inr-rate-input"
            type="number"
            min="1"
            step="0.1"
            placeholder="e.g. 84"
            value={customInrRate}
            onChange={(e) => setCustomInrRate(e.target.value)}
            className="w-24 rounded-lg bg-surface-container border border-outline-variant/40 px-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Production Budget */}
        <div className="rounded-xl bg-surface-container p-5 border-t-2 border-primary-container/60">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Production Budget
          </p>
          {hasBudget ? (
            <>
              <p className="text-2xl md:text-3xl font-bold text-on-surface mt-2 tabular-nums">
                {formatUsdCompact(budget)}
              </p>
              <p className="text-xs text-outline mt-1">{formatUsdExact(budget)}</p>
              {renderInrNote(budget)}
            </>
          ) : (
            <p className="text-base font-medium text-outline mt-3">Unavailable on TMDb</p>
          )}
        </div>

        {/* 2. Reported Box Office Revenue */}
        <div className="rounded-xl bg-surface-container p-5 border-t-2 border-secondary/60">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Reported Box Office Revenue
          </p>
          {hasRevenue ? (
            <>
              <p className="text-2xl md:text-3xl font-bold text-secondary mt-2 tabular-nums">
                {formatUsdCompact(revenue)}
              </p>
              <p className="text-xs text-outline mt-1">{formatUsdExact(revenue)}</p>
              {renderInrNote(revenue)}
            </>
          ) : (
            <p className="text-base font-medium text-outline mt-3">Unavailable on TMDb</p>
          )}
        </div>

        {/* 3. Revenue minus Production Budget */}
        <div className="rounded-xl bg-surface-container p-5 border-t-2 border-outline/60">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Revenue minus Production Budget
          </p>
          {hasBoth && difference !== null ? (
            <>
              <p
                className={`text-2xl md:text-3xl font-bold mt-2 tabular-nums ${
                  difference >= 0 ? 'text-primary' : 'text-error'
                }`}
              >
                {formatSignedUsdDifference(revenue, budget)}
              </p>
              <p className="text-xs text-outline mt-1">
                {difference < 0 ? '-' : ''}
                {formatUsdExact(Math.abs(difference))}
              </p>
              {renderInrNote(Math.abs(difference))}
            </>
          ) : (
            <p className="text-base font-medium text-outline mt-3">
              Unavailable (requires both budget &amp; revenue)
            </p>
          )}
        </div>
      </div>

      {/* Budget-to-Revenue Comparison Visualization */}
      {hasBudget || hasRevenue ? (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/25 p-4 md:p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-4">
            Budget-to-Revenue Comparison (USD)
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val: number) => formatUsdCompact(val)}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [formatUsdExact(value), 'Amount (USD)']}
                  contentStyle={{
                    backgroundColor: '#1a1c20',
                    borderColor: '#534434',
                    borderRadius: '0.75rem',
                    color: '#e2e2e8',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={72}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/25 p-6 text-center text-sm text-on-surface-variant">
          Budget and reported box office revenue figures are currently unavailable for this film in
          TMDb records.
        </div>
      )}

      {/* Mandatory Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl bg-surface-container px-4 py-3 text-xs text-on-surface-variant border border-outline-variant/25">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            Revenue minus production budget is not net profit. This calculation excludes marketing,
            distribution costs, taxes and cinema exhibitor shares.
          </p>
          <p className="text-[11px] text-outline">
            Reported figures reflect community-contributed TMDb metadata in USD and are not
            independently audited worldwide grosses.
          </p>
        </div>
      </div>
    </section>
  );
};

