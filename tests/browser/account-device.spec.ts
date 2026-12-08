import { expect, test, type Page, type BrowserContext } from '@playwright/test';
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
async function request(page: Page, route: string, body?: Record<string, string>) {
  return page.evaluate(
    async ({ route, body }) => {
      const response = await fetch(
        route,
        body
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }
          : undefined,
      );
      return { status: response.status, body: await response.json() };
    },
    { route, body },
  );
}
async function open(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto(`${fixture.base}/login`);
  return page;
}
const password = 'local-fixture-only-password';

test('a regular account belongs to one browser across logout; another browser and a copied session alone are rejected', async ({
  browser,
}) => {
  const owner = await browser.newContext(),
    other = await browser.newContext();
  try {
    const a = await open(owner),
      b = await open(other);
    const created = await request(a, '/api/auth/register', {
      email: 'device-learner@example.test',
      username: 'device_learner',
      password,
    });
    expect(created.status).toBe(200);
    expect((await request(a, '/api/auth/me')).status).toBe(200);
    const cookies = await owner.cookies();
    expect(cookies.find((c) => c.name === 'mn_device')).toMatchObject({
      httpOnly: true,
      secure: true,
    });
    expect(
      (await request(b, '/api/auth/login', { identifier: 'device_learner', password })).body.error
        .code,
    ).toBe('DEVICE_LOCKED');
    const session = cookies.find((c) => c.name === 'mn_session');
    expect(session).toBeDefined();
    await other.addCookies([session!]);
    expect((await request(b, '/api/auth/me')).status).toBe(401);
    expect(
      (
        await request(a, '/api/admin/users', {
          userId: created.body.user.id,
          action: 'reset_device',
        })
      ).status,
    ).toBe(403);
    await request(a, '/api/auth/logout', {});
    expect((await request(a, '/api/auth/me')).status).toBe(401);
    expect(
      (await request(b, '/api/auth/login', { identifier: 'device_learner', password })).status,
    ).toBe(403);
    expect(
      (await request(a, '/api/auth/login', { identifier: 'device_learner', password })).status,
    ).toBe(200);
    expect((await request(await open(owner), '/api/auth/me')).status).toBe(200);
  } finally {
    await owner.close();
    await other.close();
  }
});

test('admins sign in from independent browsers and can revoke the learner binding for a deliberate device change', async ({
  browser,
}) => {
  const owner = await browser.newContext(),
    other = await browser.newContext();
  try {
    const a = await open(owner),
      b = await open(other);
    const created = await request(a, '/api/auth/register', {
      email: 'device-admin@example.test',
      username: 'device_admin',
      password,
    });
    expect(created.status).toBe(200);
    const db = createClient({ url: `file:${path.join(fixture.directory, 'data/db/app.db')}` });
    let learnerId = '';
    try {
      await db.execute({
        sql: "UPDATE users SET role_id=(SELECT id FROM roles WHERE code='ADMIN') WHERE id=?",
        args: [created.body.user.id],
      });
      learnerId = String(
        (await db.execute("SELECT id FROM users WHERE username='device_learner'")).rows[0].id,
      );
    } finally {
      db.close();
    }
    expect(
      (await request(b, '/api/auth/login', { identifier: 'device_admin', password })).status,
    ).toBe(200);
    expect((await request(a, '/api/auth/me')).body.me.roleCode).toBe('ADMIN');
    expect((await request(b, '/api/auth/me')).body.me.roleCode).toBe('ADMIN');
    expect(
      (await request(a, '/api/admin/users', { userId: learnerId, action: 'reset_device' })).status,
    ).toBe(200);
    expect(
      (await request(b, '/api/auth/login', { identifier: 'device_learner', password })).status,
    ).toBe(200);
  } finally {
    await owner.close();
    await other.close();
  }
});
