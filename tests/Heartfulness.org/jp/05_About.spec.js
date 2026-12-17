// HFN jp | About > Heartfulnessとは (Who We Are), the four guide pages (Lalaji, Babuji, Chariji, Daaji) and their
// BACK / PREVIOUS / NEXT buttons (jp: only English "Previous" / "Next", no back link - DEF-JP-ABT-1).
// Mirrors tests/Heartfulness.org/in-en/05_About.spec.js (IDs: HFN-ABT-xxx -> HFN-JP-ABT-xxx).
// in-en DEF-005 (guide BACK/PREVIOUS/NEXT pointing to /in/) does NOT occur on jp: all links stay on /jp/.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN jp | 05 About - Who We Are and the four guides');

// jp guide pages show English "Previous" / "Next" and NO back link (DEF-JP-ABT-1)
const NAV = { back: '戻る', previous: 'Previous', next: 'Next' };
const WHO_WE_ARE_HEADING = 'Heartfulnessとは何？';

const GUIDES = [
    { slug: 'lalaji', name: 'ララジ', en: 'LalaJi Maharaj', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'バブジ マハラジ', en: 'Babuji Maharaj', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'チャリジ マハラジ', en: 'Chariji Maharaj', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'カムレシュ・デイ・パテル', en: 'Kamlesh D Patel', prev: 'chariji', next: 'lalaji' },
];

/** The guide-page navigation link whose text is exactly the given label. */
const navLink = (page, label) => page.locator('a').filter({ has: page.getByText(new RegExp(`^\\s*${label}\\s*$`)) }).first();

test.describe('About - Who We Are', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-JP-ABT-001 | Who We Are shows Heartfulnessとは何？, 始まり (Origins) and the four guides section', async ({ page }) => {
        for (const h of [WHO_WE_ARE_HEADING, '始まり', /ガイド$/]) {
            await expect(H.visible(page.getByRole('heading', { name: h }))).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-JP-ABT-001b | The four guides heading spells "Heartfulness" correctly [DEF-JP-ABT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-ABT-2', 'Who We Are: the four guides heading reads "Hearfulness ガイド" (missing "t") instead of "Heartfulness ガイド"');
        await expect(H.visible(page.getByRole('heading', { name: 'Heartfulness ガイド' }))).toBeVisible({ timeout: 5000 });
    });

    test('HFN-JP-ABT-002 | Four Guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    // "Millions trust us" section: Play Store + App Store badges (open in the SAME tab).
    const APP_STORES = {
        play: 'play.google.com/store/apps/details?id=org.heartfulness.heartintune.prod',
        apple: 'apps.apple.com/app/id1576857513',
    };
    [['HFN-JP-ABT-014', 'Play Store', 'playstore-wrapper'], ['HFN-JP-ABT-015', 'App Store', 'appstore-wrapper']].forEach(([id, store, cls]) => {
        test(`${id} | "Millions trust us" ${store} badge opens the Heartfulness app link (same tab)`, async ({ page }) => {
            const badge = page.locator(`main a[href*="heartfulness.app.link"]:has(.${cls}), a[href*="heartfulness.app.link"]:not(footer a):has(.${cls})`).filter({ visible: true }).first();
            await H.scrollTo(badge);
            await expect(badge).not.toHaveAttribute('target', '_blank'); // same-tab link
            const [response] = await Promise.all([
                page.waitForResponse((r) => r.url().startsWith('https://heartfulness.app.link/') && r.request().isNavigationRequest(), { timeout: 30000 }),
                badge.click(),
            ]);
            await expect(page).toHaveURL(/heartfulness\.app\.link\/appwebsite|play\.google\.com|apps\.apple\.com/, { timeout: 30000 });
            expect(response.status(), 'app link page should load').toBeLessThan(400);
            if (/heartfulness\.app\.link/.test(page.url())) {
                // Desktop: the app-link page itself - it must point to the Heartfulness app on both stores.
                const html = await page.content();
                expect(html, 'Google Play listing').toContain(APP_STORES.play);
                expect(html, 'Apple App Store listing').toContain(APP_STORES.apple);
            }
            // back to Who We Are so the flow continues
            await page.goBack({ waitUntil: 'domcontentloaded' });
            await expect(page).toHaveURL(/\/jp\/about-heartfulness\/?$/);
        });
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-JP-ABT-00${3 + i} | "Read More" for ${g.name} opens /jp/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/jp/${g.slug}"], a[href$="/jp/${g.slug}/"]`).first();
            await H.scrollTo(link);
            await expect(link).toHaveText(new RegExp(H.hiText('続きを読む').source + '|' + H.hiText('続きを読む').source));
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/jp/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-JP-ABT-010 | ${g.name} (${g.en}): page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-JP-ABT-011 | ${g.name} (${g.en}): 戻る / Previous / Next (BACK / PREVIOUS / NEXT) stay on jp [DEF-JP-ABT-1]`, async ({ page }) => {
            H.knownDefect(test, 'DEF-JP-ABT-1', 'The four guide pages (Lalaji, Babuji, Chariji, Daaji) have NO back (戻る) link to Who We Are, and their navigation reads "Previous" / "Next" in English');
            await H.openPage(page, `${g.slug}/`);
            const expected = { back: 'about-heartfulness', previous: g.prev, next: g.next };
            for (const [key, label] of Object.entries(NAV)) {
                await expect(navLink(page, label), `${label} link`).toHaveAttribute('href', new RegExp(`^(https://heartfulness\\.org)?/jp/${expected[key]}/?$`));
            }
        });

        test(`HFN-JP-ABT-012 | ${g.name} (${g.en}): Next navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = navLink(page, NAV.next);
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/jp/${g.next}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: GUIDES.find((x) => x.slug === g.next).name }))).toBeVisible();
        });
    }

    test('HFN-JP-ABT-016 | Lalaji page: Previous returns to Who We Are (first guide)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        const prev = navLink(page, NAV.previous);
        // Lalaji is the first guide, so PREVIOUS leads to the Who We Are page (jp has no BACK link: DEF-JP-ABT-1).
        await expect(prev).toHaveAttribute('href', /\/jp\/about-heartfulness\/?$/);
        await H.scrollTo(prev);
        await prev.click({ force: true });
        await expect(page).toHaveURL(/\/jp\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: WHO_WE_ARE_HEADING }))).toBeVisible();
    });

    test('HFN-JP-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"], article a[href*="daaji.org"], a[href="http://www.daaji.org/"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
