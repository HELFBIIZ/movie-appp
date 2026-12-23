import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { openLocal } from './learning-fixtures';

// UI contract fixtures. All account/payment writes are intercepted, never charged.
const me = {
  id: 'ui-fixture',
  email: 'learner@example.test',
  username: 'learner',
  roleCode: 'USER',
  xp: 120,
  level: 2,
  gamification: { xp: 120, level: 2 },
  subscription: null,
  profile: { displayName: 'Learner', bio: 'Learning with films', avatarUrl: null },
};
const plans = [
  {
    id: 'pl_monthly',
    code: 'MONTHLY',
    name: 'Monthly Unlimited',
    priceMnt: 5900,
    durationDays: 30,
  },
];
const blankArt =
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><rect width="800" height="1200" fill="#334155"/></svg>';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem('vxnta.scenechain.placement.dismissed.v1', '1'),
  );
  await page.clock.install({ time: new Date('2026-11-21T03:00:00Z') });
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED' } } }),
  );
  await page.route('**/api/notifications', (route) =>
    route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED' } } }),
  );
  await page.route('**/api/plans', (route) => route.fulfill({ json: { plans } }));
  await page.route('**/api/rewards', (route) =>
    route.fulfill({ json: { rewards: [], myRewards: [] } }),
  );
  await page.route('**/api/watch/**', (route) =>
    route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED' } } }),
  );
  await page.route('**/api/subtitles?**', (route) => route.fulfill({ json: { results: [] } }));
  await page.route('**/api/reviews/**', (route) =>
    route.fulfill({ json: { reviews: [], average: 0 } }),
  );
  await page.route('**/api/favorites**', (route) =>
    route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED' } } }),
  );
  // Deterministic artwork prevents external image/CDN changes from hiding a UI regression.
  await page.route('**/*', async (route) => {
    const request = route.request();
    if (request.resourceType() === 'image') {
      await route.fulfill({ contentType: 'image/svg+xml', body: blankArt });
    } else if (
      new URL(request.url()).origin !==
      new URL(test.info().project.use.baseURL || 'http://127.0.0.1:3100').origin
    ) {
      await route.abort();
    } else {
      await route.fallback();
    }
  });
});

async function ready(page: Page) {
  await expect(page.locator('main')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (new URL(page.url()).pathname === '/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // The header's authentication effect has settled when Sign In is visible.
  await expect(
    page.locator('header').getByRole('link', { name: 'Нэвтрэх', exact: true }),
  ).toBeVisible();
}

const frozenPages = new WeakSet<Page>();
async function appearance(page: Page, name: string) {
  // Hydrate lazy client components before freezing their idle/timer callbacks.
  if (!frozenPages.has(page)) {
    await page.clock.pauseAt(new Date('2026-11-21T04:00:00Z'));
    // Finish a pending carousel transition before choosing its initial slide.
    await page.clock.runFor(1000);
    frozenPages.add(page);
  }
  const hero = page.getByRole('region', { name: /^Онцлох кино:/ });
  if (await hero.count())
    await hero
      .getByRole('button', { name: / руу шилжих$/ })
      .first()
      .click();
  // Focus/scroll anchoring can move the viewport during carousel selection.
  // Compare the same viewport position after interactions in both builds.
  await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  // Keep the lesson dialog visible even when it overlays the video rectangle.
  const mask = (await page.locator('dialog[open]').count()) ? [] : [page.locator('video, iframe')];
  const homepageVisualChange =
    process.env.VXNTA_ALLOW_HOMEPAGE_VISUAL_CHANGE === '1' &&
    /^(home-|mobile-navigation)/.test(name);
  if (!homepageVisualChange) await expect(page).toHaveScreenshot(name, { mask });
  if (process.env.VXNTA_AFTER_DIR) {
    fs.mkdirSync(process.env.VXNTA_AFTER_DIR, { recursive: true });
    await page.screenshot({
      path: path.join(process.env.VXNTA_AFTER_DIR, name),
      mask,
      animations: 'allow',
      style: fs.readFileSync('tests/fixtures/visual.css', 'utf8'),
    });
  }
}

test('word lesson and quick meaning check desktop and mobile appearance', async ({ page }) => {
  await openLocal(page);
  await page.getByRole('button', { name: 'last — утгыг харах', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Үгийн тайлбар' })).toContainText('сүүлчийн');
  await appearance(page, 'word-lesson-desktop.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await appearance(page, 'word-lesson-mobile.png');
  await page.getByRole('button', { name: 'Энэ үгийг суръя', exact: true }).click();
  await appearance(page, 'word-check-mobile.png');
  await page.setViewportSize({ width: 1280, height: 900 });
  await appearance(page, 'word-check-desktop.png');
});

for (const [name, route] of [
  ['home', '/'],
  ['catalog', '/movies'],
  ['movie', '/movie/spider-man-brand-new-day'],
  ['watch', '/watch/spider-man-brand-new-day'],
  ['login', '/login'],
  ['pricing', '/pricing'],
  ['learning', '/watch/inception?learn=1'],
  ['dashboard', '/learning'],
]) {
  test(`current ${name} desktop and mobile appearance`, async ({ page }) => {
    await page.goto(route);
    await ready(page);
    if (name === 'watch')
      await expect(page.getByRole('heading', { level: 2 })).toContainText('нэвтэрнэ');
    if (name === 'pricing')
      await expect(page.getByText('Сарын эрх', { exact: true }).first()).toBeVisible();
    if (name === 'dashboard')
      await expect(page.getByText('Хадгалсан үг', { exact: true })).toBeVisible();
    if (name === 'learning')
      await expect(page.getByRole('region', { name: 'SceneChain Learning Dock' })).toBeVisible();
    await appearance(page, `${name}-desktop.png`);
    await page.setViewportSize({ width: 390, height: 844 });
    await appearance(page, `${name}-mobile.png`);
  });
}

test('search and mobile navigation preserve their existing results and URLs', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Кино хайх', { exact: true }).fill('Inception');
  const result = page.locator('a[href="/movie/inception"]').last();
  await result.scrollIntoViewIfNeeded();
  await expect(result).toBeVisible();
  await expect(result).toContainText('Inception');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Цэс нээх', exact: true }).click();
  await appearance(page, 'mobile-navigation.png');
  await page
    .getByRole('navigation', { name: 'Утасны цэс' })
    .getByRole('link', { name: 'Кино', exact: true })
    .click();
  await expect(page).toHaveURL(/\/movies$/);
});

test('homepage sections stay ordered and usable at desktop and mobile widths', async ({ page }) => {
  test.skip(
    process.env.VXNTA_VISUAL_BASELINE === '1',
    'The visual baseline predates the homepage section contract.',
  );
  await page.goto('/');
  await ready(page);

  const headings = (await page.locator('main h1, main h2').allTextContents()).map((text) =>
    text.trim(),
  );
  const sectionOrder = [
    'Эрэлттэй кинонууд',
    'Шинээр гарсан',
    'Алдартай цувралууд',
    'Шинэ цувралууд',
    'Солонгос драм',
    'Барууны цувралууд',
    'Өндөр үнэлгээтэй кинонууд',
    'Дуртай кинонуудаараа англи хэл сур.',
    'Хадгалсан кинонууд тань бэлэн',
    'SceneChain ахицаа үргэлжлүүлээрэй',
  ];
  const positions = sectionOrder.map((heading) => headings.indexOf(heading));
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));

  const firstTrendingCard = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Эрэлттэй кинонууд', exact: true }) })
    .locator('a[href^="/movie/"]')
    .first();
  await expect(firstTrendingCard).toBeVisible();
  expect(
    await firstTrendingCard.evaluate((anchor) => {
      const card = anchor.firstElementChild;
      return card instanceof HTMLElement ? getComputedStyle(card).backgroundColor : '';
    }),
  ).toBe('rgb(20, 26, 35)');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: / — дараах$/ }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('profile editing uses the same payload without writing a real user', async ({ page }) => {
  let submitted: unknown;
  await page.route('**/api/profile', async (route) => {
    if (route.request().method() === 'PATCH') {
      submitted = route.request().postDataJSON();
      await route.fulfill({ json: { ok: true, profile: me.profile } });
    } else await route.fulfill({ json: { me } });
  });
  await page.goto('/profile');
  await ready(page);
  await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
  await appearance(page, 'profile-desktop.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await appearance(page, 'profile-mobile.png');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByPlaceholder('How others see you').fill('New learner');
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByText('Profile saved!', { exact: true })).toBeVisible();
  expect(submitted).toEqual({ displayName: 'New learner', bio: me.profile.bio, avatarUrl: '' });
});

test('password login handles failure and success with mocked sessions', async ({ page }) => {
  let succeed = false;
  await page.route('**/api/auth/login', async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      identifier: 'learner@example.test',
      password: 'fixture-only-password',
    });
    await route.fulfill(
      succeed
        ? { json: { ok: true } }
        : { status: 401, json: { error: { code: 'INVALID_CREDENTIALS' } } },
    );
  });
  await page.goto('/login');
  await page.getByLabel('Имэйл эсвэл хэрэглэгчийн нэр').fill('learner@example.test');
  await page.getByLabel('Нууц үг', { exact: true }).fill('fixture-only-password');
  await page.locator('form').getByRole('button', { name: 'Нэвтрэх', exact: true }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('нууц үг буруу');
  succeed = true;
  await page.locator('form').getByRole('button', { name: 'Нэвтрэх', exact: true }).click();
  await expect(page).toHaveURL('/');
});

test('theme colors and mobile menu remain the same in dark mode', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.getByRole('button', { name: 'Өнгөний горим солих', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await appearance(page, 'home-dark-desktop.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await appearance(page, 'home-dark-mobile.png');
  await page.getByRole('button', { name: 'Цэс нээх', exact: true }).click();
  await appearance(page, 'mobile-navigation-dark.png');
});

test('admin navigation and logout use mocked identity without changing server roles', async ({
  page,
}) => {
  let loggedIn = true;
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: { me: loggedIn ? { ...me, roleCode: 'ADMIN' } : null } }),
  );
  await page.route('**/api/auth/logout', async (route) => {
    expect(route.request().method()).toBe('POST');
    loggedIn = false;
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/');
  await expect(
    page.locator('header').getByRole('link', { name: 'Удирдлага', exact: true }),
  ).toHaveCount(0);
  await page
    .locator('header button')
    .filter({ has: page.locator('svg.lucide-user') })
    .click();
  await expect(page.getByRole('menuitem').filter({ hasText: 'Удирдлага' })).toBeVisible();
  await page.getByRole('menuitem').filter({ hasText: 'Гарах' }).click();
  await expect(
    page.locator('header').getByRole('link', { name: 'Нэвтрэх', exact: true }),
  ).toBeVisible();
  expect(loggedIn).toBe(false);
});

test('all six player URLs remain selectable without loading third-party film', async ({ page }) => {
  await page.route('**/api/watch/spider-man-brand-new-day', (route) =>
    route.fulfill({ json: { allowed: true } }),
  );
  await page.goto('/watch/spider-man-brand-new-day');
  const select = page.getByRole('combobox', { name: 'Тоглуулагч', exact: true });
  await expect(select.getByRole('option')).toHaveCount(6);
  for (const [source, origin] of [
    ['vidsrc', 'bingeapi.st'],
    ['cine', 'cinesrc.st'],
    ['superembed', 'multiembed.mov'],
    ['embedmaster', 'embedmaster.link'],
    ['embedapi', 'watch.embed-api.stream'],
  ]) {
    await select.selectOption(source);
    await expect(page.getByTitle('Spider-Man: Brand New Day player')).toHaveAttribute(
      'src',
      new RegExp(origin.replaceAll('.', '\\.')),
    );
  }
});

test('checkout sends server-priced plan and safe return route without creating a payment', async ({
  page,
}) => {
  const submitted: unknown[] = [];
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { me } }));
  await page.route('**/api/learning/state', (route) =>
    route.fulfill({
      json: {
        revision: 0,
        snapshot: {
          progress: { items: [], contextCorrect: 0, contextIncorrect: 0 },
          assessments: [],
          activity: [],
        },
      },
    }),
  );
  await page.route('**/api/payment-options', (route) =>
    route.fulfill({ json: { bank: true, wire: true, qpay: true, demo: false } }),
  );
  await page.route('**/api/checkout', async (route) => {
    submitted.push(route.request().postDataJSON());
    await route.fulfill({ status: 503, json: { error: { code: 'FIXTURE_PROVIDER_UNAVAILABLE' } } });
  });
  await page.goto('/pricing');
  await expect(page.getByRole('button', { name: 'Buy with card (demo)', exact: true })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: /Онлайнаар төлөх/ }).click();
  await page.getByRole('button', { name: /QPay-ээр төлөх/ }).click();
  expect(submitted).toEqual(
    ['wire', 'qpay'].map((provider) => ({ planCode: 'MONTHLY', provider, returnTo: '/learning' })),
  );
});

test('real guest API contracts keep account, VIP, admin and payment gates', async ({ request }) => {
  for (const route of ['/api/auth/me', '/api/profile', '/api/admin/overview']) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(401);
    expect((await response.json()).error.code).toBe('UNAUTHENTICATED');
  }
  for (const route of ['/api/checkout', '/api/watch/spider-man-brand-new-day']) {
    const response = await request.post(route, { data: {} });
    expect(response.status(), route).toBe(401);
  }
  expect((await request.get('/api/checkout')).status()).toBe(405);
  const favorites = await request.get('/api/favorites');
  expect(favorites.status()).toBe(200);
  expect(await favorites.json()).toEqual({ favorites: [] });
  const options = await request.get('/api/payment-options');
  expect(await options.json()).toEqual({ bank: true, qpay: false, demo: false, wire: false });
  const catalog = await request.get('/api/plans');
  expect(catalog.status()).toBe(200);
  expect((await catalog.json()).plans.length).toBeGreaterThan(0);
});
