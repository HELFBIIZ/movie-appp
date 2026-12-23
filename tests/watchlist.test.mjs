import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanSlugs } from '../src/lib/watchlist.ts';

test('stored watchlists keep only valid, unique slugs', () => {
  assert.deepEqual(cleanSlugs(['heat', 'heat', 'Rocky', '../x', 42, null, 'lovely-runner']), [
    'heat',
    'lovely-runner',
  ]);
  assert.deepEqual(cleanSlugs('heat'), []);
  assert.deepEqual(cleanSlugs(null), []);
});
