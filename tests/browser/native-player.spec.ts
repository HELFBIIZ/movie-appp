import { expect, test } from '@playwright/test';
import { dismissPlacement } from './learning-fixtures';

test('watch transport errors offer retry without a payment prompt and recover on a fresh request', async ({
  page,
}) => {
  await dismissPlacement(page);
  let fail = true;
  await page.route('**/api/watch/inception', (route) =>
    fail ? route.abort() : route.fulfill({ json: { allowed: true } }),
  );
  await page.route('https://bingeapi.st/**', (route) => route.abort());
  await page.goto('/watch/inception');
  await expect(page.getByRole('status').filter({ hasText: 'Холболт тасарлаа' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'VIP эрх авах', exact: true })).toHaveCount(0);
  fail = false;
  await page.getByRole('button', { name: 'Дахин оролдох', exact: true }).click();
  await expect(page.getByTitle('Inception player')).toBeVisible();
});

test('switching watch routes cannot retain another movie access grant or subtitle state', async ({
  page,
}) => {
  await dismissPlacement(page);
  await page.route('**/api/watch/inception', (route) => route.fulfill({ json: { allowed: true } }));
  await page.route('https://bingeapi.st/**', (route) => route.abort());
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/watch/spider-man-brand-new-day', async (route) => {
    await pending;
    await route.fulfill({ status: 402, json: { error: { code: 'SUBSCRIPTION_REQUIRED' } } });
  });
  await page.goto('/watch/inception');
  await expect(page.getByTitle('Inception player')).toBeVisible();
  await page.evaluate(() => {
    const router = Reflect.get(Reflect.get(window, 'next'), 'router');
    router.push('/watch/spider-man-brand-new-day');
  });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spider-Man: Brand New Day');
  await expect(
    page.locator('iframe[title$=" player"], video[aria-label="Шууд видео тоглуулагч"]'),
  ).toHaveCount(0);
  release?.();
  await expect(
    page.getByRole('heading', { name: 'Кино үзэхэд VIP эрх хэрэгтэй', exact: true }),
  ).toBeVisible();
  await expect(
    page.locator('iframe[title$=" player"], video[aria-label="Шууд видео тоглуулагч"]'),
  ).toHaveCount(0);
});

test('diagnostics and direct stream requests reject guests before exposing configuration or resolving media', async ({
  request,
}) => {
  expect((await request.get('/api/envtest')).status()).toBe(401);
  expect((await request.get('/api/subtitles/mongolian/constructor')).status()).toBe(404);
  expect((await request.get('/api/stream/tmdb?tmdbId=27205&type=movie')).status()).toBe(401);
  expect(
    (
      await request.post('/api/watch/inception/progress', { data: { watchedSeconds: 3000 } })
    ).status(),
  ).toBe(401);
});
