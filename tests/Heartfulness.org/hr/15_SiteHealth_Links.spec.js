// HFN hr | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 15 Site health & broken links');

// Every hr page that loads (crawl of https://heartfulness.org/hr/ on 02-Dec-2026: 25 pages) + one-beautiful-thought-archive/,
// which exists on hr (linked only via the staging host - DEF-HR-HOME-2).
// (in-en pages celebrations/, retreat/, refund-policy/, from-self-discovery-to-self-assurance/, the-importance-of-daily-meditation/
// and meditation-made-simple/ return 404 on hr and are not linked from it.)
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
    'heartfulness-initiatives/', 'bhandara-messages/', 'events/', 'youth-are-future/', 'heartful-suggestions/',
    'becoming-whole/', 'masterclass/', 'volunteer/', 'terms/', 'privacy-policy/', 'lalaji/',
    'babuji/', 'chariji/', 'kamlesh-d-patel/', 'kaushalam/', 'heartfulness-blogs/', 'getting-better-sleep/',
    'one-beautiful-thought-archive/', 'universal-prayer/', 'wellness-retreats/',
];

// Pages with a known defect in this check (verified 02-Dec-2026).
const PAGE_DEFECTS = {
    'meditate-online/': ['DEF-HR-SMK-2', 'The hr "Osobni Trener" (meditate-online) page has NO heading at all (no H1 / H2) - it shows only the button "PRIJAVITE SE NA MEDITACIJU ONLINE" and "Vratite se na početnu stranicu"; search engines and screen readers get no page title in the content (the meditate-online pages of the other locales have one)'],
};

test.describe('Page health', () => {
    for (const path of PAGES) {
        const defect = PAGE_DEFECTS[path];
        test(`HFN-HR-SMK-001 | /hr/${path} returns 200 with title, heading, header and footer${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, ...defect);
            const errors = H.trackPageErrors(page);
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page).toHaveTitle(/\S/);
            await expect(page.locator('h1, h2').first(), 'page heading (rendered client-side)').toBeAttached({ timeout: 30000 });
            await expect(page.locator('footer').first()).toBeAttached();
            expect.soft(errors, 'JS page errors / 5xx responses').toEqual([]);
        });
    }

    test('HFN-HR-SMK-002 | Unknown hr URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-HR-SMK-003 | 404 "Go Home" returns to hr home [DEF-HR-404-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-404-1', '404 page "Go Home" links to /en/ instead of the hr home /hr/');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/hr\/?$/);
    });

    test('HFN-HR-SMK-006 | Croatian pages declare the Croatian language (<html lang="hr">) [DEF-HR-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-SMK-1', 'Every /hr/ page declares <html lang="en"> although the content is Croatian (wrong language for search engines and screen readers, which read Croatian with an English voice)');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^hr/i);
    });

    test('HFN-HR-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/hr/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\//);
        expect(r.status()).toBe(200);
    });

    test('HFN-HR-SMK-005 | Home page meta: description and Open Graph tags present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclass/', 'heartfulness-practices/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/', 'kamlesh-d-patel/'];
    for (const path of AUDIT) {
        test(`HFN-HR-BRK-001 | No broken links on /hr/${path}`, async ({ page, request }) => {
            test.setTimeout(300000); // hundreds of links on some pages; slow hosts under parallel load
            await H.openPage(page, path);
            await H.loadLazyContent(page);
            const hrefs = await page.locator('a[href^="http"]').evaluateAll((as) => [...new Set(as.map((a) => a.href.split('#')[0]))]);
            const broken = [];
            const unreachable = [];
            for (let i = 0; i < hrefs.length; i += 4) { // 4 concurrent requests at a time
                await Promise.all(hrefs.slice(i, i + 4).map(async (u) => {
                    if (H.BOT_PROTECTED.test(new URL(u).hostname)) return;
                    const s = await H.linkStatus(request, u);
                    if (s === 0) unreachable.push(u); // network abort / timeout - warn only
                    else if (s >= 400 && ![403, 405, 429, 999].includes(s)) broken.push({ s, u });
                }));
            }
            test.info().annotations.push({ type: 'broken-links', description: broken.map((b) => `${b.s || 'ERR'} ${b.u}${H.KNOWN_BROKEN[b.u] ? ' (' + H.KNOWN_BROKEN[b.u] + ')' : ''}`).join(' | ') || 'none' });
            if (unreachable.length) test.info().annotations.push({ type: 'warning', description: 'Unreachable from test runner (timeout/abort): ' + unreachable.join(' | ') });
            // Known (already-logged) defects are reported in the annotation; only NEW breakages fail the test.
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /hr/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
