'use client';

import { useMemo, useState } from 'react';
import MovieCarousel from '@/components/MovieCarousel';
import type { Movie } from '@/types/movie';
import { genreLabel } from '@/lib/i18n/mn';
import { bestMatches, createTitleScorer } from '@/lib/search/fuzzy';
import { uniqueFilms } from '@/lib/catalog/identity';

type Props = {
  movies: Movie[];
};

export default function SearchAndFilters({ movies }: Props) {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [sortBy, setSortBy] = useState('rating');

  const genres = useMemo(() => {
    const all = movies.flatMap((movie) => movie.genres || []);
    return ['All', ...new Set(all)];
  }, [movies]);

  const years = useMemo(() => {
    const allYears = movies.map((movie) => movie.year);
    return ['All', ...[...new Set(allYears)].sort((a, b) => b - a)];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const score = createTitleScorer(query);

    return bestMatches(uniqueFilms(movies), (movie) => score(movie.title))
      .filter((movie) => {
        const genreMatch =
          selectedGenre === 'All' ||
          (movie.genres || []).some(
            (genre) => genre.toLocaleLowerCase() === selectedGenre.toLocaleLowerCase(),
          );
        const yearMatch = selectedYear === 'All' || movie.year === Number(selectedYear);
        return genreMatch && yearMatch;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'rating':
            return (Number(b.rating) || 0) - (Number(a.rating) || 0);
          case 'year':
            return b.year - a.year;
          case 'title':
            return a.title.localeCompare(b.title);
          default:
            return 0;
        }
      });
  }, [movies, query, selectedGenre, selectedYear, sortBy]);

  const hasFilters = Boolean(query.trim()) || selectedGenre !== 'All' || selectedYear !== 'All';

  return (
    <>
      <section aria-label="Кино хайх, шүүх" className="mx-auto max-w-6xl px-4 py-8 page-enter">
        <div className="rounded-2xl border border-[#263247] bg-[#111821] p-4 text-[#e9e2d3] shadow-lg shadow-black/20 transition-all hover:border-[#c9a227]/40">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <label
                htmlFor="movie-search"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Кино хайх
              </label>
              <input
                id="movie-search"
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Нэрээр хайх… (латин, кирилл аль алинаар)"
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              />
            </div>

            <div className="md:w-40">
              <label
                htmlFor="genre-filter"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Төрөл
              </label>
              <select
                id="genre-filter"
                value={selectedGenre}
                onChange={(event) => setSelectedGenre(event.target.value)}
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              >
                {genres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genreLabel(genre)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:w-36">
              <label
                htmlFor="year-filter"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Он
              </label>
              <select
                id="year-filter"
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year === 'All' ? 'Бүгд' : year}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:w-36">
              <label htmlFor="sort-by" className="mb-2 block text-sm font-medium text-slate-200">
                Эрэмбэ
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              >
                <option value="rating">Үнэлгээгээр</option>
                <option value="year">Оноор</option>
                <option value="title">Нэрээр</option>
              </select>
            </div>
          </div>

          {hasFilters && (
            <p className="mt-4 text-sm text-slate-300 animate-fade-in" aria-live="polite">
              {filteredMovies.length} кино олдлоо.
            </p>
          )}
        </div>
      </section>

      {hasFilters && filteredMovies.length > 0 && (
        <MovieCarousel
          title="Хайлтын үр дүн"
          movies={filteredMovies.slice(0, 8)}
          categoryTag="search"
          seeAllHref="/movies"
        />
      )}
      {hasFilters && filteredMovies.length === 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-8" role="status">
          <div className="rounded-2xl border border-dashed border-[#3b4352] bg-[#111821] p-8 text-center text-slate-300">
            Кино олдсонгүй. Өөр нэр эсвэл төрлөөр хайгаад үзээрэй.
          </div>
        </section>
      )}
    </>
  );
}
