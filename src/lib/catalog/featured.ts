import type { Movie } from '../../types/movie';
import { uniqueFilms } from './identity.ts';

const FEATURED_SLUGS = ['spider-man-brand-new-day', 'the-odyssey', 'avengers-doomsday'];
const SERIES_CATEGORIES = new Set(['kdrama', 'western', 'tv', 'series']);

function movieRating(movie: Movie): number {
  return Number.isFinite(movie.rating) ? Number(movie.rating) : 0;
}

/** Homepage hero slides: the pinned releases, then the best-rated films with banners. */
export function heroFeatured(movies: Movie[]): Movie[] {
  const bySlug = new Map(movies.map((movie) => [movie.slug, movie]));
  const priority = FEATURED_SLUGS.flatMap((slug) => {
    const movie = bySlug.get(slug);
    return movie?.banner ? [movie] : [];
  });
  const prioritySlugs = new Set(priority.map((movie) => movie.slug));
  const additional = movies
    .filter(
      (movie) =>
        movie.banner &&
        movie.tmdbId !== null &&
        movie.tmdbId !== undefined &&
        !prioritySlugs.has(movie.slug) &&
        !SERIES_CATEGORIES.has(movie.category) &&
        ['popular', 'top-rated', 'released', 'recently-released'].includes(movie.category),
    )
    .sort((a, b) => movieRating(b) - movieRating(a));

  return uniqueFilms([...priority, ...additional]).slice(0, 10);
}
