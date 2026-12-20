import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bestMatches,
  createTitleMatcher,
  createTitleScorer,
  phoneticKey,
} from '../src/lib/search/fuzzy.ts';

test('titles are found from Cyrillic, phonetic Latin and one-letter typos', () => {
  for (const [query, title] of [
    ['spaidermen', 'Spider-Man: Brand New Day'],
    ['спайдермэн', 'Spider-Man: Across the Spider-Verse'],
    ['hari potter', 'Harry Potter and the Deathly Hallows: Part 2'],
    ['харри поттер', 'Harry Potter and the Deathly Hallows: Part 2'],
    ['интерстеллар', 'Interstellar'],
    ['skuid geim', 'Squid Game'],
    ['inseption', 'Inception'],
    ['паразит', 'Parasite'],
    ['interstelar', 'Interstellar'],
    ['spider man', 'Spider-Man'],
  ])
    assert.ok(createTitleMatcher(query)(title), `${query} → ${title}`);
});

test('unrelated and very short phonetic queries do not match everything', () => {
  assert.equal(createTitleMatcher('batman')('The Dark Knight'), false);
  assert.equal(createTitleMatcher('avatar')('Spider-Man'), false);
  assert.equal(createTitleMatcher('zx')('Zootopia'), false);
  assert.equal(createTitleMatcher('')('Anything'), true);
  assert.equal(phoneticKey('Spider-Man'), phoneticKey('спайдермэн'));
});

test('typo-level matches are dropped when an exact or sound-alike match exists', () => {
  const titles = ['Spider-Man', 'The Return of Superman', 'Inception'];
  const score = createTitleScorer('спайдермэн');
  assert.deepEqual(
    bestMatches(titles, (title) => score(title)),
    ['Spider-Man'],
  );
  const typo = createTitleScorer('interstelr');
  assert.deepEqual(
    bestMatches(['Interstellar', 'Inception'], (title) => typo(title)),
    ['Interstellar'],
  );
});
