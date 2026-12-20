import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { canonicalSlug, uniqueFilms } from '../src/lib/catalog/identity.ts';

const redirects = JSON.parse(fs.readFileSync('src/lib/catalog/duplicate-redirects.json', 'utf8'));
const generated = JSON.parse(fs.readFileSync('src/lib/movies.generated.json', 'utf8'));
const records = (Array.isArray(generated) ? generated : Object.values(generated).flat()).filter(
  (item) => item && typeof item === 'object' && item.slug,
);

test('duplicate film URLs redirect once, to a kept URL with its own subtitles', () => {
  for (const [from, to] of Object.entries(redirects)) {
    assert.notEqual(from, to);
    assert.equal(canonicalSlug(from), to);
    assert.equal(canonicalSlug(to), to, `${to} must not redirect again`);
    assert.ok(
      records.some((movie) => movie.slug === to),
      `${to} exists in the catalog`,
    );
    assert.ok(fs.existsSync(`data/subtitles/${to}.vtt`), `${to} keeps a subtitle file`);
  }
  assert.equal(canonicalSlug('inception'), 'inception');
});

test('lists drop redirected URLs and same-id copies but keep distinct films', () => {
  const list = uniqueFilms([
    { slug: 'shawshank-redemption', tmdbId: 278 },
    { slug: 'the-shawshank-redemption', tmdbId: 278 },
    { slug: 'inception', tmdbId: 27205 },
    { slug: 'no-id', tmdbId: null },
  ]);
  assert.deepEqual(
    list.map((movie) => movie.slug),
    ['the-shawshank-redemption', 'inception', 'no-id'],
  );
});

test('series seasons sharing a show id are not merged', () => {
  const list = uniqueFilms([
    { slug: 'squid-game', tmdbId: 93405, category: 'kdrama' },
    { slug: 'squid-game-season-2', tmdbId: 93405, category: 'kdrama' },
  ]);
  assert.equal(list.length, 2);
});
