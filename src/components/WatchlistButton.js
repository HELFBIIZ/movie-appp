'use client';

import { useEffect, useState, useCallback } from 'react';
import { fetchSession } from '@/lib/session-client';
import { readLocalWatchlist, setAccountWatchlist, writeLocalWatchlist } from '@/lib/watchlist';

export default function WatchlistButton({ movie }) {
  const [isSaved, setIsSaved] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const load = () =>
      fetchSession()
        .then((session) => session.data || {})
        .then((d) => {
          if (d.me) {
            setIsLoggedIn(true);
            fetch('/api/favorites')
              .then((r) => r.json())
              .then((data) => {
                const favs = data.favorites || [];
                setIsSaved(favs.some((f) => f.movieId === movie.slug || f.movieId === movie.id));
              })
              .catch(() => {});
          } else {
            setIsSaved(readLocalWatchlist().includes(movie.slug));
          }
        })
        .catch(() => setIsSaved(readLocalWatchlist().includes(movie.slug)));
    load();
    // The guest list moves into the account after sign-in; show the result.
    window.addEventListener('vxnta:watchlist-change', load);
    return () => window.removeEventListener('vxnta:watchlist-change', load);
  }, [movie.slug, movie.id]);

  const toggleWatchlist = useCallback(async () => {
    setIsAnimating(true);
    if (isLoggedIn) {
      const saved = await setAccountWatchlist(movie.slug, !isSaved);
      if (saved !== null) setIsSaved(saved);
    } else {
      const stored = readLocalWatchlist();
      writeLocalWatchlist(
        stored.includes(movie.slug)
          ? stored.filter((slug) => slug !== movie.slug)
          : [...stored, movie.slug],
      );
      setIsSaved(!isSaved);
    }
    setTimeout(() => setIsAnimating(false), 600);
  }, [movie.slug, isSaved, isLoggedIn]);

  return (
    <button
      onClick={toggleWatchlist}
      className={`relative overflow-hidden rounded-lg px-5 py-3 font-semibold transition-all duration-300 transform ${
        isAnimating ? 'scale-95' : 'scale-100'
      } ${
        isSaved
          ? 'bg-gradient-to-r from-yellow-400 to-orange-400 text-slate-900 hover:from-yellow-300 hover:to-orange-300 shadow-lg shadow-yellow-500/20'
          : 'bg-gradient-to-r from-[#c9a227] to-[#e7c779] text-[#1a150b] hover:brightness-110 shadow-[0_8px_22px_-8px_rgba(214,180,86,0.45)]'
      }`}
      style={{
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <span className="relative z-10 flex items-center gap-2">
        <span
          className={`inline-block transition-all duration-300 ${
            isAnimating ? 'scale-125 rotate-12' : 'scale-100'
          }`}
        >
          {isSaved ? '★' : '+'}
        </span>
        {isSaved ? 'Жагсаалтад байгаа' : 'Жагсаалтад нэмэх'}
      </span>
    </button>
  );
}
