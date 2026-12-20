import assert from 'node:assert/strict';
import test from 'node:test';
import { getReleaseStatus } from '../src/lib/catalog/release-status.ts';

const today = new Date('2026-12-08T10:00:00.000Z');

test('release status uses the verified calendar date, not just the release year', () => {
  assert.equal(getReleaseStatus('2026-12-18', today), 'upcoming');
  assert.equal(getReleaseStatus('2026-07-31', today), 'recently-released');
  assert.equal(getReleaseStatus('2026-07-17', today), 'recently-released');
});

test('recently released status has a configurable inclusive day window', () => {
  assert.equal(getReleaseStatus('2026-06-11', today), 'recently-released');
  assert.equal(getReleaseStatus('2026-06-10', today), 'released');
  assert.equal(getReleaseStatus('2026-09-01', today, 100), 'recently-released');
});

test('invalid and missing dates stay unclassified rather than being guessed', () => {
  assert.equal(getReleaseStatus(undefined, today), 'unknown');
  assert.equal(getReleaseStatus('2026-02-29', today), 'unknown');
  assert.equal(getReleaseStatus('2026/12/18', today), 'unknown');
  assert.equal(getReleaseStatus('2027-01-01', new Date(Number.NaN)), 'unknown');
});
