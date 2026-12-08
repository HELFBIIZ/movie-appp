import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCineSession,
  readCineMessage,
  CINESRC_ORIGIN,
} from '../src/lib/learning/player-adapter/cinesrc.ts';

test('managed Cine frames accept only the exact movie or episode and documented safe options', () => {
  const contentWindow = { postMessage() {} };
  const frame = {
    src: `${CINESRC_ORIGIN}/embed/movie/27205?controls=false`,
    contentWindow,
    isConnected: true,
  };
  const event = {
    origin: CINESRC_ORIGIN,
    source: contentWindow,
    data: { type: 'cinesrc:timeupdate', currentTime: 2, duration: 100 },
  };
  assert.ok(readCineMessage(event, frame, 27205));
  for (const suffix of [
    'controls=true',
    'controls=false&controls=false',
    'controls=false&callback=evil',
    'controls=false#fragment',
    's=1&e=1',
  ]) {
    frame.src = `${CINESRC_ORIGIN}/embed/movie/27205?${suffix}`;
    assert.equal(readCineMessage(event, frame, 27205), null);
  }
  frame.src = `${CINESRC_ORIGIN}/embed/tv/1396?s=2&e=3&controls=false&autonext=false`;
  assert.ok(readCineMessage(event, frame, 1396, { mediaType: 'tv', season: 2, episode: 3 }));
  assert.equal(
    readCineMessage(event, frame, 1396, { mediaType: 'tv', season: 2, episode: 4 }),
    null,
  );
});

test('managed controls send bounded volume and mute commands only to the bound frame without inventing a clock', () => {
  const sent = [];
  const contentWindow = { postMessage: (data, origin) => sent.push({ data, origin }) };
  const frame = {
    src: `${CINESRC_ORIGIN}/embed/movie/27205?controls=false`,
    contentWindow,
    isConnected: true,
  };
  let state;
  const session = createCineSession(frame, 27205, (value) => {
    state = value;
  });
  session.reset();
  assert.equal(session.play(), true);
  assert.equal(state.time, null);
  assert.equal(session.setVolume(0.5), false);
  session.receive({
    origin: CINESRC_ORIGIN,
    source: contentWindow,
    data: { type: 'cinesrc:timeupdate', currentTime: 2, duration: 100 },
  });
  assert.equal(session.setVolume(0.5), true);
  assert.equal(session.setMuted(false), true);
  for (const volume of [NaN, Infinity, -1, 1.1]) assert.equal(session.setVolume(volume), false);
  assert.equal(session.setMuted('false'), false);
  assert.deepEqual(
    sent.slice(-2).map(({ data }) => data),
    [
      { type: 'cinesrc:command', command: 'setVolume', args: [0.5] },
      { type: 'cinesrc:command', command: 'setMuted', args: [false] },
    ],
  );
  assert.ok(sent.every(({ origin }) => origin === CINESRC_ORIGIN));
  frame.src = `${CINESRC_ORIGIN}/embed/movie/999`;
  assert.equal(session.play(), false);
  session.dispose();
});
