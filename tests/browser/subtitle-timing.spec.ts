import { expect, test } from '@playwright/test';
import { dismissPlacement } from './learning-fixtures';
import { parseVtt } from '../../src/lib/learning/vtt';
import { getGenerated } from '../../src/lib/generated-store';
import { mongolianTrack } from '../../src/lib/learning/captions';
import { parseExistingVtt } from '../../src/lib/learning/movie';

test('Brand New Day Mongolian captions carry the automatic 62-second correction with no learner offset', async ({
  request,
}) => {
  const generated = getGenerated('spider-man-brand-new-day');
  if (!generated) throw new Error('Missing bundled Brand New Day captions');
  const track = mongolianTrack(generated.content);
  if (!track) throw new Error('Missing Mongolian cue text');
  const raw = track.content;
  const before = parseExistingVtt(raw);
  const response = await request.get(
    '/api/subtitles/mongolian/spider-man-brand-new-day.vtt?rev=mn62-v1',
  );
  expect(response.status()).toBe(200);
  expect(response.headers()['x-subtitle-automatic-delay']).toBe('62');
  const after = parseExistingVtt(await response.text());
  expect(after).toHaveLength(before.length);
  for (let i = 0; i < before.length; i++) {
    expect(after[i].start).toBeCloseTo(before[i].start + 62, 3);
    expect(after[i].end).toBeCloseTo(before[i].end + 62, 3);
    expect(after[i].text).toBe(before[i].text);
  }
});

test('real VTT delay changes timestamps, retains text and CORS, and rejects invalid offsets before reading stored captions', async ({
  request,
}) => {
  const original = await request.get('/api/subtitles/mongolian/12-angry-men');
  const delayed = await request.get('/api/subtitles/mongolian/12-angry-men.vtt?offset=2.5');
  expect(delayed.status()).toBe(200);
  expect(delayed.headers()['access-control-allow-origin']).toBe('*');
  const before = parseVtt(await original.text());
  const after = parseVtt(await delayed.text());
  expect(after).toHaveLength(before.length);
  for (let index = 0; index < before.length; index++) {
    expect(after[index].start).toBeCloseTo(before[index].start + 2.5, 3);
    expect(after[index].end).toBeCloseTo(before[index].end + 2.5, 3);
    expect(after[index].text).toBe(before[index].text);
  }
  for (const source of [
    'mongolian/inception',
    'source/12345678-1234-1234-1234-123456789abc',
    'translated/12345678-1234-1234-1234-123456789abc',
  ])
    expect((await request.get(`/api/subtitles/${source}.vtt?offset=NaN`)).status()).toBe(400);
});

test('viewer timing controls shift site captions per player and ignore pre-correction delays', async ({
  page,
}) => {
  await dismissPlacement(page);
  await page.addInitScript(() =>
    localStorage.setItem('vxnta.caption-timing.v1:inception:vidsrc:0', '120'),
  );
  await page.route('**/api/watch/**', (route) => route.fulfill({ json: { allowed: true } }));
  await page.route(
    /https:\/\/(bingeapi|cinesrc|multiembed|embedmaster|watch\.embed-api)\./,
    (route) => route.abort(),
  );
  await page.route('**/api/subtitles/mongolian/inception', (route) =>
    route.fulfill({
      contentType: 'text/vtt',
      body: 'WEBVTT\n\n00:01.000 --> 00:04.000\nСайн байна уу!\n',
    }),
  );
  await page.goto('/watch/inception');
  const player = page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
  const frame = page.getByTitle('Inception player');
  const controls = page.locator('#watch-subtitle-timing');
  await expect(controls).toHaveCount(1);
  // A v1 delay from before server corrections is not restored.
  await expect(frame).not.toHaveAttribute('src', /offset/);
  await expect(frame).toHaveAttribute('src', /inception\.vtt/);
  await controls.locator('summary').click();
  await controls.getByRole('button', { name: 'Хадмал эрт гарч байна' }).click();
  await controls.getByRole('button', { name: 'Хадмал эрт гарч байна' }).click();
  await controls.getByRole('button', { name: 'Хэрэглэх' }).click();
  await expect(frame).toHaveAttribute('src', /inception\.vtt%3Foffset%3D1(?![\d.])/);
  // Each player keeps its own delay; internal-CC players receive no caption.
  await player.selectOption('embedmaster');
  await expect(frame).not.toHaveAttribute('src', /offset/);
  for (const provider of ['cine', 'superembed', 'embedapi']) {
    await player.selectOption(provider);
    await expect(frame).not.toHaveAttribute('src', /offset|sub_url/);
  }
  await player.selectOption('vidsrc');
  await page.reload();
  await expect(frame).toHaveAttribute('src', /inception\.vtt%3Foffset%3D1(?![\d.])/);
});

test('health check does not treat an ephemeral local seeded database as production persistence or leak connection data', async ({
  request,
}) => {
  test.skip(
    Boolean(process.env.SCENECHAIN_BASE_URL),
    'Only assert missing deployment configuration against the disposable local server.',
  );
  const response = await request.get('/api/health');
  expect(response.status()).toBe(503);
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(await response.json()).toEqual({ ok: false });
});
