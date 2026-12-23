'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PosterImage from '@/components/catalog/PosterImage';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MovieRequestPanel from '@/components/MovieRequestPanel';
import SubtitleBadge from '@/components/catalog/SubtitleBadge';
import GridSkeleton from '@/components/catalog/GridSkeleton';
import { useCatalog } from '@/components/catalog/useCatalog';
import { genreLabel, genreList, languageLabel } from '@/lib/i18n/mn';
import { CATALOG_PAGE_SIZE, URL_KEYS } from './params';

const CATEGORY_TITLES = {
  popular: 'Эрэлттэй кинонууд',
  'top-rated': 'Өндөр үнэлгээтэй',
  family: 'Гэр бүлийн кинонууд (төрлөөр)',
  upcoming: 'Удахгүй гарах',
  released: 'Гарсан кинонууд',
  'recently-released': 'Шинээр гарсан',
  kdrama: 'Солонгос драм',
  western: 'Барууны цувралууд',
  'western-modern': 'Орчин үеийн вестерн (2020–2026)',
  search: 'Хайлтын үр дүн',
};

function headingFor(params) {
  const parts = [
    params.kind === 'series' ? 'Цувралууд' : params.kind === 'movie' ? 'Кинонууд' : '',
    params.category &&
      (CATEGORY_TITLES[params.category] ?? genreLabel(params.category.replace(/-/g, ' '))),
    params.genre && genreLabel(params.genre),
    params.language && languageLabel(params.language),
    params.year && `${params.year} он`,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Бүх кино';
}

const selectClass =
  'rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-slate-900 dark:text-white';

export default function CatalogBrowser({ facets, initialParams, initial }) {
  const [params, setParams] = useState(initialParams);
  const catalog = useCatalog(params, { pageSize: CATALOG_PAGE_SIZE, initial });

  // Keep the address shareable without a server round trip.
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    for (const name of URL_KEYS) {
      const value = params[name];
      if (value === '' || value === false || value === undefined) search.delete(name);
      else search.set(name, value === true ? '1' : String(value));
    }
    search.delete('focus');
    const next = `${window.location.pathname}${search.size ? `?${search}` : ''}`;
    if (next !== `${window.location.pathname}${window.location.search}`)
      window.history.replaceState(window.history.state, '', next);
  }, [params]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('focus') === 'search')
      requestAnimationFrame(() => document.getElementById('catalog-search')?.focus());
  }, []);

  const update = (name, value) => setParams((current) => ({ ...current, [name]: value }));
  const filtered = Boolean(
    params.q ||
    params.genre ||
    params.year ||
    params.language ||
    params.mn ||
    params.category ||
    params.kind,
  );

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      <Header />

      <div className="min-h-screen px-4 py-12 text-slate-900 dark:text-white">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex animate-fade-in-down items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">Кино</p>
              <h1 className="text-4xl font-black">{headingFor(params)}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
                {catalog.loading ? 'Хайж байна…' : `${catalog.total} кино байна`}
              </p>
            </div>
            <Link
              href="/"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium transition-all hover:-translate-y-0.5 hover:bg-slate-100 hover:shadow-md dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Нүүр хуудас
            </Link>
          </div>

          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              id="catalog-search"
              type="search"
              aria-label="Кино хайх"
              value={params.q}
              onChange={(event) => update('q', event.target.value)}
              placeholder="Кино, цуврал, жүжигчин, он… (латин, кирилл)"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm dark:border-slate-700">
              <input
                type="checkbox"
                checked={params.mn}
                onChange={(event) => update('mn', event.target.checked)}
                className="h-4 w-4 accent-[#c9a227]"
              />
              Монгол хадмалтай
            </label>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <select
              aria-label="Кино эсвэл цуврал"
              value={params.kind}
              onChange={(event) => update('kind', event.target.value)}
              className={selectClass}
            >
              <option value="">Кино ба цуврал</option>
              <option value="movie">Зөвхөн кино</option>
              <option value="series">Зөвхөн цуврал</option>
            </select>
            <select
              aria-label="Төрөл"
              value={params.genre}
              onChange={(event) => update('genre', event.target.value)}
              className={selectClass}
            >
              <option value="">Бүх төрөл</option>
              {facets.genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genreLabel(genre)}
                </option>
              ))}
            </select>
            <select
              aria-label="Он"
              value={params.year}
              onChange={(event) => update('year', event.target.value)}
              className={selectClass}
            >
              <option value="">Бүх он</option>
              {facets.years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <select
              aria-label="Хэл, улс"
              value={params.language}
              onChange={(event) => update('language', event.target.value)}
              className={selectClass}
            >
              <option value="">Бүх улс</option>
              {facets.languages.map((language) => (
                <option key={language} value={language}>
                  {languageLabel(language)}
                </option>
              ))}
            </select>
            <select
              aria-label="Эрэмбэ"
              value={params.sort}
              onChange={(event) => update('sort', event.target.value)}
              className={selectClass}
            >
              <option value="">Тохирох байдлаар</option>
              <option value="rating">Үнэлгээгээр</option>
              <option value="year">Шинэ нь эхэндээ</option>
              <option value="title">Нэрээр (A–Z)</option>
            </select>
          </div>

          {filtered && (
            <button
              type="button"
              onClick={() =>
                setParams({
                  q: '',
                  category: '',
                  kind: '',
                  genre: '',
                  year: '',
                  language: '',
                  sort: params.sort,
                  mn: false,
                })
              }
              className="mb-6 rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700"
            >
              Шүүлтүүр цэвэрлэх
            </button>
          )}

          {catalog.loading ? (
            <GridSkeleton count={8} title={false} />
          ) : catalog.error ? (
            <div
              role="alert"
              className="rounded-2xl border border-dashed border-red-400/50 p-10 text-center text-sm"
            >
              Каталогийг ачаалж чадсангүй. Хуудсаа дахин ачаалаад үзээрэй.
            </div>
          ) : catalog.items.length === 0 ? (
            <div className="animate-fade-in-up rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <h3 className="mb-2 text-lg font-semibold">Энэ хэсэгт кино олдсонгүй</h3>
              <p className="text-sm">Өөр нэрээр хайх эсвэл шүүлтүүрээ цэвэрлээрэй.</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {catalog.items.map((movie, index) => (
                <Link
                  key={movie.slug}
                  href={`/movie/${movie.slug}`}
                  className="group card-hover overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                  style={{
                    animation: `fadeInUp 0.5s ease-out ${(index % CATALOG_PAGE_SIZE) * 0.03}s both`,
                  }}
                >
                  <div className="image-zoom relative aspect-[2/3] w-full">
                    <SubtitleBadge status={movie.subtitles} />
                    {movie.kind === 'series' && (
                      <span className="pointer-events-none absolute right-1.5 top-1.5 z-10 rounded-md bg-sky-500/90 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow">
                        Цуврал
                      </span>
                    )}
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

          {!catalog.loading && catalog.total > catalog.items.length && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={catalog.loadingMore}
                onClick={catalog.loadMore}
                className="rounded-xl border border-[#c9a227]/50 px-6 py-3 text-sm font-semibold text-[#8a6d1f] transition hover:bg-[#c9a227]/10 disabled:opacity-60 dark:text-amber-200"
              >
                {catalog.loadingMore
                  ? 'Ачаалж байна…'
                  : `Цааш үзэх (${catalog.total - catalog.items.length})`}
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
