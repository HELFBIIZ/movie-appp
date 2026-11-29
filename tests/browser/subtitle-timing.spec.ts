import { expect, test } from '@playwright/test';
import { dismissPlacement } from './learning-fixtures';
import { parseVtt } from '../../src/lib/learning/vtt';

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

test('all players distinguish supplied captions from internal CC and retain independent movie/provider timing after reload', async ({
  page,
}) => {
  await dismissPlacement(page);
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
  const timing = page.locator('#watch-subtitle-timing');
  await timing.locator('summary').click();
  await timing.getByRole('button', { name: 'Хадмал эрт гарч байна', exact: true }).click();
  await timing.getByRole('button', { name: 'Хадмал эрт гарч байна', exact: true }).click();
  await expect(frame).not.toHaveAttribute('src', /offset/);
  await timing.getByRole('button', { name: 'Хэрэглэх', exact: true }).click();
  await expect(frame).toHaveAttribute('src', /inception\.vtt%3Foffset%3D1/);
  await player.selectOption('embedmaster');
  await timing.locator('summary').click();
  await expect(timing.getByRole('spinbutton')).toHaveValue('0');
  await timing.getByRole('spinbutton').fill('-1');
  await timing.getByRole('button', { name: 'Хэрэглэх', exact: true }).click();
  await expect(frame).toHaveAttribute('src', /inception\.vtt%3Foffset%3D-1/);
  for (const provider of ['cine', 'superembed', 'embedapi']) {
    await player.selectOption(provider);
    await timing.locator('summary').click();
    await expect(timing).toContainText('тухайн тоглуулагчийн хадмалын тохиргооноос');
    await expect(frame).not.toHaveAttribute('src', /offset|sub_url/);
  }
  await page.reload();
  await timing.locator('summary').click();
  await expect(timing.getByRole('spinbutton')).toHaveValue('1');
  await expect(frame).toHaveAttribute('src', /inception\.vtt%3Foffset%3D1/);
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
