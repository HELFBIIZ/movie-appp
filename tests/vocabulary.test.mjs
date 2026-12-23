import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  filterByMastery,
  itemsToCsv,
  masteryCounts,
  masteryPercent,
} from '../src/lib/learning/vocabulary.ts';

const item = (id, stage, dueAt, extra = {}) => ({
  id,
  kind: 'word',
  word: id,
  meaning: 'утга',
  example: `I said "${id}".`,
  movieId: 'heat',
  mediaId: 'heat',
  cueStart: 1,
  cueEnd: 2,
  stage,
  correct: 0,
  incorrect: 0,
  dueAt,
  savedAt: Date.UTC(2026, 11, 1),
  ...extra,
});

test('mastery filters follow the review schedule', () => {
  const now = 1_000;
  const items = [item('due', 1, 500), item('later', 2, 5_000), item('done', 4, 9_000)];
  assert.deepEqual(
    filterByMastery(items, 'due', now).map((i) => i.id),
    ['due'],
  );
  assert.deepEqual(
    filterByMastery(items, 'learning', now).map((i) => i.id),
    ['due', 'later'],
  );
  assert.deepEqual(
    filterByMastery(items, 'mastered', now).map((i) => i.id),
    ['done'],
  );
  assert.deepEqual(masteryCounts(items, now), { all: 3, due: 1, learning: 2, mastered: 1 });
  assert.equal(masteryPercent(items[1]), 50);
  assert.equal(masteryPercent(items[2]), 100);
});

test('CSV export keeps Cyrillic, escapes quotes and neutralises formulas', () => {
  const csv = itemsToCsv([item('=HYPERLINK("x")', 1, 0, { meaning: 'сайн, "муу"' })]);
  assert.ok(csv.startsWith('\uFEFF"English"'));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(csv.includes('"сайн, ""муу"""'));
  assert.ok(csv.includes('"2026-12-01"'));
});
