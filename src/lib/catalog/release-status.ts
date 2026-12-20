export type ReleaseStatus = 'upcoming' | 'recently-released' | 'released' | 'unknown';

const DAY_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_RECENT_RELEASE_DAYS = 180;

function parseDate(value: string | null | undefined): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  )
    return null;
  return timestamp;
}

export function getReleaseStatus(
  releaseDate: string | null | undefined,
  now = new Date(),
  recentDays = DEFAULT_RECENT_RELEASE_DAYS,
): ReleaseStatus {
  const releaseTimestamp = parseDate(releaseDate);
  if (releaseTimestamp === null || !Number.isFinite(now.getTime())) return 'unknown';
  if (!Number.isInteger(recentDays) || recentDays < 0)
    throw new RangeError('recentDays must be a non-negative integer.');

  const todayTimestamp = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (releaseTimestamp > todayTimestamp) return 'upcoming';

  const daysSinceRelease = Math.floor((todayTimestamp - releaseTimestamp) / DAY_MS);
  return daysSinceRelease <= recentDays ? 'recently-released' : 'released';
}
