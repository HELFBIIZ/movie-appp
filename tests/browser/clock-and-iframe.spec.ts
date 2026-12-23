import { expect, test } from '@playwright/test';
import { dismissPlacement } from './learning-fixtures';

test('the static learning dashboard hydrates on a different day and uses the learner clock in Ulaanbaatar', async ({
  page,
}) => {
  await dismissPlacement(page);
  await page.clock.install({ time: new Date('2032-01-02T12:00:00Z') });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/learning');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Миний англи хэл', exact: true }),
  ).toBeVisible();
  await page.getByText('Дэлгэрэнгүй ахиц', { exact: true }).click();
  await expect(page.locator('[title="2032-01-02: 0.0 минут"]')).toHaveCount(1);
  await expect(
    page.getByRole('img', { name: 'Өдөр бүрийн сонссон хугацаа' }).locator('[title]'),
  ).toHaveCount(14);
  expect(errors).toEqual([]);
});

test('external player scripts retain their origin but cannot navigate the site or open popups', async ({
  page,
}) => {
  await dismissPlacement(page);
  const origin = new URL(test.info().project.use.baseURL || 'http://127.0.0.1:3100').origin;
  await page.route('**/api/watch/inception', (route) => route.fulfill({ json: { allowed: true } }));
  await page.route('https://bingeapi.st/**', (route) => route.abort());
  await page.route('https://embedmaster.link/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><button id="escape">Fixture play</button><script>
    document.getElementById('escape').onclick=()=>{
      let navigationBlocked=false;
      try{top.location.href='https://www.google.com/';}catch{navigationBlocked=true;}
      let popupBlocked=false;
      try{popupBlocked=window.open('about:blank','_blank')===null;}catch{popupBlocked=true;}
      parent.postMessage({type:'qa:player-sandbox',navigationBlocked,popupBlocked,frameOrigin:location.origin},${JSON.stringify(origin)});
    };
  </script>`,
    }),
  );
  await page.goto('/watch/inception');
  await page.evaluate(() => {
    window.addEventListener('message', (event) => {
      const frame = document.querySelector(
        'iframe[title="Inception player"]',
      ) as HTMLIFrameElement | null;
      if (
        event.origin === 'https://embedmaster.link' &&
        event.source === frame?.contentWindow &&
        event.data?.type === 'qa:player-sandbox'
      )
        Reflect.set(window, '__qaSandbox', event.data);
    });
  });
  await page.getByRole('combobox', { name: 'Тоглуулагч', exact: true }).selectOption('embedmaster');
  const frame = page.getByTitle('Inception player');
  await expect(frame).toHaveAttribute(
    'sandbox',
    'allow-scripts allow-same-origin allow-forms allow-presentation',
  );
  const contextPages = page.context().pages().length;
  await page
    .frameLocator('iframe[title="Inception player"]')
    .getByRole('button', { name: 'Fixture play', exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, '__qaSandbox')))
    .toEqual({
      type: 'qa:player-sandbox',
      navigationBlocked: true,
      popupBlocked: true,
      frameOrigin: 'https://embedmaster.link',
    });
  await expect(page).toHaveURL(/\/watch\/inception$/);
  expect(page.context().pages()).toHaveLength(contextPages);
});
