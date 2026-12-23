import type { Movie } from '../../types/movie';
import { uniqueFilms } from './identity.ts';
import { getReleaseStatus } from './release-status.ts';
import { mongolianSubtitleStatus, type MongolianSubtitleStatus } from './subtitles.ts';
import { genreLabel } from '../i18n/mn.ts';
import { isSeries } from './related.ts';
import { bestMatches, createTitleScorer } from '../search/fuzzy.ts';

/** The fields a poster card needs; everything else stays on the server. */
export type MovieCard = Pick<
  Movie,
  'slug' | 'title' | 'year' | 'poster' | 'genres' | 'rating' | 'tmdbId'
> & {
  runtime?: string;
  kind: 'movie' | 'series';
  subtitles: MongolianSubtitleStatus;
};

export function toCard(movie: Movie): MovieCard {
  return {
    slug: movie.slug,
    title: movie.title,
    year: movie.year,
    poster: movie.poster,
    genres: movie.genres ?? [],
    rating: movie.rating,
    runtime: movie.runtime,
    tmdbId: movie.tmdbId ?? null,
    kind: isSeries(movie) ? 'series' : 'movie',
    subtitles: mongolianSubtitleStatus(movie.slug),
  };
}

export type CatalogSort = 'relevance' | 'rating' | 'year' | 'title';
export type CatalogQuery = {
  q?: string;
  category?: string;
  genre?: string;
  year?: number;
  language?: string;
  kind?: 'movie' | 'series';
  mongolian?: boolean;
  sort?: CatalogSort;
  offset?: number;
  limit?: number;
  slugs?: string[];
};

export const MAX_PAGE = 96;

// Genre-based, not an official age rating (the catalog has none): family or
// animated titles without a horror, crime, thriller or war genre.
const FAMILY_GENRES = new Set(['family', 'animation', 'kids']);
const NOT_FAMILY = new Set(['horror', 'crime', 'thriller', 'war', 'war & politics']);
export function isFamilyFriendly(movie: Pick<Movie, 'genres'>) {
  const genres = (movie.genres ?? []).map((genre) => genre.toLowerCase());
  return (
    genres.some((genre) => FAMILY_GENRES.has(genre)) &&
    !genres.some((genre) => NOT_FAMILY.has(genre))
  );
}

function inCategory(movie: Movie, category: string) {
  if (!category) return true;
  if (category === 'family') return isFamilyFriendly(movie);
  if (['upcoming', 'recently-released', 'released'].includes(category))
    return getReleaseStatus(movie.releaseDate) === category;
  if (category === 'western-modern')
    return (
      (movie.category || '').toLowerCase() === 'western' && movie.year >= 2020 && movie.year <= 2026
    );
  return (
    (movie.category || '').toLowerCase() === category ||
    (movie.genres ?? []).some((g) => g.toLowerCase() === category)
  );
}

const sorters: Record<Exclude<CatalogSort, 'relevance'>, (a: Movie, b: Movie) => number> = {
  rating: (a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0),
  year: (a, b) => b.year - a.year,
  title: (a, b) => a.title.localeCompare(b.title),
};

/** Filter, search and page the catalog. Pure: callers pass the movie list. */
export function queryCatalog(all: Movie[], query: CatalogQuery) {
  const offset = Math.max(0, Math.floor(query.offset ?? 0));
  const limit = Math.min(MAX_PAGE, Math.max(1, Math.floor(query.limit ?? 48)));
  if (query.slugs) {
    const bySlug = new Map(all.map((movie) => [movie.slug, movie]));
    const items = query.slugs.flatMap((slug) => {
      const movie = bySlug.get(slug);
      return movie ? [movie] : [];
    });
    return { items: items.slice(offset, offset + limit).map(toCard), total: items.length };
  }
  const category = (query.category ?? '').toLowerCase();
  const genre = query.genre ?? '';
  const language = (query.language ?? '').toLowerCase();
  let list = uniqueFilms(all).filter(
    (movie) =>
      inCategory(movie, category) &&
      // Genres with the same Mongolian name (Sport/Sports, Sci-Fi/Science Fiction) are one choice.
      (!genre || (movie.genres ?? []).some((g) => genreLabel(g) === genreLabel(genre))) &&
      (!query.year || movie.year === query.year) &&
      (!language || (movie.language ?? '').toLowerCase() === language) &&
      (!query.kind || (isSeries(movie) ? 'series' : 'movie') === query.kind) &&
      (!query.mongolian || mongolianSubtitleStatus(movie.slug) !== 'none'),
  );
  const term = (query.q ?? '').trim().toLocaleLowerCase();
  if (term) {
    const score = createTitleScorer(term);
    // Genre and exact-year hits count as exact; title hits keep their own strength.
    list = bestMatches(list, (movie) =>
      (movie.genres ?? []).some(
        (g) =>
          g.toLocaleLowerCase().includes(term) || genreLabel(g).toLocaleLowerCase().includes(term),
      ) || String(movie.year) === term
        ? 3
        : Math.max(
            score(movie.title),
            // A full actor or director name (≥ 4 letters) finds their titles.
            term.length >= 4 &&
              [movie.director, ...(movie.cast ?? [])].some((name) =>
                (name ?? '').toLocaleLowerCase().includes(term),
              )
              ? 2
              : 0,
          ),
    );
  }
  const sort = query.sort ?? 'relevance';
  if (sort !== 'relevance') list = [...list].sort(sorters[sort]);
  return { items: list.slice(offset, offset + limit).map(toCard), total: list.length };
}

/** Parse /api/catalog search params; unknown or malformed values are ignored. */
export function parseCatalogParams(params: URLSearchParams): CatalogQuery {
  const text = (name: string, max = 80) => (params.get(name) ?? '').slice(0, max) || undefined;
  const int = (name: string) => {
    const value = Number(params.get(name));
    return Number.isInteger(value) && value > 0 ? value : undefined;
  };
  const sort = params.get('sort');
  const kind = params.get('kind');
  const slugs = params.get('slugs');
  return {
    q: text('q'),
    category: text('category', 40),
    genre: text('genre', 40),
    language: text('language', 40),
    year: int('year'),
    kind: kind === 'movie' || kind === 'series' ? kind : undefined,
    mongolian: params.get('mn') === '1',
    sort: sort === 'rating' || sort === 'year' || sort === 'title' ? sort : 'relevance',
    offset: int('offset') ?? 0,
    limit: int('limit'),
    slugs: slugs
      ? slugs
          .split(',')
          .filter((slug) => /^[a-z0-9-]{1,120}$/.test(slug))
          .slice(0, MAX_PAGE)
      : undefined,
  };
}

export type CatalogParams = Record<string, string | number | boolean | undefined | null>;

/** The /api/catalog URL for a query; also the cache key client pages use. */
export function catalogUrl(params: CatalogParams, offset = 0, limit = 48) {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === false) continue;
    search.set(name, value === true ? '1' : String(value));
  }
  if (offset) search.set('offset', String(offset));
  search.set('limit', String(limit));
  return `/api/catalog?${search}`;
}

/** Genres, years and languages present in the catalog, for filter menus. */
export function catalogFacets(all: Movie[]) {
  const films = uniqueFilms(all);
  const count = (values: string[]) => {
    const totals = new Map<string, number>();
    for (const value of values) if (value) totals.set(value, (totals.get(value) ?? 0) + 1);
    return [...totals].sort((a, b) => b[1] - a[1]).map(([value]) => value);
  };
  return {
    genres: [
      // Most common spelling first, so it is the one kept for each Mongolian name.
      ...count(films.flatMap((movie) => movie.genres ?? []))
        .reduce((byLabel, genre) => {
          if (!byLabel.has(genreLabel(genre))) byLabel.set(genreLabel(genre), genre);
          return byLabel;
        }, new Map<string, string>())
        .values(),
    ],
    years: [...new Set(films.map((movie) => movie.year).filter(Boolean))].sort((a, b) => b - a),
    languages: count(films.map((movie) => movie.language)),
  };
}

/** Browser helper: cards for specific slugs, in the given order. */
export async function fetchCards(slugs: string[]): Promise<MovieCard[]> {
  const wanted = [...new Set(slugs.filter((slug) => /^[a-z0-9-]{1,120}$/.test(slug)))];
  // Long lists (e.g. a big watchlist) are fetched in page-sized batches.
  const batches = Array.from({ length: Math.ceil(wanted.length / MAX_PAGE) }, (_, index) =>
    wanted.slice(index * MAX_PAGE, (index + 1) * MAX_PAGE),
  );
  const pages = await Promise.all(
    batches.map(async (batch) => {
      const response = await fetch(catalogUrl({ slugs: batch.join(',') }, 0, MAX_PAGE));
      if (!response.ok) throw new Error(String(response.status));
      return ((await response.json()) as { items: MovieCard[] }).items;
    }),
  );
  return pages.flat();
}
