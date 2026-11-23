// HFN in-en | Page health (HTTP 200, title, H1/H2, no JS errors, header & footer present) and broken-link audit
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 15 Site health & broken links');

// Every in-en page discovered by crawling https://heartfulness.org/in-en/ (blog posts sampled).
const PAGES = [
    '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/',
    'heartfulness-initiatives/', 'celebrations/', 'events/', 'one-beautiful-thought-archive/', 'masterclass/',
    'volunteer/', 'heartspots/', 'terms/', 'privacy-policy/', 'refund-policy/', 'lalaji/', 'babuji/', 'chariji/',
    'kamlesh-d-patel/', 'universal-prayer/', 'retreat/', 'kaushalam/', 'bhandara-messages/', 'heartfulness-blogs/',
    'heartful-suggestions/', 'becoming-whole/', 'youth-are-future/', 'from-self-discovery-to-self-assurance/',
    'the-importance-of-daily-meditation/', 'getting-better-sleep/', 'meditation-made-simple/',
];

test.describe('Page health', () => {
    for (const path of PAGES) {
        test(`HFN-SMK-001 | /in-en/${path} returns 200 with title, heading, header and footer`, async ({ page }) => {
            const errors = H.trackPageErrors(page);
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page).toHaveTitle(/\S/);
            await expect(page.locator('h1, h2').first(), 'page heading (rendered client-side)').toBeAttached({ timeout: 30000 });
            await expect(page.locator('footer').first()).toBeAttached();
            expect.soft(errors, 'JS page errors / 5xx responses').toEqual([]);
        });
    }

    test('HFN-SMK-002 | Unknown in-en URL shows the 404 page with a Go Home link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Home' })).toBeVisible();
    });

    test('HFN-SMK-003 | 404 "Go Home" returns to in-en home [DEF-014]', async ({ page }) => {
        H.knownDefect(test, 'DEF-014', '404 page "Go Home" links to /en/ instead of /in-en/');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('link', { name: 'Go Home' })).toHaveAttribute('href', /\/in-en\/?$/);
    });

    test('HFN-SMK-004 | HTTP is redirected to HTTPS', async ({ request }) => {
        const r = await request.get('http://heartfulness.org/in-en/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\//);
        expect(r.status()).toBe(200);
    });

    test('HFN-SMK-005 | Home page meta: description and Open Graph tags present', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);
        await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    });
});

test.describe('Broken links', () => {
    // Pages whose every outgoing link is checked. 403 responses are bot-protection (LinkedIn etc.), not broken links.
    const AUDIT = ['', 'heartfulness-initiatives/', 'masterclass/', 'celebrations/', 'connect-with-us/', 'heartful-suggestions/', 'becoming-whole/', 'kamlesh-d-patel/'];
    for (const path of AUDIT) {
        test(`HFN-BRK-001 | No broken links on /in-en/${path}`, async ({ page, request }) => {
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
            expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s || 'ERR'} ${b.u}`), `NEW broken links on /in-en/${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
