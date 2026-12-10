import test from 'node:test';
import assert from 'node:assert/strict';
import {
  retimeVtt,
  readCaptionOffset,
  timedCaptionUrl,
  captionTimingKey,
} from '../src/lib/watch/caption-timing.ts';
import { parseVtt } from '../src/lib/learning/vtt.ts';
import { shiftCues, movieCues } from '../src/lib/learning/movie.ts';
import { getPlayerTabs } from '../src/lib/watch/providers.ts';

const content =
  'WEBVTT\n\nfirst\n00:01.000 --> 00:03.000 align:start\n<i>Сайн байна уу!</i>\n\nsecond\n01:02:03.250 --> 01:02:05.500\nДараагийн мөр.\n';
test('positive caption delay moves both ends, preserves gaps, ids, markup and hour timestamps', () => {
  const result = retimeVtt(content, 2.5);
  assert.match(result, /first\n00:00:03.500 --> 00:00:05.500 align:start\n<i>Сайн байна уу!<\/i>/);
  assert.match(result, /01:02:05.750 --> 01:02:08.000/);
  assert.equal(
    parseVtt(result)[1].start - parseVtt(result)[0].end,
    parseVtt(content)[1].start - parseVtt(content)[0].end,
  );
  assert.equal(retimeVtt(content, 0), content);
});
test('advancing captions clips zero safely and drops expired cues instead of attaching their meaning to a later line', () => {
  const shifted = parseVtt(retimeVtt(content, -2));
  assert.equal(shifted[0].start, 0);
  assert.equal(shifted[0].end, 1);
  assert.equal(parseVtt(retimeVtt(content, -3)).length, 1);
  assert.throws(() => retimeVtt(content, Infinity));
  assert.throws(() => retimeVtt(content, 1201));
});
test('caption offset requests accept bounded milliseconds and reject ambiguous or invalid values', () => {
  for (const [query, expected] of [
    ['', 0],
    ['?offset=2.125', 2.125],
    ['?offset=-1200', -1200],
    ['?offset=1200', 1200],
  ])
    assert.equal(readCaptionOffset(`https://example.test/sub.vtt${query}`), expected);
  for (const query of ['NaN', 'Infinity', '1e3', '1201', '0.0001', '-1201', '2&offset=3'])
    assert.equal(readCaptionOffset(`https://example.test/sub.vtt?offset=${query}`), null);
});
test('custom caption URLs remain same-origin and expose only validated VTT paths, not arbitrary proxy targets', () => {
  const origin = 'https://example.test';
  assert.equal(
    timedCaptionUrl('/api/subtitles/mongolian/inception', 0, origin),
    `${origin}/api/subtitles/mongolian/inception.vtt`,
  );
  assert.equal(
    timedCaptionUrl('/api/subtitles/mongolian/spider-man-brand-new-day', 0, origin),
    `${origin}/api/subtitles/mongolian/spider-man-brand-new-day.vtt?rev=mn62-v1`,
  );
  assert.equal(
    timedCaptionUrl('/api/subtitles/mongolian/inception', 2, origin),
    `${origin}/api/subtitles/mongolian/inception.vtt?offset=2`,
  );
  assert.equal(
    timedCaptionUrl('/api/subtitles/source/12345678-1234-1234-1234-123456789abc', -1.5, origin),
    `${origin}/api/subtitles/source/12345678-1234-1234-1234-123456789abc.vtt?offset=-1.5`,
  );
  for (const input of [
    'https://evil.test/api/subtitles/mongolian/inception',
    '//evil.test/file.vtt',
    '/api/subtitles/mongolian/../envtest',
    '/api/subtitles/mongolian/inception?offset=2',
    '/api/subtitles/mongolian/inception#x',
  ])
    assert.equal(timedCaptionUrl(input, 2, origin), null);
});
test('provider and episode timing preferences cannot leak into other films or native stream variants', () => {
  const keys = [
    captionTimingKey('film', 'cine'),
    captionTimingKey('film', 'hls'),
    captionTimingKey('film', 'hls', 1),
    captionTimingKey('series-S01E01', 'hls'),
    captionTimingKey('series-S01E02', 'hls'),
  ];
  assert.equal(new Set(keys).size, keys.length);
});
test('learning and native VTT use the same film delay without losing translations or changing cue duration', () => {
  const english = parseVtt('WEBVTT\n\n00:01.000 --> 00:03.000\nHello there.\n');
  const mn = parseVtt(content).slice(0, 1);
  const learning = shiftCues(movieCues(mn, english, 0, 0), 2.5);
  const native = parseVtt(retimeVtt(content, 2.5));
  assert.equal(learning[0].start, native[0].start);
  assert.equal(learning[0].end, native[0].end);
  assert.equal(learning[0].translation, 'Сайн байна уу!');
});
test('exactly two players retain supported caption boundaries without invented subtitle commands', () => {
  const previous = globalThis.window;
  globalThis.window = { location: { origin: 'https://example.test' } };
  try {
    const tabs = getPlayerTabs({ tmdbId: 27205 }, false, 1, 1, 'inception', {
      url: null,
      label: 'Mongolian',
      enabled: true,
      offset: 2,
    });
    assert.deepEqual(
      tabs.map((tab) => tab.id),
      ['cine', 'vidsrc'],
    );
    assert.match(tabs[0].url, /controls=false/);
    assert.doesNotMatch(tabs[0].url, /offset|sub_url/);
    assert.match(tabs[1].url, /inception\.vtt%3Foffset%3D2/);
    const tv = getPlayerTabs({ tmdbId: 1396 }, true, 2, 3, 'show-S02E03');
    assert.equal(tv.length, 2);
    assert.match(tv[0].url, /s=2&e=3&controls=false&autonext=false/);
  } finally {
    globalThis.window = previous;
  }
});
