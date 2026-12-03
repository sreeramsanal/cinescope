export function isFinancialValueAvailable(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function formatUsdCompact(amount: number | null | undefined): string {
  if (!isFinancialValueAvailable(amount)) {
    return 'Unavailable';
  }

  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  }
  return `${sign}$${abs.toLocaleString('en-US')}`;
}

export function formatSignedUsdDifference(
  revenue: number | null | undefined,
  budget: number | null | undefined
): string {
  if (!isFinancialValueAvailable(revenue) || !isFinancialValueAvailable(budget)) {
    return 'Unavailable';
  }
  const diff = revenue - budget;
  const abs = Math.abs(diff);
  const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  }
  return `${sign}$${abs.toLocaleString('en-US')}`;
}

export function formatUsdExact(amount: number | null | undefined): string {
  if (!isFinancialValueAvailable(amount)) {
    return 'Unavailable';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Optional INR display utility using an explicit user-provided reference rate.
 * Never claims converted values are live market exchange rates.
 */
export function formatInrEstimate(
  usdAmount: number | null | undefined,
  referenceRateInrPerUsd: number
): string | null {
  if (
    !isFinancialValueAvailable(usdAmount) ||
    !Number.isFinite(referenceRateInrPerUsd) ||
    referenceRateInrPerUsd <= 0
  ) {
    return null;
  }
  const inr = usdAmount * referenceRateInrPerUsd;
  const crores = inr / 10_000_000;
  if (crores >= 1) {
    return `₹${crores.toFixed(crores >= 100 ? 0 : 1)} Cr`;
  }
  const lakhs = inr / 100_000;
  if (lakhs >= 1) {
    return `₹${lakhs.toFixed(1)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(inr);
}

