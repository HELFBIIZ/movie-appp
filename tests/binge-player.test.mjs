import assert from 'node:assert/strict';
import test from 'node:test';
import { createBingeSession, BINGE_ORIGIN } from '../src/lib/learning/player-adapter/binge.ts';
import { vidsrcUrl } from '../src/lib/watch/providers.ts';
import { getGenerated } from '../src/lib/generated-store.js';

function fixture(src = BINGE_ORIGIN + '/embed/movie/27205', identity) {
  const commands = [],
    states = [];
  const frame = {
    src,
    isConnected: true,
    contentWindow: { postMessage: (message, origin) => commands.push({ message, origin }) },
  };
  const session = createBingeSession(frame, 27205, (value) => states.push(value), identity);
  session.reset();
  const event = (name, info) => ({
    origin: BINGE_ORIGIN,
    source: frame.contentWindow,
    data: { source: 'bingeapi_player', event: name, info },
  });
  const receive = (name, info) => session.receive(event(name, info));
  return { frame, session, event, receive, commands, state: () => states.at(-1) };
}

test('Binge requires matching origin, actual frame, content path and well formed numeric events', () => {
  const f = fixture();
  for (const event of [
    { ...f.event('time', 2), origin: 'https://bingeapi.st.evil.example' },
    { ...f.event('duration', 100), source: {} },
    f.event('time', '2'),
    f.event('time', -1),
    f.event('time', NaN),
    f.event('duration', 0),
    f.event('duration', Infinity),
    { ...f.event('time', 2), data: { source: 'wrong', event: 'time', info: 2 } },
  ])
    f.session.receive(event);
  assert.equal(f.state().time, null);
  assert.equal(f.session.seek(4), false);
  f.receive('time', 0);
  assert.equal(f.state().time, null);
  f.receive('duration', 100);
  assert.equal(f.state().time, 0);
  assert.equal(f.state().contentVerified, false);
  f.frame.src = BINGE_ORIGIN + '/embed/movie/42';
  f.receive('time', 10);
  assert.equal(f.state().time, 0);
  assert.equal(f.session.seek(4), false);
  f.session.dispose();
});

test('Binge replay waits for real seek acknowledgement and stops at the reported sentence end', () => {
  const f = fixture();
  f.receive('duration', 100);
  f.receive('time', 20);
  assert.equal(f.session.replay(2, 5), true);
  assert.equal(f.state().time, 20);
  assert.equal(f.state().status, 'seek-pending');
  assert.deepEqual(f.commands.at(-1), {
    message: { source: 'bingeapi_player_command', command: 'seek', value: 2 },
    origin: BINGE_ORIGIN,
  });
  f.receive('time', 2);
  f.receive('seek', 12);
  assert.equal(
    f.commands.some((v) => v.message.command === 'play'),
    false,
  );
  f.receive('seek', 2);
  assert.equal(f.state().capabilities.seek, true);
  assert.equal(f.commands.at(-1).message.command, 'play');
  f.receive('time', 5);
  assert.equal(f.commands.at(-1).message.command, 'pause');
  assert.ok(f.commands.every((v) => v.origin === BINGE_ORIGIN));
  assert.equal(f.session.replay(2, 101), false);
  f.session.dispose();
});

test('Binge seek timeout, source failure and server changes revoke stale clocks and loops', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture();
  f.receive('duration', 100);
  f.receive('time', 20);
  f.session.replay(2, 5, true);
  t.mock.timers.tick(5001);
  assert.equal(f.state().status, 'seek-unconfirmed');
  f.receive('seek', 2);
  assert.equal(
    f.commands.some((v) => v.message.command === 'play'),
    false,
  );
  f.receive('serverchange', 'different edition');
  assert.equal(f.state().time, null);
  assert.equal(f.session.seek(2), false);
  f.receive('time', 3);
  assert.equal(f.state().time, null);
  f.receive('duration', 80);
  assert.equal(f.state().time, 3);
  f.receive('error', 'unavailable');
  assert.equal(f.state().status, 'error');
  assert.equal(f.state().time, null);
  f.receive('time', 3);
  assert.equal(f.state().time, null);
  f.session.dispose();
  t.mock.timers.reset();
});

test('Binge looping cancels on user pause, disposal, invalid time or document reset', () => {
  const f = fixture();
  f.receive('duration', 100);
  f.receive('time', 20);
  f.session.replay(2, 5, true);
  f.receive('seek', 2);
  f.receive('time', 5);
  assert.equal(f.commands.at(-1).message.command, 'seek');
  f.receive('seek', 2);
  f.receive('pause', null);
  const count = f.commands.length;
  f.receive('time', 5);
  assert.equal(f.commands.length, count);
  f.receive('time', 101);
  assert.equal(f.state().time, null);
  f.receive('duration', 100);
  f.receive('time', 4);
  f.session.reset();
  assert.equal(f.state().time, null);
  f.session.dispose();
  f.receive('time', 5);
  assert.equal(f.session.play(), false);
});

test('Binge TV uses the selected episode and disables internal navigation that would retain another episode captions', () => {
  const url = vidsrcUrl({ tmdbId: 27205 }, true, 2, 4);
  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/embed/tv/27205/2/4');
  for (const key of ['episodes', 'next', 'autonext'])
    assert.equal(parsed.searchParams.get(key), '0');
  const f = fixture(url, { mediaType: 'tv', season: 2, episode: 4 });
  f.receive('duration', 100);
  f.receive('time', 2);
  assert.equal(f.state().time, 2);
  parsed.searchParams.delete('episodes');
  f.frame.src = parsed.href;
  assert.equal(f.session.seek(4), false);
  f.session.dispose();
});

test('the 1961 Whiplash series cannot inherit the unrelated 2014 film subtitle file', () => {
  assert.equal(getGenerated('whiplash-1961'), null);
  assert.equal(getGenerated('whiplash-1961-S01E01'), null);
  assert.ok(getGenerated('whiplash')?.content);
});
