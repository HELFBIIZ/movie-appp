import type { Movie } from '../../types/movie';
import duplicateRedirects from './duplicate-redirects.json' with { type: 'json' };

// The same film imported twice (curated seed + TMDB import). The kept URL has
// the fuller plot and the more complete Mongolian subtitle file; the other
// URL redirects to it so old links, bookmarks and shares keep working.
const REDIRECTS: Record<string, string> = duplicateRedirects;

export function canonicalSlug(slug: string): string {
  return Object.hasOwn(REDIRECTS, slug) ? REDIRECTS[slug] : slug;
}

// Preserve the first existing URL. Later same-name titles receive distinct
// routes; a 2014 film must not silently open a same-name television series.
export function assignCatalogSlugs(entries: Movie[]): Movie[] {
  const seen = new Set<string>();
  return entries.map((movie) => {
    let slug = movie.slug;
    if (seen.has(slug)) {
      const base = `${slug}-${movie.year}`;
      slug = base;
      for (let index = 2; seen.has(slug); index++) slug = `${base}-${index}`;
    }
    seen.add(slug);
    return slug === movie.slug ? movie : { ...movie, slug };
  });
}

// Some films exist under two URLs (curated seed + TMDB import) with the same
// TMDB id. Keep both routes, but show each film only once in a visible list.
// Series seasons legitimately share their show's TMDB id, so they stay.
const SERIES_CATEGORIES = new Set(['kdrama', 'western', 'tv', 'series']);
type ListedTitle = Pick<Movie, 'tmdbId' | 'slug'> &
  Partial<Pick<Movie, 'mediaType' | 'category' | 'episodes'>>;
export function uniqueFilms<T extends ListedTitle>(entries: T[]): T[] {
  const seen = new Set<string>();
  return entries.filter((movie) => {
    if (Object.hasOwn(REDIRECTS, movie.slug)) return false;
    const series =
      movie.mediaType === 'tv' ||
      SERIES_CATEGORIES.has(movie.category ?? '') ||
      (movie.episodes ?? 0) > 1;
    const key =
      series || movie.tmdbId === null || movie.tmdbId === undefined
        ? `slug:${movie.slug}`
        : `movie:${movie.tmdbId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
