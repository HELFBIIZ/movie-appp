'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getReleaseStatus } from '@/lib/catalog/release-status';
import { movies } from '@/lib/movies';
import PosterImage from '@/components/catalog/PosterImage';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MovieRequestPanel from '@/components/MovieRequestPanel';
import { uniqueFilms } from '@/lib/catalog/identity';
import { genreLabel, genreList } from '@/lib/i18n/mn';
import { bestMatches, createTitleScorer } from '@/lib/search/fuzzy';
import SubtitleBadge from '@/components/catalog/SubtitleBadge';
import { mongolianSubtitleStatus } from '@/lib/catalog/subtitles';

const PAGE_SIZE = 48;

export default function MoviesPage() {
  return (
    <Suspense fallback={null}>
      <MoviesContent />
    </Suspense>
  );
}

function MoviesContent() {
  const searchParams = useSearchParams();
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mongolianOnly, setMongolianOnly] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Preserve production mount/source-reset timing; covered by browser regression.
    setCategory((searchParams?.get('category') || '').toLowerCase());
    setVisibleCount(PAGE_SIZE);
    setIsLoaded(true);
    if (searchParams?.get('focus') === 'search')
      requestAnimationFrame(() => document.getElementById('catalog-search')?.focus());
  }, [searchParams]);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    const score = createTitleScorer(query);
    const inCategory = (movie) => {
      if (['upcoming', 'recently-released', 'released'].includes(category))
        return getReleaseStatus(movie.releaseDate) === category;
      if (!category) return true;
      if (category === 'western-modern') {
        return (
          (movie.category || '').toLowerCase() === 'western' &&
          movie.year >= 2020 &&
          movie.year <= 2026
        );
      }
      const normalized = category;
      return (
        (movie.category || '').toLowerCase() === normalized ||
        movie.genres.map((g) => g.toLowerCase()).includes(normalized)
      );
    };
    const catalog = uniqueFilms(movies).filter(
      (movie) => !mongolianOnly || mongolianSubtitleStatus(movie.slug) !== 'none',
    );
    if (!term) return catalog.filter(inCategory);
    // Genre and exact-year hits count as exact; title hits keep their own strength.
    return bestMatches(catalog.filter(inCategory), (movie) =>
      movie.genres.some(
        (g) =>
          g.toLocaleLowerCase().includes(term) || genreLabel(g).toLocaleLowerCase().includes(term),
      ) || String(movie.year) === term
        ? 3
        : score(movie.title),
    );
  }, [category, query, mongolianOnly]);

  const heading = !category
    ? 'Бүх кино'
    : category === 'kdrama'
      ? 'Солонгос драм'
      : category === 'western-modern'
        ? 'Орчин үеийн вестерн (2020–2026)'
        : category === 'recently-released'
          ? 'Шинээр гарсан'
          : ({
              popular: 'Эрэлттэй кинонууд',
              'top-rated': 'Өндөр үнэлгээтэй',
              upcoming: 'Удахгүй гарах',
              released: 'Гарсан кинонууд',
              western: 'Барууны цувралууд',
              search: 'Хайлтын үр дүн',
            }[category] ?? genreLabel(category.replace(/-/g, ' ')));

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      <Header />

      <div className="min-h-screen px-4 py-12 text-slate-900 dark:text-white">
        <div className="mx-auto max-w-6xl">
          <div
            className={`mb-8 flex items-center justify-between gap-4 transition-all duration-700 ${
              isLoaded ? 'animate-fade-in-down opacity-100' : 'opacity-0 -translate-y-4'
            }`}
          >
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">Кино</p>
              <h1 className="text-4xl font-black">{heading}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {filtered.length} кино байна
              </p>
            </div>
            <Link
              href="/"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium transition-all hover:bg-slate-100 hover:shadow-md hover:-translate-y-0.5 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Нүүр хуудас
            </Link>
          </div>

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              id="catalog-search"
              type="search"
              aria-label="Кино хайх"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Кино, төрөл, он… (латин, кирилл аль алинаар)"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm dark:border-slate-700">
              <input
                type="checkbox"
                checked={mongolianOnly}
                onChange={(event) => {
                  setMongolianOnly(event.target.checked);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="h-4 w-4 accent-[#c9a227]"
              />
              Монгол хадмалтай
            </label>
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm dark:border-slate-700"
              >
                Хайлт цэвэрлэх
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 animate-fade-in-up">
              <h3 className="mb-2 text-lg font-semibold">Энэ хэсэгт кино олдсонгүй</h3>
              <p className="text-sm">Өөр нэрээр хайх эсвэл бүх киног үзээрэй.</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.slice(0, visibleCount).map((movie, index) => (
                <Link
                  key={movie.slug}
                  href={`/movie/${movie.slug}`}
                  className="group card-hover overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                  style={{
                    opacity: isLoaded ? 1 : 0,
                    animation: isLoaded
                      ? `fadeInUp 0.5s ease-out ${(index % PAGE_SIZE) * 0.03}s forwards`
                      : 'none',
                  }}
                >
                  <div className="image-zoom relative aspect-[2/3] w-full">
                    <SubtitleBadge slug={movie.slug} />
                    <PosterImage
                      src={movie.poster}
                      alt={`${movie.title} постер`}
                      className="object-cover"
                      sizes="(max-width: 640px) 50vw, 300px"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <div className="absolute bottom-0 left-0 right-0 translate-y-full p-3 transition-transform duration-300 group-hover:translate-y-0">
                      <div className="flex items-center gap-1 text-sm text-yellow-400">
                        <span>★</span>
                        <span className="font-medium">{movie.rating}/10</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 p-4">
                    <h2 className="text-lg font-semibold transition-colors group-hover:text-[#8a6d1f] dark:group-hover:text-amber-200">
                      {movie.title}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {movie.year} • {genreList(movie.genres, 2)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {filtered.length > visibleCount && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="rounded-xl border border-[#c9a227]/50 px-6 py-3 text-sm font-semibold text-[#8a6d1f] transition hover:bg-[#c9a227]/10 dark:text-amber-200"
              >
                Цааш үзэх ({filtered.length - visibleCount})
              </button>
            </div>
          )}

          <MovieRequestPanel />
        </div>
      </div>

      <Footer />
    </main>
  );
}
