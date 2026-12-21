import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countDueWords } from '../src/lib/learning/due.ts';

test('counts due words once across guest and account storage', () => {
  const word = (id, dueAt, kind = 'word') => ({ id, kind, dueAt });
  const store = {
    guest: JSON.stringify({ items: [word('a', 10), word('b', 500), word('s', 1, 'sentence')] }),
    account: JSON.stringify({ snapshot: { progress: { items: [word('a', 10), word('c', 99)] } } }),
    broken: '{not json',
  };
  assert.equal(
    countDueWords(Object.keys(store), (key) => store[key] ?? null, 100),
    2,
  );
  assert.equal(
    countDueWords(['missing'], () => null, 100),
    0,
  );
});
