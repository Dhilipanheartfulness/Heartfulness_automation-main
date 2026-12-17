// HFN hr | About > Who We Are, The Four Guides pages (Lalaji, Babuji, Chariji, Daaji) and their BACK / PREVIOUS / NEXT buttons
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 05 About - Who We Are and the four guides');

const GUIDES = [
    { slug: 'lalaji', name: 'Lalaji Maharaj', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'Babuji Maharaj', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'Chariji Maharaj', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'Kamlesh D Patel', prev: 'chariji', next: 'lalaji' },
];

test.describe('About - Who We Are', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    // hr Who We Are has no "Origins" section (verified 02-Dec-2026)
    test('HFN-HR-ABT-001 | Who We Are shows What is Heartfulness and The Four Guides', async ({ page }) => {
        for (const h of ['Što je Heartfulness?', 'Četiri vodiča']) {
            await expect(H.visible(page.getByRole('heading', { name: h }))).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-HR-ABT-002 | Four Guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    // "Over 10 million people trust us" section: Play Store + App Store badges (open in the SAME tab).
    const APP_STORES = {
        play: 'play.google.com/store/apps/details?id=org.heartfulness.heartintune.prod',
        apple: 'apps.apple.com/app/id1576857513',
    };
    [['HFN-HR-ABT-014', 'Play Store', 'playstore-wrapper'], ['HFN-HR-ABT-015', 'App Store', 'appstore-wrapper']].forEach(([id, store, cls]) => {
        test(`${id} | "Over 10 million people trust us" ${store} badge opens the Heartfulness app link (same tab)`, async ({ page }) => {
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
            await expect(page).toHaveURL(/\/hr\/about-heartfulness\/?$/);
        });
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-HR-ABT-00${3 + i} | "Read More" for ${g.name} opens /hr/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/hr/${g.slug}"], a[href$="/hr/${g.slug}/"]`).first();
            await H.scrollTo(link);
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/hr/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-HR-ABT-010 | ${g.name}: page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-HR-ABT-011 | ${g.name}: BACK / PREVIOUS / NEXT stay on hr`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            for (const label of ['NAZAD|BACK', 'PRETHODNA|PREVIOUS', 'SLJEDEĆA|NEXT']) {
                const a = page.locator('a').filter({ has: page.getByText(new RegExp(`^\\s*(${label})\\s*$`, 'i')) }).first();
                await expect(a, `${label} link`).toHaveAttribute('href', /^(https:\/\/heartfulness\.org)?\/hr\//);
            }
        });

        test(`HFN-HR-ABT-012 | ${g.name}: NEXT navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = page.locator('a').filter({ has: page.getByText(/^\s*(SLJEDEĆA|NEXT)\s*$/i) }).first();
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/${g.next}/?$`));
        });
    }

    test('HFN-HR-ABT-017 | Every guide page labels BACK / PREVIOUS / NEXT in Croatian (NAZAD / PRETHODNA / SLJEDEĆA) [DEF-HR-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-ABT-1', 'All four guide pages (Lalaji, Babuji, Chariji, Kamlesh D Patel) show the English BACK / PREVIOUS / NEXT links instead of Croatian labels (e.g. NAZAD / PRETHODNA / SLJEDEĆA)');
        const english = [];
        for (const g of GUIDES) {
            await H.openPage(page, `${g.slug}/`);
            const labels = await page.locator('main a').evaluateAll((as) => as.map((a) => a.innerText.trim()).filter((t) => /^(BACK|PREVIOUS|NEXT)$/i.test(t)));
            if (labels.length) english.push(`${g.slug}: ${labels.join(' / ')}`);
        }
        expect(english, 'guide pages with English navigation labels').toEqual([]);
    });

    test('HFN-HR-ABT-016 | Lalaji page: PREVIOUS returns to Who We Are (first guide - same target as BACK)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        const prev = page.locator('a').filter({ has: page.getByText(/^\s*(PRETHODNA|PREVIOUS)\s*$/i) }).first();
        const back = page.locator('a').filter({ has: page.getByText(/^\s*(NAZAD|BACK)\s*$/i) }).first();
        // Lalaji is the first guide, so PREVIOUS and BACK both lead to the Who We Are page.
        expect(await prev.getAttribute('href')).toBe(await back.getAttribute('href'));
        await H.scrollTo(prev);
        await prev.click({ force: true });
        await expect(page).toHaveURL(/\/hr\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: 'Što je Heartfulness?' }))).toBeVisible();
    });

    test('HFN-HR-ABT-018 | Every guide page has the guide\'s name as browser title [DEF-HR-ABT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-ABT-2', 'The browser tab title of the Lalaji and Daaji pages is the raw URL slug - "lalaji | Heartfulness" and "kamlesh-d-patel | Heartfulness" - instead of the guide\'s name (the Babuji / Chariji pages show "Babuji" / "Chariji")');
        const wrong = [];
        for (const g of GUIDES) {
            await H.openPage(page, `${g.slug}/`);
            const title = await page.title();
            if (!title.startsWith(g.name.split(' ')[0])) wrong.push(`${g.slug}: "${title}"`);
        }
        expect(wrong, 'guide pages whose browser title is not the guide name').toEqual([]);
    });

    test('HFN-HR-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"], article a[href*="daaji.org"], a[href="http://www.daaji.org/"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
