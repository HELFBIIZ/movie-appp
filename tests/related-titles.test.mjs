import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSeries, relatedTitles } from '../src/lib/catalog/related.ts';

const title = (slug, extra = {}) => ({
  slug,
  title: slug,
  year: 2020,
  rating: 7,
  genres: ['Drama'],
  runtime: '',
  language: 'English',
  director: '',
  cast: [],
  plot: '',
  category: 'popular',
  poster: '',
  banner: '',
  tmdbId: slug.length * 7,
  ...extra,
});

test('related titles prefer shared cast and director, and never mix films with series', () => {
  const base = title('heat', {
    genres: ['Crime', 'Drama'],
    cast: ['Al Pacino'],
    director: 'Michael Mann',
    tmdbId: 1,
  });
  const all = [
    base,
    title('collateral', { genres: ['Crime'], director: 'Michael Mann', tmdbId: 2 }),
    title('scarface', { genres: ['Crime'], cast: ['Al Pacino'], tmdbId: 3 }),
    title('drama-only', { genres: ['Drama'], rating: 9, tmdbId: 4 }),
    title('crime-show', {
      genres: ['Crime', 'Drama'],
      mediaType: 'tv',
      category: 'western',
      episodes: 10,
      tmdbId: 5,
    }),
    title('comedy', { genres: ['Comedy'], tmdbId: 6 }),
  ];
  const related = relatedTitles(base, all).map((movie) => movie.slug);
  assert.deepEqual(related.slice(0, 2).sort(), ['collateral', 'scarface']);
  assert.ok(!related.includes('crime-show'), 'series are not suggested for a film');
  assert.ok(!related.includes('comedy'), 'nothing in common is not suggested');
  assert.ok(!related.includes('heat'));
});

test('other seasons of the same show are left out', () => {
  const show = title('show-s1', {
    title: 'Hospital Playlist',
    mediaType: 'tv',
    category: 'kdrama',
    episodes: 12,
    tmdbId: 10,
  });
  const all = [
    show,
    title('show-s2', {
      title: 'Hospital Playlist Season 2',
      mediaType: 'tv',
      category: 'kdrama',
      episodes: 12,
      tmdbId: 11,
    }),
    title('other', { mediaType: 'tv', category: 'kdrama', episodes: 16, tmdbId: 12 }),
  ];
  assert.equal(isSeries(show), true);
  assert.deepEqual(
    relatedTitles(show, all).map((movie) => movie.slug),
    ['other'],
  );
});
