import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getGenerated } from '../src/lib/generated-store.js';
import { mongolianTrack } from '../src/lib/learning/captions.ts';
import { parseExistingVtt } from '../src/lib/learning/movie.ts';
import { automaticMongolianTiming } from '../src/lib/watch/mongolian-timing.ts';
import { automaticBrowserMongolianTiming } from '../src/lib/watch/mongolian-timing-browser.ts';

test('the reported Brand New Day Mongolian edition is delayed exactly 62 seconds without changing words or stretching cues', async () => {
  const original = mongolianTrack(getGenerated('spider-man-brand-new-day').content).content;
  const before = parseExistingVtt(original);
  const fixed = automaticMongolianTiming('spider-man-brand-new-day', original);
  assert.equal(fixed.delay, 62);
  assert.equal(
    await automaticBrowserMongolianTiming('spider-man-brand-new-day', original),
    fixed.content,
  );
  assert.equal(
    await automaticBrowserMongolianTiming('spider-man-brand-new-day', fixed.content),
    fixed.content,
  );
  const after = parseExistingVtt(fixed.content);
  assert.equal(after.length, before.length);
  before.forEach((cue, index) => {
    assert.ok(Math.abs(after[index].start - cue.start - 62) < 0.001);
    assert.ok(Math.abs(after[index].end - cue.end - 62) < 0.001);
    assert.equal(after[index].text, cue.text);
  });
  assert.deepEqual(automaticMongolianTiming('spider-man-brand-new-day', fixed.content), {
    content: fixed.content,
    delay: 0,
  });
  assert.equal(automaticMongolianTiming('inception', original).delay, 0);
  assert.equal(
    automaticMongolianTiming('spider-man-brand-new-day', original.replace('12.188', '12.189'))
      .delay,
    0,
  );
});

test('legacy files without blank lines keep indented or SRT-timed cues separate', () => {
  const cues = parseExistingVtt(
    'WEBVTT\n\n78\n00:09:05.978 --> 00:09:07.531\nЭнэ бол Дюпон\n 79\n00:09:07,733 --> 00:09:10,724\nҮнэхээр хөгшин эмэгтэй\n80\n00:09:11.538 --> 00:09:12.468\nТийм ээ\n',
  );
  assert.deepEqual(
    cues.map(({ start, text }) => [start, text]),
    [
      [545.978, 'Энэ бол Дюпон'],
      [547.733, 'Үнэхээр хөгшин эмэгтэй'],
      [551.538, 'Тийм ээ'],
    ],
  );
});
