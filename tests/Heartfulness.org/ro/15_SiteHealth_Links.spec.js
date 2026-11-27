// HFN ro | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// Mirrors tests/Heartfulness.org/in-en/15_SiteHealth_Links.spec.js (HFN-SMK/BRK-xxx -> HFN-RO-SMK/BRK-xxx).
// The page list is the crawl of https://heartfulness.org/ro/ (27-Nov-2026: 26 linked pages that load) plus bhandara-messages/
// and refund-policy/, which exist on ro but are not linked from any ro page. The crawl also found one broken link -
// /ro/masterclass/[masterclass@heartfulness.org (DEF-RO-BRK-1, see HFN-RO-MC-046).
// Not mirrored: celebrations/, retreat/ and donations/ (404 on ro and not linked; ro has wellness-retreats/ instead).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 15 Site health & broken links');

// Every ro page discovered by crawling https://heartfulness.org/ro/ (crawl of 27-Nov-2026) + the 2 unlinked ones.
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
    'heartfulness-initiatives/', 'simple-heartfulness-practices/', 'events/', 'one-beautiful-thought-archive/',
    'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'masterclass/', 'volunteer/', 'terms/',
    'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/', 'universal-prayer/', 'kaushalam/',
    'wellness-retreats/', 'heartfulness-blogs/', 'getting-better-sleep/', 'bhandara-messages/', 'refund-policy/',
];

// Pages with a logged defect on this check (none on ro today - add [defectId, text] entries here when one appears).
const PAGE_DEFECTS = {};

test.describe('Page health', () => {
    for (const path of PAGES) {
        const defect = PAGE_DEFECTS[path];
        test(`HFN-RO-SMK-001 | /ro/${path} returns 200 with title, heading, header and footer${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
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

    test('HFN-RO-SMK-002 | Unknown ro URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-RO-SMK-003 | 404 "Go Home" returns to ro home [DEF-RO-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-SMK-1', '404 page under /ro/ "Go Home" links to /en/ instead of /ro/ (same as in-en DEF-014)');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/ro\/?$/);
    });

    test('HFN-RO-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/ro/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\/heartfulness\.org\/ro\/?$/);
        expect(r.status()).toBe(200);
    });

    test('HFN-RO-SMK-005 | Home page meta: description, Open Graph tags and canonical present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/ro\/?$/);
    });

    test('HFN-RO-SMK-006 | Romanian pages declare the Romanian language (<html lang="ro">) [DEF-RO-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-SMK-2', 'Every /ro/ page declares <html lang="en"> although the content is Romanian (wrong language for search engines and screen readers, which read Romanian with an English voice)');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^ro/i);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclass/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/',
        'youth-are-future/', 'kamlesh-d-patel/', 'kaushalam/', 'wellness-retreats/', 'simple-heartfulness-practices/'];
    for (const path of AUDIT) {
        test(`HFN-RO-BRK-001 | No broken links on /ro/${path}`, async ({ page, request }) => {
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
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /ro/${path}`).toEqual([]);
        });
    }

    test('HFN-RO-BRK-002 | Simple practices: every "Designing Destiny" (Crearea Destinului) book link opens a page [DEF-RO-BRK-2]', async ({ page, request }) => {
        H.knownDefect(test, 'DEF-RO-BRK-2', 'Set De Practici Simple (simple-heartfulness-practices/) links the "Designing Destiny" book to https://heartfulness.org/us/designing-destiny/, which is a 404 page (the daaji.org/designing-destiny link next to it is also 404 - DEF-015)');
        await H.openPage(page, 'simple-heartfulness-practices/');
        await H.loadLazyContent(page);
        const hrefs = await page.locator('a[href*="designing-destiny"]').evaluateAll((as) => [...new Set(as.map((a) => a.href.split('#')[0]))]);
        expect(hrefs.length, 'Designing Destiny links on the page').toBeGreaterThan(0);
        const bad = [];
        for (const u of hrefs.filter((h) => /heartfulness\.org/.test(h))) { const s = await H.linkStatus(request, u); if (s >= 400) bad.push(`${s} ${u}`); }
        expect(bad, 'broken Designing Destiny links on heartfulness.org').toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
