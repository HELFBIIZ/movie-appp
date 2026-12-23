// The watchlist: on this device for guests (localStorage), in the account for
// signed-in viewers (/api/favorites). A guest's list moves into the account the
// first time they sign in on that device.
export const WATCHLIST_KEY = 'moviez-watchlist';
const SLUG = /^[a-z0-9-]{1,160}$/;

/** Keeps valid, unique slugs from whatever was stored. */
export function cleanSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(value.filter((slug): slug is string => typeof slug === 'string' && SLUG.test(slug))),
  ];
}

export function readLocalWatchlist(): string[] {
  try {
    return cleanSlugs(JSON.parse(localStorage.getItem(WATCHLIST_KEY) || '[]'));
  } catch {
    return [];
  }
}

export function writeLocalWatchlist(slugs: string[]) {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(cleanSlugs(slugs)));
  } catch {
    /* Storage unavailable (private mode): nothing to keep. */
  }
}

/** Saves or removes one title in the account; returns the saved state, or null on failure. */
export async function setAccountWatchlist(slug: string, saved: boolean): Promise<boolean | null> {
  const response = await fetch('/api/favorites', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug, saved }),
  }).catch(() => null);
  if (!response?.ok) return null;
  const data = (await response.json().catch(() => null)) as { favorited?: boolean } | null;
  return typeof data?.favorited === 'boolean' ? data.favorited : null;
}

/**
 * Moves this device's guest list into the signed-in account. The local copy is
 * cleared only after the server confirms, so a failed request loses nothing.
 */
export async function moveGuestWatchlistToAccount(): Promise<boolean> {
  const slugs = readLocalWatchlist();
  if (!slugs.length) return false;
  const response = await fetch('/api/favorites', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slugs }),
  }).catch(() => null);
  if (!response?.ok) return false;
  writeLocalWatchlist([]);
  window.dispatchEvent(new Event('vxnta:watchlist-change'));
  return true;
}
