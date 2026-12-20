import assert from 'node:assert/strict';
import { test } from 'node:test';
import { movieMetadata } from '../src/lib/catalog/seo.ts';

const movie = {
  slug: 'spiderman-across-the-spiderverse',
  title: 'Spider-Man: Across the Spider-Verse',
  year: 2023,
  genres: ['Animation', 'Action'],
  runtime: '2h 20m',
  plot: 'Miles Morales   returns.',
  banner: 'https://image.tmdb.org/t/p/w1280/banner.jpg',
  poster: 'data:image/svg+xml,placeholder',
};

test('movie metadata is Mongolian, canonical and shares a real image', () => {
  const meta = movieMetadata(movie);
  assert.equal(meta.title, 'Spider-Man: Across the Spider-Verse (2023) | Vxnta');
  assert.match(meta.description, /2023 · Хүүхэлдэйн, Тулаант · 2h 20m/);
  assert.match(meta.description, /Монгол хадмалтай\./);
  assert.match(meta.description, /Miles Morales returns\./);
  assert.equal(meta.alternates.canonical, '/movie/spider-man-across-the-spider-verse');
  assert.deepEqual(meta.openGraph.images, ['https://image.tmdb.org/t/p/w1280/banner.jpg']);
  assert.equal(meta.openGraph.locale, 'mn_MN');
  assert.match(movieMetadata(movie, 'watch').title, /— үзэх \| Vxnta$/);
});
