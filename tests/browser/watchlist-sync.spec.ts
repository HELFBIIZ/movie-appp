import { expect, test, type Page } from '@playwright/test';
import { isolatedAuthServer } from './isolated-auth-server';

let fixture: Awaited<ReturnType<typeof isolatedAuthServer>>;
test.beforeAll(async () => {
  fixture = await isolatedAuthServer();
});
test.afterAll(async () => {
  await fixture?.close();
});

async function call(page: Page, route: string, method = 'GET', body?: unknown) {
  return page.evaluate(
    async ({ route, method, body }) => {
      const response = await fetch(route, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    },
    { route, method, body },
  );
}
const saved = async (page: Page) =>
  ((await call(page, '/api/favorites')).body.favorites as { movieId: string }[]).map(
    (f) => f.movieId,
  );

test('a guest watchlist moves into the account on sign-in and saving is idempotent', async ({
  browser,
}) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(`${fixture.base}/login`);
    await page.evaluate(() =>
      localStorage.setItem('moviez-watchlist', JSON.stringify(['inception', 'not-a-real-title'])),
    );
    expect(
      (
        await call(page, '/api/auth/register', 'POST', {
          email: 'watchlist-sync@example.test',
          username: 'watchlist_sync',
          password: 'local-fixture-only-password',
        })
      ).status,
    ).toBe(200);

    // Any page load after sign-in moves the guest list into the account.
    await page.goto(`${fixture.base}/watchlist`);
    await expect.poll(() => saved(page)).toEqual(['inception']);
    expect(await page.evaluate(() => localStorage.getItem('moviez-watchlist'))).toBe('[]');
    await expect(page.getByRole('heading', { name: /Inception/ }).first()).toBeVisible();

    // Removing twice (a stale tab, a second device) must not re-add the title.
    for (let i = 0; i < 2; i++)
      expect(
        (await call(page, '/api/favorites', 'POST', { slug: 'inception', saved: false })).body,
      ).toMatchObject({ favorited: false });
    expect(await saved(page)).toEqual([]);
    for (let i = 0; i < 2; i++)
      await call(page, '/api/favorites', 'POST', { slug: 'inception', saved: true });
    expect(await saved(page)).toEqual(['inception']);

    // Bad input and unknown titles are rejected.
    expect((await call(page, '/api/favorites', 'POST', { slug: '../x', saved: true })).status).toBe(
      400,
    );
    expect(
      (await call(page, '/api/favorites', 'POST', { slug: 'no-such-title', saved: true })).status,
    ).toBe(404);
    expect((await call(page, '/api/favorites', 'PUT', { slugs: 'inception' })).status).toBe(400);
  } finally {
    await context.close();
  }
});
