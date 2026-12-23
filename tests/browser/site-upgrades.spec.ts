import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@libsql/client';
import path from 'node:path';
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
const password = 'local-fixture-only-password';
async function signUp(page: Page, name: string) {
  await page.goto(`${fixture.base}/login`);
  await page.evaluate(() => sessionStorage.setItem('vxnta.scenechain.placement.dismissed.v1', '1'));
  const created = await call(page, '/api/auth/register', 'POST', {
    email: `${name}@example.test`,
    username: name,
    password,
  });
  expect(created.status).toBe(200);
  return created.body.user.id as string;
}

test('viewer ratings rank the top list, profiles show activity and the admin dashboard is in Mongolian', async ({
  browser,
}) => {
  const first = await browser.newContext(),
    second = await browser.newContext();
  try {
    const a = await first.newPage(),
      b = await second.newPage();
    const adminId = await signUp(a, 'upgrade_admin');
    await signUp(b, 'upgrade_viewer');

    // Ratings are 1–5; 6+ is rejected instead of failing in the database.
    expect((await call(a, '/api/reviews', 'POST', { slug: 'inception', rating: 7 })).status).toBe(
      400,
    );
    for (const page of [a, b]) {
      expect(
        (await call(page, '/api/reviews', 'POST', { slug: 'inception', rating: 5 })).status,
      ).toBe(200);
      expect((await call(page, '/api/reviews', 'POST', { slug: 'heat', rating: 3 })).status).toBe(
        200,
      );
    }
    await call(a, '/api/favorites', 'POST', { slug: 'inception', saved: true });

    await b.goto(`${fixture.base}/top`);
    const ranks = b.getByRole('listitem').filter({ hasText: 'үнэлгээ' });
    await expect(ranks.first()).toContainText('Inception');
    await expect(ranks.first()).toContainText('5/5');

    const profile = await call(a, '/api/profile');
    expect(profile.body.stats).toMatchObject({ saved: 1, reviews: 2 });
    await a.goto(`${fixture.base}/profile`);
    await expect(a.getByRole('region', { name: 'Миний идэвх' })).toContainText('Жагсаалтад');

    const db = createClient({ url: `file:${path.join(fixture.directory, 'data/db/app.db')}` });
    try {
      await db.execute({
        sql: "UPDATE users SET role_id=(SELECT id FROM roles WHERE code='ADMIN') WHERE id=?",
        args: [adminId],
      });
    } finally {
      db.close();
    }
    await a.goto(`${fixture.base}/admin`);
    await expect(a.getByRole('heading', { level: 1, name: 'Удирдлагын самбар' })).toBeVisible();
    await expect(a.getByRole('navigation', { name: 'Админы хэсгүүд' })).toContainText(
      'Төлбөр батлах',
    );
    await expect(a.getByText('Шинэ хэрэглэгч · 14 хоног')).toBeVisible();
    await expect(a.getByText('Сүүлийн сэтгэгдлүүд')).toBeVisible();
    await a.screenshot({ path: test.info().outputPath('admin.png'), fullPage: true });
    const reviews = await call(a, '/api/admin/subtitle-reviews');
    expect(reviews.status).toBe(200);
    expect(reviews.body.items[0]).toHaveProperty('viewers');
  } finally {
    await first.close();
    await second.close();
  }
});
