import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { mongolianSubtitleStatus } from '../src/lib/catalog/subtitles.ts';

const index = JSON.parse(fs.readFileSync('src/lib/catalog/mongolian-subtitles.json', 'utf8'));

test('subtitle index only lists real files and resolves redirected film URLs', () => {
  const manifest = JSON.parse(fs.readFileSync('data/subtitles/manifest.json', 'utf8'));
  const aliases = JSON.parse(fs.readFileSync('data/subtitles/aliases.json', 'utf8'));
  for (const [slug, value] of Object.entries(index)) {
    assert.ok(['full', 'partial'].includes(value), slug);
    assert.ok(manifest[slug] || manifest[aliases[slug]], `${slug} has a bundled file`);
  }
  assert.equal(mongolianSubtitleStatus('spider-man-across-the-spider-verse'), 'full');
  assert.equal(
    mongolianSubtitleStatus('spiderman-across-the-spiderverse'),
    mongolianSubtitleStatus('spider-man-across-the-spider-verse'),
  );
  assert.equal(mongolianSubtitleStatus('definitely-not-a-title'), 'none');
});
