import { expect, test } from '@playwright/test';
import { getGenerated } from '../../src/lib/generated-store';
import { mongolianTrack } from '../../src/lib/learning/captions';

test('an older saved Brand New Day Mongolian file gets the same 62-second correction without learner controls or double offsets', async ({
  page,
}) => {
  const generated = getGenerated('spider-man-brand-new-day');
  if (!generated) throw new Error('Missing caption fixture');
  const track = mongolianTrack(generated.content);
  if (!track) throw new Error('Missing Mongolian fixture');
  const key = 'vxnta.scenechain.captions.spider-man-brand-new-day.v2';
  await page.addInitScript(
    ({ key, mn }) => {
      if (window.top !== window) return;
      sessionStorage.setItem('vxnta.scenechain.placement.dismissed.v1', '1');
      localStorage.setItem(
        key,
        JSON.stringify({
          english: 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nThis is a timing fixture.\n',
          mongolian: mn,
          enOffset: 6,
          mnOffset: 12,
          englishSource: 'manual',
          mongolianSource: 'manual',
        }),
      );
    },
    { key, mn: track.content },
  );
  await page.route('**/api/watch/spider-man-brand-new-day', (route) =>
    route.fulfill({ json: { allowed: true } }),
  );
  await page.route('https://cinesrc.st/**', (route) => route.abort());
  await page.route('**/api/learning/subtitles?**', (route) =>
    route.fulfill({
      json: { english: '', mongolian: '', notice: 'Protocol migration fixture only.' },
    }),
  );
  await page.goto('/watch/spider-man-brand-new-day?learn=1');
  await page.getByRole('button', { name: 'Бүх хадмал', exact: true }).click();
  await expect(page.getByRole('button', { name: '00:01 руу очих', exact: true })).toHaveCount(1);
  // Viewer controls are available; no stale delay is applied without them.
  await expect(page.locator('#watch-subtitle-timing')).toHaveCount(1);
  const saved = await page.evaluate((key) => {
    const value = JSON.parse(localStorage.getItem(key)!);
    const backup = JSON.parse(localStorage.getItem(key + '.previous-offsets')!);
    return {
      enOffset: value.enOffset,
      mnOffset: value.mnOffset,
      first: value.mongolian.match(/\d\d:\d\d:\d\d\.\d\d\d/)?.[0],
      oldMnOffset: backup.mnOffset,
    };
  }, key);
  expect(saved).toEqual({ enOffset: 0, mnOffset: 0, first: '00:02:14.188', oldMnOffset: 12 });
});
