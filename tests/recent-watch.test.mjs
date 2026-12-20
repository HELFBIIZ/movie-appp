import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RECENT_WATCH_LIMIT,
  addRecentWatch,
  formatPosition,
  parseRecentWatches,
  watchHref,
} from '../src/lib/watch/recent.ts';

test('recent watches keep one newest entry per title and a bounded length', () => {
  let list = [];
  for (let i = 0; i < RECENT_WATCH_LIMIT + 5; i++)
    list = addRecentWatch(list, { slug: `film-${i}`, at: i });
  assert.equal(list.length, RECENT_WATCH_LIMIT);
  list = addRecentWatch(list, { slug: 'film-10', season: 2, episode: 3, at: 99 });
  assert.equal(list[0].slug, 'film-10');
  assert.equal(list.filter((item) => item.slug === 'film-10').length, 1);
});

test('stored data is validated and links carry the episode', () => {
  assert.deepEqual(parseRecentWatches('not json'), []);
  assert.deepEqual(
    parseRecentWatches(
      JSON.stringify([
        { slug: '../admin', at: 1 },
        { slug: 'ok', at: 1, season: 0 },
        { slug: 'squid-game', season: 2, episode: 4, seconds: 754, at: 5 },
      ]),
    ).map((item) => item.slug),
    ['squid-game'],
  );
  assert.equal(
    watchHref({ slug: 'squid-game', season: 2, episode: 4 }),
    '/watch/squid-game?s=2&e=4',
  );
  assert.equal(watchHref({ slug: 'inception' }), '/watch/inception');
  assert.equal(formatPosition(754), '12 мин');
  assert.equal(formatPosition(3 * 3600 + 120), '3 ц 2 мин');
  assert.equal(formatPosition(20), '');
});

test('merging the account history keeps the newest entry per title', async () => {
  const { mergeRecentWatches } = await import('../src/lib/watch/recent.ts');
  const local = [
    { slug: 'heat', seconds: 600, at: 3_000 },
    { slug: 'rocky', seconds: 60, at: 1_000 },
  ];
  const remote = [
    { slug: 'rocky', seconds: 900, at: 2_000 },
    { slug: 'heat', seconds: 100, at: 500 },
    { slug: 'new-one', season: 1, episode: 3, at: 2_500 },
    { slug: '../bad', at: 9_000 },
    'junk',
  ];
  const merged = mergeRecentWatches(local, remote);
  assert.deepEqual(
    merged.map((entry) => [entry.slug, entry.seconds ?? entry.episode]),
    [
      ['heat', 600],
      ['new-one', 3],
      ['rocky', 900],
    ],
  );
});
