import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { cineFixture, seekMovie } from './cine-fixtures';

test('managed Cine captions and learning follow decoded video through seek, pause, fullscreen and caption toggling without reload', async ({
  page,
  baseURL,
}) => {
  const fixture = await cineFixture(page, baseURL!);
  await page.goto('/watch/inception');
  const providers = page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
  await expect(providers.getByRole('option')).toHaveCount(2);
  await expect(providers).toHaveValue('cine');
  const frame = page.frameLocator('iframe[title="Inception player"]');
  const video = frame.locator('video');
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.readyState))
    .toBeGreaterThanOrEqual(2);
  await expect(page.getByRole('slider', { name: 'Киноны хугацаа', exact: true })).toBeEnabled();
  await seekMovie(page, 2);
  await expect(page.getByTestId('movie-caption')).toContainText('Бид дахин оролдож болно.');
  await page.getByRole('button', { name: 'Үг сурах', exact: true }).click();
  await expect(page.getByTestId('active-cue')).toContainText('We can try again.');
  await page.getByRole('button', { name: 'Бүх хадмал', exact: true }).click();
  await page.getByRole('button', { name: '00:06 руу очих', exact: true }).click();
  await expect(page.getByTestId('movie-caption')).toContainText('Галт тэрэг энд байна.');
  await expect(page.getByTestId('active-cue')).toContainText('The train is here.');
  await page.getByRole('button', { name: 'Бүтэн дэлгэц', exact: true }).click();
  expect(
    await page
      .getByTestId('movie-caption')
      .evaluate((node) => document.fullscreenElement?.contains(node)),
  ).toBe(true);
  await expect(page.getByTestId('movie-caption')).toContainText('Галт тэрэг');
  mkdirSync('.refactor-evidence/preview', { recursive: true });
  await page.screenshot({ path: '.refactor-evidence/preview/two-player-fullscreen.png' });
  await page.evaluate(() => document.exitFullscreen());
  await page.getByText('Subtitles', { exact: true }).click();
  await page.getByRole('button', { name: 'Хадмал унтраах', exact: true }).click();
  await expect(page.getByTestId('movie-caption')).toBeEmpty();
  await page.getByRole('button', { name: 'Хадмал асаах', exact: true }).click();
  await expect(page.getByTestId('movie-caption')).toContainText('Галт тэрэг');
  await page.getByRole('button', { name: 'Тоглуулах', exact: true }).click();
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(false);
  await page.getByRole('button', { name: 'Түр зогсоох', exact: true }).click();
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: '.refactor-evidence/preview/two-player-mobile.png',
    fullPage: true,
  });
  expect(fixture.loads()).toBe(1);
});

test('mobile fullscreen fallback fills the viewport and exits without reloading the movie', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      configurable: true,
      value: undefined,
    }),
  );
  const fixture = await cineFixture(page, baseURL!);
  await page.goto('/watch/inception');
  await expect(page.getByRole('slider', { name: 'Киноны хугацаа', exact: true })).toBeEnabled();
  await seekMovie(page, 2);
  await page.getByRole('button', { name: 'Бүтэн дэлгэц', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Хаах', exact: true })).toBeVisible();
  const bounds = await page
    .getByRole('group', { name: 'Киноны удирдлага', exact: true })
    .locator('..')
    .boundingBox();
  expect(bounds?.x).toBe(0);
  expect(bounds?.y).toBe(0);
  expect(bounds?.width).toBe(390);
  expect(bounds?.height).toBe(844);
  await expect(page.getByTestId('movie-caption')).toContainText('Бид дахин');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Хаах', exact: true })).toHaveCount(0);
  expect(fixture.loads()).toBe(1);
});
