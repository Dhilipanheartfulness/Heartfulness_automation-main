// HFN lv | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 15 Site health & broken links');

// Every lv page found by crawling https://heartfulness.org/lv/ (data/Heartfulness.org/lv/crawl.json, 24-Nov-2026).
// /lv/volunteer/ and /lv/privacy-policy/ are 404 (DEF-LV-HOME-2 / DEF-LV-FTR-1) - checked in their own scenarios.
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-center/', 'heartfulness-practices/', 'meditate-online/',
    'heartspots/', 'heartfulness-joga/', 'heartfulness-initiatives/', 'events/', 'ziedojumi/', 'one-beautiful-thought-archive/',
    'terms/', 'universal-prayer/',
];
// Pages that render without any h1/h2 heading (DEF-LV-SMK-1) - their heading is checked in HFN-LV-SMK-006.
const NO_HEADING = ['heartfulness-center/', 'meditate-online/', 'heartfulness-joga/'];

test.describe('Page health', () => {
    for (const path of PAGES) {
        test(`HFN-LV-SMK-001 | /lv/${path} returns 200 with title, heading, header and footer`, async ({ page }) => {
            const errors = H.trackPageErrors(page);
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page).toHaveTitle(/\S/);
            if (!NO_HEADING.includes(path)) await expect(page.locator('h1, h2').first(), 'page heading (rendered client-side)').toBeAttached({ timeout: 30000 });
            else await expect(page.locator('main').first(), 'page content').not.toBeEmpty({ timeout: 30000 });
            await expect(page.locator('header').first()).toBeAttached();
            await expect(page.locator('footer').first()).toBeAttached();
            expect.soft(errors, 'JS page errors / 5xx responses').toEqual([]);
        });
    }

    test('HFN-LV-SMK-002 | Unknown lv URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-LV-SMK-003 | 404 "Go Home" returns to lv home [DEF-LV-SMK-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-SMK-3', 'lv 404 page "Go Home" links to /en/ instead of /lv/ (same as in-en DEF-014); the 404 page is also English ("Page Not Found", "Oops! That page can’t be found.")');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/lv\/?$/);
    });

    test('HFN-LV-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/lv/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\//);
        expect(r.status()).toBe(200);
    });

    test('HFN-LV-SMK-005 | Home page meta: description and Open Graph tags present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    });

    test('HFN-LV-SMK-006 | Every lv page has a page heading (h1/h2) [DEF-LV-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-SMK-1', 'Pages without any h1/h2 heading: /lv/heartfulness-center/, /lv/meditate-online/, /lv/heartfulness-joga/ (screen readers / search engines see no page title)');
        const missing = [];
        for (const path of NO_HEADING) {
            await H.openPage(page, path);
            await page.waitForTimeout(1500);
            if (!(await page.locator('main h1, main h2').count())) missing.push('/lv/' + path);
        }
        expect(missing, 'lv pages without a heading').toEqual([]);
    });

    test('HFN-LV-SMK-007 | Pages declare the Latvian language (html lang="lv") [DEF-LV-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-SMK-2', 'lv pages declare <html lang="en"> although the content is Latvian (hreflang lists lv-LV) - screen readers read Latvian with an English voice');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^lv/);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'about-heartfulness/', 'heartfulness-initiatives/', 'heartfulness-practices/', 'connect-with-us/', 'universal-prayer/', 'events/', 'heartfulness-center/'];
    for (const path of AUDIT) {
        test(`HFN-LV-BRK-001 | No broken links on /lv/${path}`, async ({ page, request }) => {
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
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /lv/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
