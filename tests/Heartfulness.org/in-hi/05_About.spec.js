// HFN in-hi | About > हम कौन हैं (Who We Are), the four guide pages (Lalaji, Babuji, Chariji, Daaji) and their
// वापस / पिछला / अगला (BACK / PREVIOUS / NEXT) buttons.
// Mirrors tests/Heartfulness.org/in-en/05_About.spec.js (IDs: HFN-ABT-xxx -> HFN-HI-ABT-xxx).
// in-en DEF-005 (guide BACK/PREVIOUS/NEXT pointing to /in/) does NOT occur on in-hi: all links stay on /in-hi/.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-hi | 05 About - Who We Are and the four guides');

const NAV = { back: 'वापस', previous: 'पिछला', next: 'अगला' };
const WHO_WE_ARE_HEADING = 'हार्टफुलनेस क्या है?';

const GUIDES = [
    { slug: 'lalaji', name: 'लालाजी महाराज', en: 'LalaJi Maharaj', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'बाबूजी महाराज', en: 'Babuji Maharaj', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'चारीजी महाराज', en: 'Chariji Maharaj', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'कमलेश डी पटेल', en: 'Kamlesh D Patel', prev: 'chariji', next: 'lalaji' },
];

/** The guide-page navigation link whose text is exactly the given label. */
const navLink = (page, label) => page.locator('a').filter({ has: page.getByText(new RegExp(`^\\s*${label}\\s*$`)) }).first();

test.describe('About - Who We Are', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-HI-ABT-001 | Who We Are shows हार्टफुलनेस क्या है?, उद्भव (Origins) and चार मार्गदर्शक (The Four Guides)', async ({ page }) => {
        for (const h of [WHO_WE_ARE_HEADING, 'उद्भव', 'चार मार्गदर्शक']) {
            await expect(H.visible(page.getByRole('heading', { name: h }))).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-HI-ABT-002 | Four Guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    // "लाखों लोग हम पर भरोसा करते हैं" (Millions trust us) section: Play Store + App Store badges (open in the SAME tab).
    const APP_STORES = {
        play: 'play.google.com/store/apps/details?id=org.heartfulness.heartintune.prod',
        apple: 'apps.apple.com/app/id1576857513',
    };
    [['HFN-HI-ABT-014', 'Play Store', 'playstore-wrapper'], ['HFN-HI-ABT-015', 'App Store', 'appstore-wrapper']].forEach(([id, store, cls]) => {
        test(`${id} | "लाखों लोग हम पर भरोसा करते हैं" ${store} badge opens the Heartfulness app link (same tab)`, async ({ page }) => {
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
            await expect(page).toHaveURL(/\/in-hi\/about-heartfulness\/?$/);
        });
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-HI-ABT-00${3 + i} | "और पढ़ें / ज़्यादा पढ़ें" (Read More) for ${g.name} opens /in-hi/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/in-hi/${g.slug}"], a[href$="/in-hi/${g.slug}/"]`).first();
            await H.scrollTo(link);
            await expect(link).toHaveText(new RegExp(H.hiText('और पढ़ें').source + '|' + H.hiText('ज़्यादा पढ़ें').source));
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/in-hi/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-HI-ABT-010 | ${g.name} (${g.en}): page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-HI-ABT-011 | ${g.name} (${g.en}): वापस / पिछला / अगला (BACK / PREVIOUS / NEXT) stay on in-hi`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const expected = { back: 'about-heartfulness', previous: g.prev, next: g.next };
            for (const [key, label] of Object.entries(NAV)) {
                await expect(navLink(page, label), `${label} link`).toHaveAttribute('href', new RegExp(`^(https://heartfulness\\.org)?/in-hi/${expected[key]}/?$`));
            }
        });

        test(`HFN-HI-ABT-012 | ${g.name} (${g.en}): अगला (NEXT) navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = navLink(page, NAV.next);
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/in-hi/${g.next}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: GUIDES.find((x) => x.slug === g.next).name }))).toBeVisible();
        });
    }

    test('HFN-HI-ABT-016 | Lalaji page: पिछला (PREVIOUS) returns to Who We Are (first guide - same target as वापस/BACK)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        const prev = navLink(page, NAV.previous);
        const back = navLink(page, NAV.back);
        // Lalaji is the first guide, so PREVIOUS and BACK both lead to the Who We Are page.
        expect(await prev.getAttribute('href')).toBe(await back.getAttribute('href'));
        await H.scrollTo(prev);
        await prev.click({ force: true });
        await expect(page).toHaveURL(/\/in-hi\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: WHO_WE_ARE_HEADING }))).toBeVisible();
    });

    test('HFN-HI-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"], article a[href*="daaji.org"], a[href="http://www.daaji.org/"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
