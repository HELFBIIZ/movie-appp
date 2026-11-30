import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dismissPlacement } from './learning-fixtures';

async function setup(page: Page) {
  await dismissPlacement(page);
  await page.route('**/api/watch/inception', (route) => route.fulfill({ json: { allowed: true } }));
  await page.route('https://bingeapi.st/**', (route) => route.abort());
  await page.route(/\/api\/subtitles\/mongolian\/inception(?:\.vtt)?$/, (route) =>
    route.fulfill({
      contentType: 'text/vtt',
      body: 'WEBVTT\n\n00:01.000 --> 00:04.000\nБид дахин оролдож болно.\n',
    }),
  );
  await page.route('**/api/learning/subtitles?**', (route) =>
    route.fulfill({
      json: {
        english: 'WEBVTT\n\n00:01.000 --> 00:04.000\nWe can try again.\n',
        mongolian: '',
        notice: 'Original media fixture only.',
      },
    }),
  );
  await page.route('**/qa/recovery.webm', (route) =>
    route.fulfill({
      body: readFileSync('tests/fixtures/last-train.webm'),
      contentType: 'video/webm',
    }),
  );
  await page.goto('/watch/inception', { waitUntil: 'domcontentloaded' });
  return page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
}

test('real HLS denial advances through a bounded candidate list, clears the clock and supports a successful retry', async ({
  page,
}) => {
  let denied = true;
  const variants: number[] = [];
  let manifestRequests = 0;
  await page.route('**/api/stream/tmdb?**', (route) => {
    const query = new URL(route.request().url()).searchParams;
    variants.push(Number(query.get('variant')));
    return route.fulfill({
      json: {
        url: denied ? '/qa/denied.m3u8' : '/qa/recovery.webm',
        provider: 'Original protocol fixture',
        candidates: [{}, {}],
      },
    });
  });
  await page.route('**/qa/denied.m3u8', (route) => {
    manifestRequests++;
    return route.fulfill({ status: 403, json: { error: 'Fixture access denied' } });
  });
  const player = await setup(page);
  await player.selectOption('hls');
  await page.getByRole('button', { name: 'Үг сурах', exact: true }).click();
  await expect.poll(() => variants, { timeout: 15000 }).toEqual([0, 1]);
  await expect(
    page.getByText('Видео эх үүсвэр хандалтыг хаасан байна. Өөр тоглуулагч сонгоорой.', {
      exact: true,
    }),
  ).toBeVisible();
  expect(manifestRequests).toBe(2);
  const practice = page.getByRole('region', { name: 'Өгүүлбэрээр үг сурах' });
  await expect(practice.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeDisabled();
  await expect(
    page.getByText('Кинотой хараахан холбогдоогүй. Одоогоор өгүүлбэрээ гараар сонгоно.', {
      exact: true,
    }),
  ).toBeVisible();
  denied = false;
  await page.getByRole('button', { name: 'Дахин оролдох', exact: true }).click();
  await expect(practice.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeEnabled();
  await expect(
    page.getByText('Видео эх үүсвэр хандалтыг хаасан байна. Өөр тоглуулагч сонгоорой.', {
      exact: true,
    }),
  ).toHaveCount(0);
  expect(variants).toEqual([0, 1, 1]);
  await page.getByRole('button', { name: 'Өөр плеер', exact: true }).click();
  await expect(player).toHaveValue('vidsrc');
});

test('a media source that never delivers metadata reaches a visible deadline and can retry', async ({
  page,
}) => {
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/qa/pending.webm', async (route) => {
    await pending;
    await route.abort().catch(() => {});
  });
  await page.route('**/api/stream/tmdb?**', (route) =>
    route.fulfill({
      json: {
        url: '/qa/pending.webm',
        provider: 'Original protocol fixture',
        candidates: [{}],
      },
    }),
  );
  try {
    const player = await setup(page);
    await player.selectOption('hls');
    await expect(
      page.getByText(
        'Видео нээгдэх хугацаа хэтэрлээ. Дахин оролдох эсвэл өөр тоглуулагч сонгоорой.',
        { exact: true },
      ),
    ).toBeVisible({ timeout: 35000 });
    await expect(page.getByRole('button', { name: 'Дахин оролдох', exact: true })).toBeEnabled();
  } finally {
    release?.();
  }
});

test('losing a previously playable native source disables sentence replay until a fresh load succeeds', async ({
  page,
}) => {
  await page.route('**/api/stream/tmdb?**', (route) =>
    route.fulfill({
      json: {
        url: '/qa/recovery.webm',
        provider: 'Original protocol fixture',
        candidates: [{}],
      },
    }),
  );
  await page.route('**/qa/broken.webm', (route) => route.fulfill({ status: 404 }));
  const player = await setup(page);
  await player.selectOption('hls');
  await page.getByRole('button', { name: 'Үг сурах', exact: true }).click();
  const replay = page
    .getByRole('region', { name: 'Өгүүлбэрээр үг сурах' })
    .getByRole('button', { name: 'Дахин сонсох', exact: true });
  await expect(replay).toBeEnabled();
  await page
    .getByLabel('Шууд видео тоглуулагч', { exact: true })
    .evaluate((video: HTMLVideoElement) => {
      video.src = '/qa/broken.webm';
      video.load();
    });
  await expect(
    page.getByText('Видео ачаалсангүй. Дахин оролдох эсвэл өөр тоглуулагч сонгоорой.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(replay).toBeDisabled();
  await page.getByRole('button', { name: 'Дахин оролдох', exact: true }).click();
  await expect(replay).toBeEnabled();
});
