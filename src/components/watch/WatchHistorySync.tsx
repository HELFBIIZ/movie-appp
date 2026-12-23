'use client';

import { useEffect } from 'react';
import { fetchSession } from '@/lib/session-client';
import { mergeRecentWatches, readRecentWatches, RECENT_WATCH_KEY } from '@/lib/watch/recent';
import { moveGuestWatchlistToAccount } from '@/lib/watchlist';

// Renders nothing. For signed-in viewers, merges the account's watch positions
// (saved by /api/watch/[slug]/progress) into this device's list, so "continue
// watching" shows titles started on another device. Also moves a guest's
// watchlist into the account once they sign in.
export default function WatchHistorySync() {
  useEffect(() => {
    let cancelled = false;
    const sync = async () => {
      const session = await fetchSession().catch(() => null);
      if (!session?.ok || cancelled) return;
      if ((session.data as { me?: unknown } | null)?.me) void moveGuestWatchlistToAccount();
      const response = await fetch('/api/watch/recent', { cache: 'no-store' }).catch(() => null);
      if (!response?.ok || cancelled) return;
      const data = (await response.json().catch(() => null)) as { items?: unknown[] } | null;
      if (!Array.isArray(data?.items) || cancelled) return;
      const local = readRecentWatches();
      const merged = mergeRecentWatches(local, data.items);
      if (JSON.stringify(merged) === JSON.stringify(local)) return;
      try {
        localStorage.setItem(RECENT_WATCH_KEY, JSON.stringify(merged));
        window.dispatchEvent(new Event('vxnta:recent-watch'));
      } catch {
        /* Storage unavailable: the row keeps this device's list. */
      }
    };
    void sync();
    window.addEventListener('vxnta:session-change', sync);
    return () => {
      cancelled = true;
      window.removeEventListener('vxnta:session-change', sync);
    };
  }, []);
  return null;
}
