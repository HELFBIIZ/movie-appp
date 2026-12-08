import { expect, test } from '@playwright/test';
import { cineFixture, seekMovie } from './cine-fixtures';

test('a real provider error advances once to the backup and never loops through sources', async ({
  page,
  baseURL,
}) => {
  await cineFixture(page, baseURL!);
  await page.goto('/watch/inception?learn=1');
  const select = page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
  const video = page.frameLocator('iframe[title="Inception player"]').locator('video');
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.readyState))
    .toBeGreaterThan(0);
  await video.evaluate((node) => node.dispatchEvent(new Event('error')));
  await expect(select).toHaveValue('vidsrc');
  await expect(page.getByTestId('movie-caption')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeDisabled();
  await page.locator('iframe[title="Inception player"]').dispatchEvent('error');
  await expect(select).toHaveValue('vidsrc');
  await expect(
    page.getByRole('status').filter({ hasText: 'Нөөц плеер ачаалсангүй' }),
  ).toBeVisible();
  await select.selectOption('cine');
  await expect(page.getByRole('slider', { name: 'Киноны хугацаа', exact: true })).toBeEnabled();
});

test('loading an iframe without media metadata reaches the bounded timeout instead of reporting success', async ({
  page,
  baseURL,
}) => {
  await cineFixture(page, baseURL!);
  await page.route('https://cinesrc.st/embed/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>No media</title>' }),
  );
  await page.clock.install();
  await page.goto('/watch/inception');
  const select = page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
  await expect(select).toHaveValue('cine');
  await expect(page.getByRole('slider', { name: 'Киноны хугацаа', exact: true })).toBeDisabled();
  await page.clock.fastForward(46000);
  await expect(select).toHaveValue('vidsrc');
});

test('changing the provider source clears the old captions and clock until real metadata and time return', async ({
  page,
  baseURL,
}) => {
  await cineFixture(page, baseURL!);
  await page.goto('/watch/inception?learn=1');
  const seek = page.getByRole('slider', { name: 'Киноны хугацаа', exact: true });
  await expect(seek).toBeEnabled();
  await seekMovie(page, 2);
  await expect(page.getByTestId('movie-caption')).toContainText('Бид дахин');
  const body = page.frameLocator('iframe[title="Inception player"]').locator('body');
  await body.evaluate(() =>
    parent.postMessage({ type: 'cinesrc:sourceused', sourceId: 'fixture B' }, '*'),
  );
  await expect(page.getByTestId('movie-caption')).toBeEmpty();
  await expect(seek).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeDisabled();
  await body.evaluate(() => {
    const video = document.querySelector('video')!;
    video.dispatchEvent(new Event('loadedmetadata'));
  });
  await expect(seek).toBeEnabled();
  await expect(page.getByTestId('movie-caption')).toContainText('Бид дахин');
});
