'use client';

import { useMemo, useState } from 'react';
import MovieCarousel from '@/components/MovieCarousel';

export default function SearchAndFilters({ movies }) {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [sortBy, setSortBy] = useState('rating');

  const genres = useMemo(() => {
    const all = movies.flatMap((movie) => movie.genres || []);
    return ['All', ...new Set(all)];
  }, [movies]);

  const years = useMemo(() => {
    const allYears = movies.map((m) => m.year);
    return ['All', ...[...new Set(allYears)].sort((a, b) => b - a)];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return movies
      .filter((movie) => {
        const titleMatch = !normalizedQuery || movie.title.toLowerCase().includes(normalizedQuery);
        const genreMatch =
          selectedGenre === 'All' ||
          (movie.genres || []).some(
            (genre) => genre.toLocaleLowerCase() === selectedGenre.toLocaleLowerCase(),
          );
        const yearMatch = selectedYear === 'All' || movie.year === Number(selectedYear);
        return titleMatch && genreMatch && yearMatch;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'rating':
            return (
              (b.tmdbId !== null && b.tmdbId !== undefined ? Number(b.rating) || 0 : 0) -
              (a.tmdbId !== null && a.tmdbId !== undefined ? Number(a.rating) || 0 : 0)
            );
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
      <section
        aria-label="Search and filter movies"
        className="mx-auto max-w-6xl px-4 py-8 page-enter"
      >
        <div className="rounded-2xl border border-[#263247] bg-[#111821] p-4 text-[#e9e2d3] shadow-lg shadow-black/20 transition-all hover:border-[#c9a227]/40">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <label
                htmlFor="movie-search"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Search movies
              </label>
              <input
                id="movie-search"
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by title..."
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              />
            </div>

            <div className="md:w-40">
              <label
                htmlFor="genre-filter"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Genre
              </label>
              <select
                id="genre-filter"
                value={selectedGenre}
                onChange={(event) => setSelectedGenre(event.target.value)}
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              >
                {genres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:w-36">
              <label
                htmlFor="year-filter"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Year
              </label>
              <select
                id="year-filter"
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:w-36">
              <label htmlFor="sort-by" className="mb-2 block text-sm font-medium text-slate-200">
                Sort by
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-xl border border-[#303b4f] bg-[#090e16] px-4 py-3 text-sm text-white outline-none transition-all focus:border-[#d6b456] focus:ring-2 focus:ring-[#d6b456]/20"
              >
                <option value="rating">Verified TMDB rating</option>
                <option value="year">Year</option>
                <option value="title">Title</option>
              </select>
            </div>
          </div>

          {hasFilters && (
            <p className="mt-4 text-sm text-slate-300 animate-fade-in" aria-live="polite">
              Showing {filteredMovies.length} matching movies.
            </p>
          )}
        </div>
      </section>

      {hasFilters && filteredMovies.length > 0 && (
        <MovieCarousel
          title="Search Results"
          movies={filteredMovies.slice(0, 8)}
          seeAllHref="/movies"
        />
      )}
      {hasFilters && filteredMovies.length === 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-8" role="status">
          <div className="rounded-2xl border border-dashed border-[#3b4352] bg-[#111821] p-8 text-center text-slate-300">
            No movies found. Try another title or genre.
          </div>
        </section>
      )}
    </>
  );
}
