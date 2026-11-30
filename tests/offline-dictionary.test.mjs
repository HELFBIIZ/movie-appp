import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { offlineWordLesson, withWordFallback } from '../src/lib/learning/offline-dictionary.ts';
import { teachingLesson } from '../src/lib/learning/teaching.ts';
import { wordForm } from '../src/lib/learning/word-form.ts';

const bytes = readFileSync('data/learning/dictionary.json.gz');
const data = JSON.parse(gunzipSync(bytes));
const manifest = JSON.parse(readFileSync('data/learning/manifest.json', 'utf8'));

test('shipped licensed dictionary has verified coverage and resolvable senses', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.artifactSha256);
  assert.equal(Object.keys(data.index).length, manifest.words);
  assert.ok(manifest.words > 145_000);
  assert.ok(manifest.mongolianSenses > 23_000);
  for (const categories of Object.values(data.index))
    for (const ids of Object.values(categories))
      for (const id of ids) assert.ok(Object.hasOwn(data.senses, id), id);
  for (const [definition, meanings] of Object.values(data.senses)) {
    assert.ok(definition.length > 0 && definition.length <= 2000);
    assert.ok(meanings.slice(0, 3).join('; ').length <= 1000);
  }
  assert.match(readFileSync('data/learning/WORDNET-LICENSE.txt', 'utf8'), /Copyright 2006/);
  assert.match(
    readFileSync('data/learning/MONWN-LICENSE.txt', 'utf8'),
    /Attribution-ShareAlike 4.0/,
  );
});

test('destroyed has a local Mongolian explanation and a translated original example', () => {
  const active = teachingLesson('destroyed', 'The storm destroyed the house.', 10);
  assert.equal(active.meaning, 'сүйтгэсэн; устгасан; сүйдсэн');
  assert.equal(active.translation, 'Шуурга байшинг сүйтгэсэн.');
  assert.match(active.tip, /destroy/);
  const passive = teachingLesson('destroyed', 'The house was destroyed.', 14);
  assert.equal(passive.meaning, 'сүйдсэн; устгагдсан');
  assert.equal(passive.contextual, true);
});

test('regular and irregular forms resolve to real entries without stripping legitimate endings', () => {
  for (const [surface, base] of [
    ['studied', 'study'],
    ['running', 'run'],
    ['stopped', 'stop'],
    ['hoping', 'hope'],
    ['went', 'go'],
    ['children', 'child'],
    ['mice', 'mouse'],
    ['wolves', 'wolf'],
  ])
    assert.equal(offlineWordLesson(surface, data).baseWord, base, surface);
  for (const word of ['news', 'business', 'gas'])
    assert.equal(offlineWordLesson(word, data).baseWord, word);
  assert.match(offlineWordLesson('training', data, 'verb').meaning, /сургах/);
  assert.doesNotMatch(offlineWordLesson('training', data, 'verb').meaning, /галт тэрэг/);
  assert.equal(offlineWordLesson('reading', data, 'noun').baseWord, 'reading');
  assert.equal(offlineWordLesson('reading', data, 'verb').baseWord, 'read');
  assert.equal(wordForm('reading', 'I am reading.', 5), 'verb');
  assert.equal(wordForm('reading', 'The reading was easy.', 4), 'noun');
  assert.equal(offlineWordLesson('zzzznonexistent', data), null);
  assert.equal(offlineWordLesson('https://example.test', data), null);
  assert.equal(teachingLesson('constructor', 'constructor'), null);
});

test('dictionary translation bypasses the provider; English definition survives quota and network failures', async () => {
  const mongolian = offlineWordLesson('unbelievable', data);
  assert.match(mongolian.meaning, /итгэмээргүй/);
  assert.equal(
    await withWordFallback(mongolian, () => {
      throw new Error('must not call');
    }),
    mongolian,
  );
  const english = offlineWordLesson('apricot', data);
  assert.equal(english.meaning, '');
  assert.match(english.definition, /tree/);
  assert.equal(await withWordFallback(english, async () => null), english);
  assert.equal(
    await withWordFallback(english, async () => {
      throw new Error('offline');
    }),
    english,
  );
  assert.equal(await withWordFallback(null, async () => null), null);
});
