import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playbackFailure, playbackFailureMessage } from '../src/lib/watch/playback-failure.ts';

test('playback errors distinguish access denial, missing media and timeouts without reflecting upstream content', () => {
  for (const status of [401, 403]) assert.equal(playbackFailure(status), 'denied');
  for (const status of [404, 410]) assert.equal(playbackFailure(status), 'missing');
  for (const status of [undefined, 0, 500]) assert.equal(playbackFailure(status), 'unavailable');
  assert.match(playbackFailureMessage('denied'), /хандалтыг хаасан/);
  assert.match(playbackFailureMessage('missing'), /олдсонгүй/);
  assert.match(playbackFailureMessage('timeout'), /хугацаа хэтэрлээ/);
});
