import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { completeReviewedCaptions } from '../src/lib/learning/complete-captions.ts';
import { parseExistingVtt } from '../src/lib/learning/movie.ts';
import { hasMongolianMeaning } from '../src/lib/learning/sentence-text.ts';

const directory = path.resolve('data/subtitles');
const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'));
const tracks = [];
let beforeMissing = 0,
  afterMissing = 0,
  completions = 0;
for (const [key, meta] of Object.entries(manifest)) {
  const file = path.resolve(directory, meta.file ?? `${key}.vtt`);
  assert.ok(file.startsWith(directory + path.sep));
  if (!fs.existsSync(file)) continue;
  const original = fs.readFileSync(file, 'utf8');
  const result = meta.partial
    ? completeReviewedCaptions(original)
    : { content: original, completed: 0 };
  const before = parseExistingVtt(original);
  const after = parseExistingVtt(result.content);
  assert.equal(after.length, before.length, `${key}: cue count changed`);
  for (let i = 0; i < before.length; i++) {
    assert.equal(after[i].id, before[i].id, `${key}: cue identity changed`);
    assert.equal(after[i].start, before[i].start, `${key}: start changed`);
    assert.equal(after[i].end, before[i].end, `${key}: end changed`);
    if (hasMongolianMeaning(before[i].text))
      assert.equal(after[i].text, before[i].text, `${key}: existing MN changed`);
  }
  const missingBefore = before.filter((cue) => !hasMongolianMeaning(cue.text)).length;
  const missingAfter = after.filter((cue) => !hasMongolianMeaning(cue.text)).length;
  beforeMissing += missingBefore;
  afterMissing += missingAfter;
  completions += result.completed;
  if (result.completed)
    tracks.push({ key, completedCues: result.completed, remainingNonMongolianCues: missingAfter });
}
const report = {
  revision: 'reviewed-phrases-v1',
  scope:
    'Exact reviewed phrase repairs in existing partial local assets only. Non-Mongolian counts also include names, music markers and other languages. No film-audio or full semantic certification.',
  sourceFilesModified: false,
  externalTranslationRequests: 0,
  timingAndExistingMongolianPreserved: true,
  repairedAssets: tracks.length,
  completedCues: completions,
  nonMongolianCuesBefore: beforeMissing,
  nonMongolianCuesRemaining: afterMissing,
  tracks,
};
fs.writeFileSync('docs/audit/caption-completions.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, tracks: undefined }));
