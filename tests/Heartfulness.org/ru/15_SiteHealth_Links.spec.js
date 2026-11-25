// HFN ru | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// Mirrors tests/Heartfulness.org/in-en/15_SiteHealth_Links.spec.js (HFN-SMK/BRK-xxx -> HFN-RU-SMK/BRK-xxx).
// The page list is the crawl of https://heartfulness.org/ru/ (25-Nov-2026: 23 linked pages) plus volunteer/,
// bhandara-messages/ and one-beautiful-thought-archive/, which exist on ru but are not linked from any ru page.
// Not mirrored: celebrations/, retreat/, refund-policy/ and donations/ (404 on ru and not linked; ru has
// wellness-retreats/ instead, which is covered).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 15 Site health & broken links');

// Every ru page discovered by crawling https://heartfulness.org/ru/ (crawl of 25-Nov-2026) + the 3 unlinked ones.
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
    'heartfulness-initiatives/', 'events/', 'becoming-whole/', 'heartful-suggestions/', 'youth-are-future/',
    'masterclass/', 'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/',
    'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/', 'getting-better-sleep/',
    'volunteer/', 'bhandara-messages/', 'one-beautiful-thought-archive/',
];

// Pages with a logged defect on this check (none on ru today - add [defectId, text] entries here when one appears).
const PAGE_DEFECTS = {};

test.describe('Page health', () => {
    for (const path of PAGES) {
        const defect = PAGE_DEFECTS[path];
        test(`HFN-RU-SMK-001 | /ru/${path} returns 200 with title, heading, header and footer${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, ...defect);
            const errors = H.trackPageErrors(page);
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page).toHaveTitle(/\S/);
            // headings of some pages (e.g. kaushalam, wellness-retreats) render client-side a few seconds after load
            await expect.poll(() => page.locator('h1, h2').count(), { timeout: 20000, message: 'H1/H2 headings' }).toBeGreaterThan(0);
            await expect(page.locator('header').first()).toBeAttached();
            await expect(page.locator('footer').first()).toBeAttached();
            expect.soft(errors, 'JS page errors / 5xx responses').toEqual([]);
        });
    }

    test('HFN-RU-SMK-002 | Unknown ru URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-RU-SMK-003 | 404 "Go Home" returns to ru home [DEF-RU-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-SMK-1', '404 page under /ru/ "Go Home" links to /en/ instead of /ru/ (same as in-en DEF-014)');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/ru\/?$/);
    });

    test('HFN-RU-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/ru/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\/heartfulness\.org\/ru\/?$/);
        expect(r.status()).toBe(200);
    });

    test('HFN-RU-SMK-005 | Home page meta: description, Open Graph tags and canonical present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/ru\/?$/);
    });

    test('HFN-RU-SMK-006 | Russian pages declare the Russian language (<html lang="ru">) [DEF-RU-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-SMK-2', 'Every /ru/ page declares <html lang="en"> although the content is Russian (wrong language for search engines and screen readers, which read Russian with an English voice)');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^ru/i);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclass/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/',
        'youth-are-future/', 'kamlesh-d-patel/', 'kaushalam/', 'wellness-retreats/'];
    for (const path of AUDIT) {
        test(`HFN-RU-BRK-001 | No broken links on /ru/${path}`, async ({ page, request }) => {
            test.setTimeout(180000);
            await H.openPage(page, path);
            await H.loadLazyContent(page);
            const hrefs = await page.locator('a[href^="http"]').evaluateAll((as) => [...new Set(as.map((a) => a.href.split('#')[0]))]);
            const broken = [];
            const unreachable = [];
            for (let i = 0; i < hrefs.length; i += 4) { // 4 concurrent requests at a time
                await Promise.all(hrefs.slice(i, i + 4).map(async (u) => {
                    if (H.BOT_PROTECTED.test(new URL(u).hostname)) return;
                    const s = await H.linkStatus(request, u);
                    if (s === 0) unreachable.push(u); // network abort / timeout (e.g. large .mp4 downloads) - warn only
                    else if (s >= 400 && ![403, 405, 429, 999].includes(s)) broken.push({ s, u });
                }));
            }
            test.info().annotations.push({ type: 'broken-links', description: broken.map((b) => `${b.s || 'ERR'} ${b.u}${H.KNOWN_BROKEN[b.u] ? ' (' + H.KNOWN_BROKEN[b.u] + ')' : ''}`).join(' | ') || 'none' });
            if (unreachable.length) test.info().annotations.push({ type: 'warning', description: 'Unreachable from test runner (timeout/abort): ' + unreachable.join(' | ') });
            // Known (already-logged) defects are reported in the annotation; only NEW breakages fail the test.
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /ru/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
