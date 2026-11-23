// HFN in-tl | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// Mirrors tests/Heartfulness.org/in-en/15_SiteHealth_Links.spec.js (HFN-SMK/BRK-xxx -> HFN-TL-SMK/BRK-xxx).
// The page list is the crawl of https://heartfulness.org/in-tl/ (all 31 crawled URLs, incl. the slash / no-slash
// variants the site links to) plus volunteer/, which exists on in-tl as on in-en.
// Not mirrored: celebrations/ and retreat/ (404 on in-tl and not linked from any in-tl page; in-tl has
// wellness-retreats/ instead, which is covered).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-tl | 15 Site health & broken links');

// Every in-tl page discovered by crawling https://heartfulness.org/in-tl/.
// (crawl of 20-Nov-2026: 41 pages, incl. the Telugu blog posts and the monthly pages jan-24 ... september-2003)
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
    'heartfulness-initiatives/', 'events/', 'one-beautiful-thought-archive/', 'masterclass/', 'volunteer/',
    'terms/', 'privacy-policy/', 'refund-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/',
    'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/',
    'jan-24/', 'february-23/', 'march-2023/', 'april-23/', 'june-23/', 'july-23/', 'august-23/', 'september-2003/',
    'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'ప్రపంచ-అతి-పెద్ద-ధ్యాన-కే/', 'ఉగాది-శుభాకాంక్షలు/',
    'జీవితంలోని-రంగులన్నింటి/', 'అందరికీ-గురు-పూర్ణిమ-శుభ/', 'ధరిత్రి-ఎప్పుడూ-ఉంది-ఉంట/', 'బుద్ధుని-వ్యవసాయం/',
    'బాబూజీ-గురించి/', 'నేను-సిద్ధంగా-ఉన్నాను/',
];

// Pages with a logged defect on this check.
const MONTHLY = ['DEF-TL-SMK-3', 'Monthly Daaji-talk pages (linked from every in-tl page) have no H1/H2 heading - only h3/h4 headings, each shown twice - and an empty page title (" | Heartfulness")'];
const PAGE_DEFECTS = {
    'jan-24/': MONTHLY, 'february-23/': MONTHLY, 'march-2023/': MONTHLY, 'july-23/': MONTHLY, 'august-23/': MONTHLY,
};

test.describe('Page health', () => {
    for (const path of PAGES) {
        const defect = PAGE_DEFECTS[path];
        test(`HFN-TL-SMK-001 | /in-tl/${path} returns 200 with title, heading, header and footer${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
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

    test('HFN-TL-SMK-002 | Unknown in-tl URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-TL-SMK-003 | 404 "Go Home" returns to in-tl home [DEF-TL-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-SMK-1', '404 page under /in-tl/ "Go Home" links to /en/ instead of /in-tl/ (same as in-en DEF-014)');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/in-tl\/?$/);
    });

    test('HFN-TL-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/in-tl/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\/heartfulness\.org\/in-tl\/?$/);
        expect(r.status()).toBe(200);
    });

    test('HFN-TL-SMK-005 | Home page meta: description, Open Graph tags and canonical present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/in-tl\/?$/);
    });

    test('HFN-TL-SMK-006 | Telugu pages declare the Telugu language (<html lang="te">) [DEF-TL-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-SMK-2', 'Every /in-tl/ page declares <html lang="en"> although the content is Telugu (wrong language for search engines / screen readers)');
        await H.openPage(page);
        await expect(page.locator('html')).toHaveAttribute('lang', /^te/i);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclass/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/',
        'ఉగాది-శుభాకాంక్షలు/', 'kamlesh-d-patel/'];
    for (const path of AUDIT) {
        test(`HFN-TL-BRK-001 | No broken links on /in-tl/${path}`, async ({ page, request }) => {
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
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /in-tl/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
