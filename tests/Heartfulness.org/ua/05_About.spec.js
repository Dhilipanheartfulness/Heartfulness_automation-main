// HFN ua | Про Нас > Heartfulness В Світі (About Heartfulness), the four guide pages (Lalaji, Babuji, Chariji, Daaji) and their
// НАЗАД / ПОПЕРЕДНЯ / НАСТУПНА (BACK / PREVIOUS / NEXT) links. Built from the in-en About suite (HFN-ABT-xxx -> HFN-UA-ABT-xxx);
// ua texts verified on the live page 01-Dec-2026.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ua/05_About.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 05 About - About Heartfulness and the four guides');

const GUIDES = [
    { slug: 'lalaji', name: 'Лаладжі Махарадж', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'Бабуджі Махарадж', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'Чаріджі Махарадж', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'Камлеш Д. Патель', prev: 'chariji', next: 'lalaji' },
];
/** A guide-page navigation link by its Ukrainian text (НАЗАД = back, ПОПЕРЕДНЯ = previous, НАСТУПНА = next). */
const nav = (page, label) => page.locator('main a').filter({ hasText: new RegExp(`^\\s*${label}\\s*$`, 'iu') }).first();

test.describe('About - Heartfulness В Світі (About Heartfulness)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-UA-ABT-001 | About shows Що таке Heartfulness? (What is Heartfulness?), Витоки (Origins) and Чотири керівника (Four guides)', async ({ page }) => {
        for (const h of ['Що таке Heartfulness?', 'Витоки', 'Чотири керівника']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), h).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-UA-ABT-002 | Four guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}`, exact: true }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-UA-ABT-00${3 + i} | "Детальніше" (Read More) for ${g.name} opens /ua/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/ua/${g.slug}"], a[href$="/ua/${g.slug}/"]`).first();
            await expect(link).toContainText(/детальніше/i);
            await H.scrollTo(link);
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/ua/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });

    test('HFN-UA-ABT-014 | "Нам довіряють понад 10 мільйонів людей." (trusted by 10 million) app link opens the Heartfulness app page', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: /10 мільйонів/ }))).toBeAttached();
        const badges = page.locator('main a[href*="heartfulness.app.link"]');
        expect(await badges.count(), 'app link').toBeGreaterThanOrEqual(1);
        const href = await badges.first().getAttribute('href');
        expect(await H.loadStatus(page.request, href), 'app link page should load').toBeLessThan(400);
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-UA-ABT-010 | ${g.name}: page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-UA-ABT-011 | ${g.name}: НАЗАД / ПОПЕРЕДНЯ / НАСТУПНА (BACK / PREVIOUS / NEXT) stay on ua`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            await expect(nav(page, 'Назад')).toHaveAttribute('href', /\/ua\/about-heartfulness\/?$/);
            await expect(nav(page, 'Попередня')).toHaveAttribute('href', new RegExp(`/ua/${g.prev}/?$`));
            await expect(nav(page, 'Наступна')).toHaveAttribute('href', new RegExp(`/ua/${g.next}/?$`));
        });

        test(`HFN-UA-ABT-012 | ${g.name}: НАСТУПНА (NEXT) navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = nav(page, 'Наступна');
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/ua/${g.next}/?$`));
        });
    }

    test('HFN-UA-ABT-016 | Lalaji page: ПОПЕРЕДНЯ (PREVIOUS) returns to About (first guide - same target as НАЗАД)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        expect(await nav(page, 'Попередня').getAttribute('href')).toBe(await nav(page, 'Назад').getAttribute('href'));
        await H.scrollTo(nav(page, 'Попередня'));
        await nav(page, 'Попередня').click({ force: true });
        await expect(page).toHaveURL(/\/ua\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: 'Що таке Heartfulness?' }))).toBeVisible();
    });

    test('HFN-UA-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });

    test('HFN-UA-ABT-017 | Daaji page has a real browser title (not its URL slug) [DEF-UA-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-ABT-1', 'The Daaji guide page /ua/kamlesh-d-patel/ has the browser title "камлеш-д-патель | Heartfulness" - a Russian slug in lower case with hyphens - instead of "Камлеш Д. Патель"');
        await H.openPage(page, 'kamlesh-d-patel/');
        await expect(page).not.toHaveTitle(/^камлеш-д-патель/i);
    });

    test('HFN-UA-ABT-018 | Babuji page browser title starts with a capital letter like the other guides [DEF-UA-ABT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-ABT-2', 'The Babuji guide page /ua/babuji/ has the browser title "бабуджі | Heartfulness" in lower case, while Lalaji / Chariji are "Лаладжі" / "Чаріджі"');
        await H.openPage(page, 'babuji/');
        await expect(page).toHaveTitle(/^Бабуджі/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
