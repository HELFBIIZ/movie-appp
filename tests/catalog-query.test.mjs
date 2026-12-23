import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  catalogFacets,
  catalogUrl,
  parseCatalogParams,
  queryCatalog,
} from '../src/lib/catalog/query.ts';

const film = (slug, title, extra = {}) => ({
  slug,
  title,
  year: 2020,
  rating: 7,
  genres: ['Drama'],
  runtime: '2h',
  language: 'English',
  director: '',
  cast: [],
  plot: 'long plot that must not reach the browser',
  category: 'popular',
  poster: `/p/${slug}.jpg`,
  banner: '',
  tmdbId: Number(slug.length),
  ...extra,
});

const all = [
  film('spider-man', 'Spider-Man', { genres: ['Action'], rating: 8, tmdbId: 1 }),
  film('lovely-runner', 'Lovely Runner', {
    language: 'Korean',
    genres: ['Sports'],
    category: 'kdrama',
    mediaType: 'tv',
    tmdbId: 2,
  }),
  film('rocky', 'Rocky', { genres: ['Sport'], year: 1976, tmdbId: 3 }),
  ...Array.from({ length: 60 }, (_, i) => film(`film-${i}`, `Film ${i}`, { tmdbId: 100 + i })),
];

test('pages results and returns small cards only', () => {
  const first = queryCatalog(all, { limit: 48 });
  assert.equal(first.total, 63);
  assert.equal(first.items.length, 48);
  assert.equal(first.items[0].plot, undefined);
  assert.deepEqual(Object.keys(first.items[0]).sort(), [
    'genres',
    'kind',
    'poster',
    'rating',
    'runtime',
    'slug',
    'subtitles',
    'title',
    'tmdbId',
    'year',
  ]);
  assert.equal(queryCatalog(all, { limit: 48, offset: 48 }).items.length, 15);
  assert.equal(
    queryCatalog(all, { limit: 5000 }).items.length,
    63,
    'limit is capped but covers all',
  );
});

test('searches Cyrillic titles and filters by genre label, language and year', () => {
  assert.equal(queryCatalog(all, { q: 'спайдермэн' }).items[0].slug, 'spider-man');
  const sport = queryCatalog(all, { genre: 'Sports' }).items.map((m) => m.slug);
  assert.deepEqual(sport.sort(), ['lovely-runner', 'rocky'], 'Sport and Sports are one genre');
  assert.deepEqual(
    queryCatalog(all, { language: 'korean' }).items.map((m) => m.slug),
    ['lovely-runner'],
  );
  assert.deepEqual(
    queryCatalog(all, { year: 1976 }).items.map((m) => m.slug),
    ['rocky'],
  );
  assert.equal(queryCatalog(all, { sort: 'rating' }).items[0].slug, 'spider-man');
});

test('looks up slugs in the requested order and skips unknown ones', () => {
  const result = queryCatalog(all, { slugs: ['rocky', 'missing', 'spider-man'] });
  assert.deepEqual(
    result.items.map((m) => m.slug),
    ['rocky', 'spider-man'],
  );
});

test('parses only well-formed parameters and round-trips catalogUrl', () => {
  const parsed = parseCatalogParams(
    new URLSearchParams('q=x&year=abc&sort=evil&mn=1&slugs=ok-slug,../etc,BAD&limit=-4'),
  );
  assert.equal(parsed.year, undefined);
  assert.equal(parsed.sort, 'relevance');
  assert.equal(parsed.mongolian, true);
  assert.deepEqual(parsed.slugs, ['ok-slug']);
  assert.equal(parsed.limit, undefined);
  assert.equal(
    catalogUrl({ q: 'a b', genre: '', mn: true, year: 2020 }, 48, 24),
    '/api/catalog?q=a+b&mn=1&year=2020&offset=48&limit=24',
  );
});

test('facets merge genres that share a Mongolian name', () => {
  const { genres, languages, years } = catalogFacets(all);
  assert.equal(genres.filter((g) => g === 'Sport' || g === 'Sports').length, 1);
  assert.deepEqual(languages, ['English', 'Korean']);
  assert.equal(years[0], 2020);
});

test('separates films from series and finds titles by cast or director', () => {
  assert.deepEqual(
    queryCatalog(all, { kind: 'series' }).items.map((m) => [m.slug, m.kind]),
    [['lovely-runner', 'series']],
  );
  assert.ok(queryCatalog(all, { kind: 'movie' }).items.every((m) => m.kind === 'movie'));
  const withCast = [
    ...all,
    film('heat', 'Heat', { cast: ['Al Pacino'], director: 'Michael Mann', tmdbId: 999 }),
  ];
  assert.equal(queryCatalog(withCast, { q: 'pacino' }).items[0].slug, 'heat');
  assert.equal(queryCatalog(withCast, { q: 'michael mann' }).items[0].slug, 'heat');
  assert.equal(parseCatalogParams(new URLSearchParams('kind=evil')).kind, undefined);
});

test('family filter keeps family or animated titles without dark genres', async () => {
  const { isFamilyFriendly } = await import('../src/lib/catalog/query.ts');
  assert.equal(isFamilyFriendly({ genres: ['Animation', 'Comedy'] }), true);
  assert.equal(isFamilyFriendly({ genres: ['Family', 'Adventure'] }), true);
  assert.equal(isFamilyFriendly({ genres: ['Animation', 'Horror'] }), false);
  assert.equal(isFamilyFriendly({ genres: ['Drama'] }), false);
});
