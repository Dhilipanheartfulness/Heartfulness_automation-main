// HFN si | O Nas > Kdo Smo (Who We Are), the four guide pages (Lalaji, Babuji, Chariji, Daaji) and their Nazaj / Prejšnja / Naprej
// (BACK / PREVIOUS / NEXT) links. Built from the in-en About suite (HFN-ABT-xxx -> HFN-SI-ABT-xxx); si texts verified 24-Nov-2026.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/si/05_About.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 05 About - Who We Are and the four guides');

const GUIDES = [
    { slug: 'lalaji', name: 'LalaJi Maharaj', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'Babuji Maharaj', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'Chariji Maharaj', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'Kamlesh D Patel', prev: 'chariji', next: 'lalaji' },
];
/** A guide-page navigation link by its Slovenian text (Nazaj = back, Prejšnja = previous, Naprej = next). */
const nav = (page, label) => page.locator('main a').filter({ hasText: new RegExp(`^\\s*${label}\\s*$`, 'i') }).first();

test.describe('About - Kdo Smo (Who We Are)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-SI-ABT-001 | Kdo Smo shows Kaj je Heartfulness?, Poslanstvo, Izvor Heartfulnessa and Štiri vodje Heartfulnessa', async ({ page }) => {
        for (const h of ['Kaj je Heartfulness?', 'Poslanstvo Heartfulnessa', 'Izvor Heartfulnessa', 'Štiri vodje Heartfulnessa']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), h).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-SI-ABT-002 | Four guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-SI-ABT-00${3 + i} | "Preberi več" (Read More) for ${g.name} opens /si/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/si/${g.slug}"], a[href$="/si/${g.slug}/"]`).first();
            await expect(link).toContainText(/preberi več/i);
            await H.scrollTo(link);
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/si/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });

    test('HFN-SI-ABT-014 | "Zaupa nam več kot 10 milijonov ljudi" app badges link to the Heartfulness app', async ({ page }) => {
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
        test(`HFN-SI-ABT-010 | ${g.name}: page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-SI-ABT-011 | ${g.name}: Nazaj / Prejšnja / Naprej (BACK / PREVIOUS / NEXT) stay on si`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            await expect(nav(page, 'Nazaj')).toHaveAttribute('href', /\/si\/about-heartfulness\/?$/);
            await expect(nav(page, 'Prejšnja')).toHaveAttribute('href', new RegExp(`/si/${g.prev}/?$`));
            await expect(nav(page, 'Naprej')).toHaveAttribute('href', new RegExp(`/si/${g.next}/?$`));
        });

        test(`HFN-SI-ABT-012 | ${g.name}: Naprej (NEXT) navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = nav(page, 'Naprej');
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/si/${g.next}/?$`));
        });
    }

    test('HFN-SI-ABT-016 | Lalaji page: Prejšnja (PREVIOUS) returns to Kdo Smo (first guide - same target as Nazaj)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        expect(await nav(page, 'Prejšnja').getAttribute('href')).toBe(await nav(page, 'Nazaj').getAttribute('href'));
        await H.scrollTo(nav(page, 'Prejšnja'));
        await nav(page, 'Prejšnja').click({ force: true });
        await expect(page).toHaveURL(/\/si\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: 'Kaj je Heartfulness?' }))).toBeVisible();
    });

    test('HFN-SI-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });

    test('HFN-SI-ABT-017 | Daaji page has a real browser title (not its URL slug) [DEF-SI-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-ABT-1', 'The Daaji guide page /si/kamlesh-d-patel/ has the browser title "kamlesh-d-patel | Heartfulness" (its URL slug) - the other guides show e.g. "Lalaji (1873 - 1931)"');
        await H.openPage(page, 'kamlesh-d-patel/');
        await expect(page).not.toHaveTitle(/^kamlesh-d-patel/i);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
