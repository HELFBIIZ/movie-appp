// "Continue watching": the last titles opened on this device, kept in
// localStorage so it also works before sign-in. Validated on every read.
export type RecentWatch = {
  slug: string;
  season?: number;
  episode?: number;
  seconds?: number;
  at: number;
};

export const RECENT_WATCH_KEY = 'vxnta.recent-watch.v1';
export const RECENT_WATCH_LIMIT = 12;

function validEntry(value: unknown): value is RecentWatch {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  const optionalCount = (v: unknown) =>
    v === undefined || (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 9999);
  return (
    typeof entry.slug === 'string' &&
    /^[a-z0-9-]{1,160}$/.test(entry.slug) &&
    typeof entry.at === 'number' &&
    Number.isFinite(entry.at) &&
    optionalCount(entry.season) &&
    optionalCount(entry.episode) &&
    (entry.seconds === undefined ||
      (typeof entry.seconds === 'number' && entry.seconds >= 0 && entry.seconds < 86_400))
  );
}

export function parseRecentWatches(raw: string | null): RecentWatch[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(validEntry).slice(0, RECENT_WATCH_LIMIT) : [];
  } catch {
    return [];
  }
}

/** Newest first; one entry per title (the latest episode/position wins). */
export function addRecentWatch(list: RecentWatch[], entry: RecentWatch): RecentWatch[] {
  if (!validEntry(entry)) return list;
  return [entry, ...list.filter((item) => item.slug !== entry.slug)].slice(0, RECENT_WATCH_LIMIT);
}

/**
 * Combine this device's list with the account's (another device): one entry
 * per title, the most recently watched wins, newest first.
 */
export function mergeRecentWatches(local: RecentWatch[], remote: unknown[]): RecentWatch[] {
  const bySlug = new Map<string, RecentWatch>();
  for (const entry of [...local, ...remote.filter(validEntry)]) {
    const known = bySlug.get(entry.slug);
    if (!known || entry.at > known.at) bySlug.set(entry.slug, entry);
  }
  return [...bySlug.values()].sort((a, b) => b.at - a.at).slice(0, RECENT_WATCH_LIMIT);
}

export function readRecentWatches(): RecentWatch[] {
  try {
    return parseRecentWatches(localStorage.getItem(RECENT_WATCH_KEY));
  } catch {
    return [];
  }
}

export function rememberWatch(entry: Omit<RecentWatch, 'at'>) {
  try {
    const previous = readRecentWatches();
    const same = previous.find(
      (item) =>
        item.slug === entry.slug && item.season === entry.season && item.episode === entry.episode,
    );
    const next = addRecentWatch(previous, {
      ...entry,
      seconds: entry.seconds ?? same?.seconds,
      at: Date.now(),
    });
    localStorage.setItem(RECENT_WATCH_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('vxnta:recent-watch'));
  } catch {
    /* Storage can be unavailable (private mode); the row simply stays empty. */
  }
}

export function forgetWatch(slug: string) {
  try {
    const next = readRecentWatches().filter((item) => item.slug !== slug);
    localStorage.setItem(RECENT_WATCH_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('vxnta:recent-watch'));
  } catch {
    /* ignore */
  }
  // Also forget it on the account (signed-out visitors are skipped), or the
  // next sync would bring it back from another device's history.
  void import('../session-client')
    .then(({ fetchSession }) => fetchSession())
    .then((session) => {
      if (!session.ok) return;
      return fetch('/api/watch/recent', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
    })
    .catch(() => {});
}

export function watchHref(entry: Pick<RecentWatch, 'slug' | 'season' | 'episode'>) {
  const params = new URLSearchParams();
  if (entry.season) params.set('s', String(entry.season));
  if (entry.episode) params.set('e', String(entry.episode));
  const query = params.toString();
  return `/watch/${entry.slug}${query ? `?${query}` : ''}`;
}

export function formatPosition(seconds?: number) {
  if (!seconds || seconds < 60) return '';
  const minutes = Math.floor(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} ц ${minutes % 60} мин` : `${minutes} мин`;
}
