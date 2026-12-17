// HFN ru | О Нас > Кто Мы? (Who We Are), the four guide pages (Lalaji, Babuji, Chariji, Daaji) and their НАЗАД / ПРЕДЫДУЩИЙ /
// СЛЕДУЮЩИЙ (BACK / PREVIOUS / NEXT) links. Built from the in-en About suite (HFN-ABT-xxx -> HFN-RU-ABT-xxx); ru texts verified 25-Nov-2026.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ru/05_About.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 05 About - Who We Are and the four guides');

const GUIDES = [
    { slug: 'lalaji', name: 'Лаладжи Махарадж', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'Бабуджи Махарадж', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'Чариджи Махарадж', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'Камлеш Д. Патель', prev: 'chariji', next: 'lalaji' },
];
/** A guide-page navigation link by its Russian text (Назад = back, Предыдущий = previous, Следующий = next). */
const nav = (page, label) => page.locator('main a').filter({ hasText: new RegExp(`^\\s*${label}\\s*$`, 'iu') }).first();

test.describe('About - Кто Мы? (Who We Are)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-RU-ABT-001 | Кто Мы? shows Что такое Heartfulness?, Происхождение and Четыре гида', async ({ page }) => {
        for (const h of ['Что такое Heartfulness?', 'Происхождение', 'Четыре гида']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), h).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-RU-ABT-002 | Four guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-RU-ABT-00${3 + i} | "Читать далее" (Read More) for ${g.name} opens /ru/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/ru/${g.slug}"], a[href$="/ru/${g.slug}/"]`).first();
            await expect(link).toContainText(/читать далее/i);
            await H.scrollTo(link);
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/ru/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });

    test('HFN-RU-ABT-014 | "20 миллионов человек попробовали медитацию Heartfulness" app badges link to the Heartfulness app', async ({ page }) => {
        const badges = page.locator('main a[href*="heartfulness.app.link"]');
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            const href = await badges.nth(i).getAttribute('href');
            expect(await H.loadStatus(page.request, href), 'app link page should load').toBeLessThan(400);
        }
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-RU-ABT-010 | ${g.name}: page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-RU-ABT-011 | ${g.name}: НАЗАД / ПРЕДЫДУЩИЙ / СЛЕДУЮЩИЙ (BACK / PREVIOUS / NEXT) stay on ru`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            await expect(nav(page, 'Назад')).toHaveAttribute('href', /\/ru\/about-heartfulness\/?$/);
            await expect(nav(page, 'Предыдущий')).toHaveAttribute('href', new RegExp(`/ru/${g.prev}/?$`));
            await expect(nav(page, 'Следующий')).toHaveAttribute('href', new RegExp(`/ru/${g.next}/?$`));
        });

        test(`HFN-RU-ABT-012 | ${g.name}: СЛЕДУЮЩИЙ (NEXT) navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = nav(page, 'Следующий');
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/ru/${g.next}/?$`));
        });
    }

    test('HFN-RU-ABT-016 | Lalaji page: ПРЕДЫДУЩИЙ (PREVIOUS) returns to Кто Мы? (first guide - same target as НАЗАД)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        expect(await nav(page, 'Предыдущий').getAttribute('href')).toBe(await nav(page, 'Назад').getAttribute('href'));
        await H.scrollTo(nav(page, 'Предыдущий'));
        await nav(page, 'Предыдущий').click({ force: true });
        await expect(page).toHaveURL(/\/ru\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: 'Что такое Heartfulness?' }))).toBeVisible();
    });

    test('HFN-RU-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });

    test('HFN-RU-ABT-017 | Daaji page has a real browser title (not its URL slug) [DEF-RU-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-ABT-1', 'The Daaji guide page /ru/kamlesh-d-patel/ has the browser title "камлеш-д-патель | Heartfulness" - its URL slug transliterated letter by letter, lower case with hyphens - instead of "Камлеш Д. Патель"');
        await H.openPage(page, 'kamlesh-d-patel/');
        await expect(page).not.toHaveTitle(/^камлеш-д-патель/i);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
