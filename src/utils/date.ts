export function getReleaseYear(releaseDate?: string | null): string {
  if (!releaseDate || releaseDate.length < 4) return 'TBA';
  return releaseDate.slice(0, 4);
}

export function formatReleaseDate(releaseDate?: string | null): string {
  if (!releaseDate) return 'Release date unavailable';
  const parsed = new Date(`${releaseDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return releaseDate;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatRuntime(runtime?: number | null): string {
  if (!runtime || runtime <= 0) return 'N/A';
  const hours = Math.floor(runtime / 60);
  const mins = runtime % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function getMonthKey(dateStr: string): string {
  if (!dateStr || dateStr.length < 7) return 'Unknown';
  return dateStr.slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [year, month] = monthKey.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

