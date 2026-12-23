'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import PosterImage from '@/components/catalog/PosterImage';
import { useCatalog } from '@/components/catalog/useCatalog';
import {
  forgetWatch,
  formatPosition,
  readRecentWatches,
  watchHref,
  type RecentWatch,
} from '@/lib/watch/recent';

export default function ContinueWatching() {
  const [items, setItems] = useState<RecentWatch[]>([]);
  useEffect(() => {
    const load = () => setItems(readRecentWatches());
    load();
    window.addEventListener('vxnta:recent-watch', load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener('vxnta:recent-watch', load);
      window.removeEventListener('storage', load);
    };
  }, []);

  // Titles and posters come from the server for just these few slugs.
  const catalog = useCatalog(
    { slugs: items.map((item) => item.slug).join(',') },
    { pageSize: items.length || 1, delay: 0, enabled: items.length > 0 },
  );
  const bySlug = new Map(catalog.items.map((movie) => [movie.slug, movie]));
  const entries = items.flatMap((item) => {
    const movie = bySlug.get(item.slug);
    return movie ? [{ item, movie }] : [];
  });
  if (!entries.length) return null;

  return (
    <section aria-labelledby="continue-watching-title" className="py-8">
      <div className="container px-4">
        <h2
          id="continue-watching-title"
          className="mb-5 font-display text-3xl font-semibold text-[#3d341f] dark:text-[#e9e2d3]"
        >
          Үргэлжлүүлж үзэх
        </h2>
        <ul className="flex snap-x gap-3 overflow-x-auto pb-2 md:gap-4">
          {entries.map(({ item, movie }) => {
            const position = formatPosition(item.seconds);
            const episode =
              item.season && item.episode ? `${item.season}-р улирал · ${item.episode}-р анги` : '';
            return (
              <li
                key={item.slug}
                className="group relative w-40 shrink-0 snap-start sm:w-44 md:w-48"
              >
                <Link
                  href={watchHref(item)}
                  className="block overflow-hidden rounded-xl border border-[#263247] bg-[#141a23] p-2 text-white transition hover:-translate-y-1 hover:border-[#c9a227]/50"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-[#0b111a]">
                    <PosterImage
                      src={movie.poster}
                      alt={`${movie.title} постер`}
                      sizes="192px"
                      className="object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                      <Play aria-hidden="true" className="h-10 w-10 fill-white text-white" />
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-1 text-sm font-medium">{movie.title}</p>
                  <p className="line-clamp-1 text-xs text-slate-400">
                    {[episode, position && `${position}-с`].filter(Boolean).join(' · ') ||
                      'Үргэлжлүүлэх'}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => forgetWatch(item.slug)}
                  aria-label={`${movie.title} — жагсаалтаас хасах`}
                  className="absolute right-3 top-3 rounded-full bg-black/70 p-1 text-white opacity-100 transition hover:bg-black md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
