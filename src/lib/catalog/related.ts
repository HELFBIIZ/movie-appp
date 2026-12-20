import type { Movie } from '../../types/movie';
import { uniqueFilms } from './identity.ts';

const SERIES_CATEGORIES = new Set(['kdrama', 'western', 'tv', 'series']);

export const isSeries = (movie: Movie) =>
  movie.mediaType === 'tv' ||
  (SERIES_CATEGORIES.has(movie.category) &&
    ((movie.episodes ?? 0) > 1 || (movie.seasons ?? 0) > 0));

/**
 * Titles like `movie` from the existing catalog: shared cast and director
 * weigh most, then shared genres and language. Films and series are not mixed.
 */
export function relatedTitles(movie: Movie, all: Movie[], count = 6): Movie[] {
  const series = isSeries(movie);
  const genres = new Set(movie.genres ?? []);
  const cast = new Set((movie.cast ?? []).filter(Boolean));
  const title = movie.title.toLowerCase().replace(/\s*(season|part)\s*\d+.*$/, '');
  return uniqueFilms(all)
    .filter(
      (other) =>
        other.slug !== movie.slug &&
        isSeries(other) === series &&
        // Other seasons of the same show are not "similar titles".
        other.title.toLowerCase().replace(/\s*(season|part)\s*\d+.*$/, '') !== title,
    )
    .map((other) => {
      const sharedGenres = (other.genres ?? []).filter((genre) => genres.has(genre)).length;
      const sharedCast = (other.cast ?? []).filter((name) => cast.has(name)).length;
      const score =
        sharedCast * 3 +
        (movie.director && other.director === movie.director ? 3 : 0) +
        sharedGenres * 2 +
        (other.language === movie.language ? 1 : 0) +
        (Number(other.rating) || 0) / 10;
      return { other, score, sharedGenres, sharedCast };
    })
    .filter(({ sharedGenres, sharedCast }) => sharedGenres > 0 || sharedCast > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ other }) => other);
}
