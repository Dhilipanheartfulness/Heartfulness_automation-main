// HFN ua | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// Mirrors tests/Heartfulness.org/in-en/15_SiteHealth_Links.spec.js (HFN-SMK/BRK-xxx -> HFN-UA-SMK/BRK-xxx).
// The page list is the crawl of https://heartfulness.org/ua/ (01-Dec-2026: 27 pages) plus one-beautiful-thought-archive/,
// which exists on ua but is not linked from any ua page. ua has its own masterclass page masterclasses_ua/ (masterclass/ is 404).
// Not mirrored: masterclass/, celebrations/, retreat/, refund-policy/, donations/ (404 on ua and not linked).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 15 Site health & broken links');

// Every ua page discovered by crawling https://heartfulness.org/ua/ (crawl of 01-Dec-2026) + the unlinked thought archive.
const PAGES = [
    '', 'about-heartfulness/', 'about-heartfulness-in-Ukraine/', 'heartspots/', 'connect-with-us/', 'masterclasses_ua/',
    'heartfulness-practices/', 'universal-prayer/', 'meditate-online/', 'heartfulness-blogs/', 'faq/', 'heartfulness-initiatives/',
    'events/', 'becoming-whole/', 'heartful-suggestions/', 'the-art-of-right-understanding/', 'kaushalam/', 'volunteer/',
    'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/', 'youth-are-future/',
    'getting-better-sleep/', 'wellness-retreats/', 'one-beautiful-thought-archive/',
];

// Pages with a logged defect on this check (add [defectId, text] entries here when one appears).
const PAGE_DEFECTS = {
    'heartfulness-practices/': ['DEF-UA-SMK-3', '/ua/heartfulness-practices/ throws a JavaScript error on load: "Minified React error #418" (hydration mismatch - the server HTML differs from what the browser renders)'],
};

test.describe('Page health', () => {
    for (const path of PAGES) {
        const defect = PAGE_DEFECTS[path];
        test(`HFN-UA-SMK-001 | /ua/${path} returns 200 with title, heading, header and footer${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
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

    test('HFN-UA-SMK-002 | Unknown ua URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-UA-SMK-003 | 404 "Go Home" returns to ua home [DEF-UA-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-SMK-1', '404 page under /ua/ "Go Home" links to /en/ instead of /ua/ (same as in-en DEF-014)');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/ua\/?$/);
    });

    test('HFN-UA-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/ua/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\/heartfulness\.org\/ua\/?$/);
        expect(r.status()).toBe(200);
    });

    test('HFN-UA-SMK-005 | Home page meta: description, Open Graph tags and canonical present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/ua\/?$/);
    });

    test('HFN-UA-SMK-006 | Ukrainian pages declare the Ukrainian language (<html lang="uk">) [DEF-UA-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-SMK-2', 'Every /ua/ page declares <html lang="en"> although the content is Ukrainian (wrong language for search engines and screen readers, which read Ukrainian with an English voice)');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^uk/i);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclasses_ua/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/',
        'youth-are-future/', 'kamlesh-d-patel/', 'kaushalam/', 'wellness-retreats/'];
    for (const path of AUDIT) {
        test(`HFN-UA-BRK-001 | No broken links on /ua/${path}`, async ({ page, request }) => {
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
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /ua/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
