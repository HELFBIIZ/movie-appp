import test from 'node:test';
import assert from 'node:assert/strict';
import {
  completeReviewedCaptions,
  reviewedCaption,
} from '../src/lib/learning/complete-captions.ts';
import { parseExistingVtt } from '../src/lib/learning/movie.ts';
import { getGenerated } from '../src/lib/generated-store.js';

test('reviewed completions preserve exact cue ids, timings, existing MN and unknown text in legacy VTT', () => {
  const input =
    'WEBVTT\n\n1\n00:00:01.125 --> 00:00:03.500\nGracias.\n2\n00:00:04.000 --> 00:00:06.250\n- ¿Estás bien?\n- Sí.\n3\n00:00:07.000 --> 00:00:09.000\nЧи надад итгэнэ.\n4\n00:00:10.000 --> 00:00:11.000\nUnreviewed dialogue.\n';
  const result = completeReviewedCaptions(input);
  assert.equal(result.completed, 2);
  const before = parseExistingVtt(input);
  const after = parseExistingVtt(result.content);
  assert.deepEqual(
    after.map(({ id, start, end }) => ({ id, start, end })),
    before.map(({ id, start, end }) => ({ id, start, end })),
  );
  assert.deepEqual(
    after.map((cue) => cue.text),
    ['Баярлалаа.', '- Чи зүгээр үү?\n- Тийм.', 'Чи надад итгэнэ.', 'Unreviewed dialogue.'],
  );
  assert.match(result.content, /2\n00:00:04.000 --> 00:00:06.250/);
  assert.equal(completeReviewedCaptions(result.content).completed, 0);
});

test('only exact reviewed whole cues change; existing MN, unknown speakers and partial dialogue stay intact', () => {
  for (const text of [
    'Not Gracias.',
    'Speaker: Gracias.',
    '- Gracias.\n- Unknown.',
    'Зүгээр. Gracias.',
    'constructor',
    'John Smith',
  ])
    assert.equal(reviewedCaption(text), null);
  assert.equal(reviewedCaption('<i>Gracias.</i>'), 'Баярлалаа.');
  assert.equal(reviewedCaption("that's gonna sound crazy."), 'Галзуу юм шиг сонсогдох байх.');
  const note = 'WEBVTT\n\nNOTE\nGracias.\n\n00:01.000 --> 00:03.000\nАль хэдийн орчуулагдсан.\n';
  assert.equal(completeReviewedCaptions(note).content, note);
});

test('the completed fingerprinted Brand New Day track is never changed by partial cue repair', () => {
  const generated = getGenerated('spider-man-brand-new-day');
  assert.ok(generated);
  assert.equal(generated.meta.reviewedCueCompletions, undefined);
});
