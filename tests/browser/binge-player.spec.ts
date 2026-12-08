import { expect, test } from '@playwright/test';
import { dismissPlacement } from './learning-fixtures';

test('documented Binge protocol follows real events, waits for seek ACK and clears on server/document change; not film verification', async ({
  page,
  baseURL,
}) => {
  await dismissPlacement(page);
  await page.route('**/api/watch/inception', (route) => route.fulfill({ json: { allowed: true } }));
  await page.route('https://cinesrc.st/**', (route) => route.abort());
  await page.route('https://embedmaster.link/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Unsupported clock fixture</title>',
    }),
  );
  await page.route('**/api/learning/subtitles?**', (route) =>
    route.fulfill({
      json: {
        english:
          'WEBVTT\n\n00:00:02.000 --> 00:00:05.000\nThe train is here.\n\n00:00:20.000 --> 00:00:24.000\nI need help.\n',
        mongolian:
          'WEBVTT\n\n00:00:02.000 --> 00:00:05.000\nГалт тэрэг энд байна.\n\n00:00:20.000 --> 00:00:24.000\nНадад тусламж хэрэгтэй.\n',
        notice: 'Original protocol fixture, not film dialogue.',
      },
    }),
  );
  await page.route('https://bingeapi.st/embed/movie/27205?**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Original protocol fixture</title>
      <button id="reset">Change server</button><button id="next">Move time</button>
      <script>
        const origin=${JSON.stringify(new URL(baseURL!).origin)};
        const emit=(event,info)=>parent.postMessage({source:'bingeapi_player',event,info},origin);
        window.commands=[];
        addEventListener('message',e=>{
          if(e.origin!==origin||e.source!==parent||e.data.source!=='bingeapi_player_command')return;
          window.commands.push(e.data.command);
          if(e.data.command==='seek')setTimeout(()=>emit('seek',e.data.value),100);
        });
        document.querySelector('#reset').onclick=()=>emit('serverchange','fixture B');
        document.querySelector('#next').onclick=()=>{emit('duration',100);emit('time',20);};
        emit('duration',100);emit('time',2.2);
      </script>`,
    }),
  );
  await page.goto('/watch/inception?learn=1');
  const providers = page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
  await providers.selectOption('vidsrc');
  await expect(page.getByTestId('active-cue')).toContainText('The train is here.');
  await page.getByText('Хадмалын файл', { exact: true }).click();
  await expect(page.getByText('Киноны хугацаа: 00:02', { exact: true })).toBeVisible();
  const frame = page.frameLocator('iframe[title="Inception player"]');
  await page.getByRole('button', { name: 'Дахин сонсох', exact: true }).click();
  await expect
    .poll(() => frame.locator('body').evaluate(() => Reflect.get(window, 'commands')))
    .toContain('play');
  await frame.locator('#next').click();
  await expect(page.getByText('Киноны хугацаа: 00:20', { exact: true })).toBeVisible();
  // Replay intentionally pins the sentence until the learner resumes following.
  await page.getByRole('button', { name: 'Видеогоо дагах', exact: true }).click();
  await expect(page.getByTestId('active-cue')).toContainText('I need help.');
  await frame.locator('#reset').click();
  await expect(page.getByText('Киноны хугацаа: 00:20', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeDisabled();
  await frame.locator('#next').click();
  await expect(page.getByText('Киноны хугацаа: 00:20', { exact: true })).toBeVisible();
  await page
    .getByRole('group', { name: 'Watch mode' })
    .getByRole('button', { name: 'Кино үзэх', exact: true })
    .click();
  await page
    .getByRole('group', { name: 'Watch mode' })
    .getByRole('button', { name: 'Үг сурах', exact: true })
    .click();
  await expect(providers).toHaveValue('vidsrc');
  await page.getByText('Хадмалын файл', { exact: true }).click();
  await expect(page.getByText('Киноны хугацаа: 00:20', { exact: true })).toBeVisible();
  // A later document load must clear the old clock even with the same iframe URL.
  await page
    .locator('iframe[title="Inception player"]')
    .evaluate((element) => element.dispatchEvent(new Event('load')));
  await expect(page.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeDisabled();
  await providers.selectOption('embedmaster');
  await expect(page.getByRole('button', { name: 'Дахин сонсох', exact: true })).toBeDisabled();
});
