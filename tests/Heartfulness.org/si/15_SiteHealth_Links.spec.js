// HFN si | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// Mirrors tests/Heartfulness.org/in-en/15_SiteHealth_Links.spec.js (HFN-SMK/BRK-xxx -> HFN-SI-SMK/BRK-xxx).
// The page list is the crawl of https://heartfulness.org/si/ (20-Nov-2026: 26 pages that load + 2 broken relative links,
// see HFN-SI-BRK-001) plus one-beautiful-thought-archive/, which is linked from the home "Misel dneva" footer link.
// Not mirrored: celebrations/, retreat/ and refund-policy/ (404 on si and not linked from any si page; si has
// wellness-retreats/ instead, which is covered).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 15 Site health & broken links');

// Every si page discovered by crawling https://heartfulness.org/si/ (crawl of 24-Nov-2026: 26 pages that load + 5 broken
// machine-translated links - DEF-SI-BRK-1).
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
    'heartfulness-initiatives/', 'bhandara-messages/', 'events/', 'one-beautiful-thought-archive/',
    'masterclass/', 'volunteer/', 'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/',
    'kamlesh-d-patel/', 'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/',
    'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'getting-better-sleep/',
];

// Pages with a logged defect on this check (none on si today - add [defectId, text] entries here when one appears).
const PAGE_DEFECTS = {};

test.describe('Page health', () => {
    for (const path of PAGES) {
        const defect = PAGE_DEFECTS[path];
        test(`HFN-SI-SMK-001 | /si/${path} returns 200 with title, heading, header and footer${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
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

    test('HFN-SI-SMK-002 | Unknown si URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-SI-SMK-003 | 404 "Go Home" returns to si home [DEF-SI-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-SMK-1', '404 page under /si/ "Go Home" links to /en/ instead of /si/ (same as in-en DEF-014)');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/si\/?$/);
    });

    test('HFN-SI-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/si/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\/heartfulness\.org\/si\/?$/);
        expect(r.status()).toBe(200);
    });

    test('HFN-SI-SMK-005 | Home page meta: description, Open Graph tags and canonical present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/si\/?$/);
    });

    test('HFN-SI-SMK-006 | Slovenian pages declare the Slovenian language (<html lang="sl">) [DEF-SI-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-SMK-2', 'Every /si/ page declares <html lang="en"> although the content is Slovenian (wrong language for search engines and screen readers, which read Slovenian with an English voice)');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^sl/i);
    });
});

test.describe('Machine-translated links', () => {
    // Relative links whose URL was translated into Slovenian with the page text ("Links", "Image", "Images", course names).
    const TRANSLATED = [
        ['', 'Povezave'], ['', 'Podoba'], ['', 'Podobe'],
        ['masterclass/', 'Obvladati - Biti'], ['masterclass/', 'Heartfulness Way'],
    ];
    test('HFN-SI-BRK-002 | No link points to a machine-translated URL (/si/Povezave/, /si/Podoba/, ... are 404) [DEF-SI-BRK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-BRK-1', 'Links whose URL was machine-translated into Slovenian go to 404 pages: home links "Povezave", "Podoba", "Podobe" (-> /si/Povezave/, /si/Podoba/, /si/Podobe/) and masterclass links "Obvladati - Biti", "Heartfulness Way" (-> /si/masterclass/Obvladati - Biti/, /si/masterclass/Heartfulness Way/)');
        const found = [];
        for (const path of [...new Set(TRANSLATED.map(([p]) => p))]) {
            await H.openPage(page, path);
            const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
            for (const [p, h] of TRANSLATED.filter(([p2]) => p2 === path)) if (hrefs.some((x) => x && x.replace(/\/$/, '') === h)) found.push(`/si/${p} -> "${h}"`);
        }
        expect(found, 'links with a translated URL').toEqual([]);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclass/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/',
        'youth-are-future/', 'kamlesh-d-patel/', 'donations/'];
    for (const path of AUDIT) {
        test(`HFN-SI-BRK-001 | No broken links on /si/${path}`, async ({ page, request }) => {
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
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /si/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
