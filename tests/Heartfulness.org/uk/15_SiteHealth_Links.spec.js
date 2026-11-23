// HFN uk | Page health of every https://www.heartfulness.uk/ page (HTTP 200, title, heading, header + footer, no JS errors)
// and a broken-link audit. Mirrors in-en 15_SiteHealth_Links (HFN-SMK / HFN-BRK -> HFN-UK-SMK / HFN-UK-BRK).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/15_SiteHealth_Links.spec.js --project=chromium
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 15 Site health & broken links');

// Every uk page found by crawling https://www.heartfulness.uk/ (23-Nov-2026, data/Heartfulness.org/uk/crawl.json) + /masterclass.
// Blog posts are checked in 13_Blogs (they are read from the blog listing).
const PAGES = ['', 'about-heartfulness', 'connect-with-us', 'heartfulness-practices', 'meditate-online', 'heartspots', 'events',
    'donate', 'faq', 'terms', 'privacy-policy', 'policies', 'blog', 'blog/categories/daaji', 'masterclass'];

test.describe('Page health', () => {
    for (const path of PAGES) {
        test(`HFN-UK-SMK-001 | /${path} returns 200 with title, heading, header and footer`, async ({ page }) => {
            const errors = H.trackPageErrors(page);
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page).toHaveTitle(/\S/);
            if (path !== 'heartspots') await expect(page.locator('h1, h2').first(), 'page heading').toBeAttached({ timeout: 30000 });
            await expect(page.locator('header').first()).toBeVisible();
            await expect(page.locator('footer').first()).toBeAttached();
            expect.soft(errors.filter((e) => !/wix|parastorage|usercentrics|frog\./i.test(e)), 'JS page errors / 5xx responses').toEqual([]);
        });
    }

    test('HFN-UK-SMK-002 | Unknown URL shows the 404 page (HTTP 404) with a "Go to Homepage" link', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(404);
        await expect(page.getByText(/PAGE NOT FOUND/i).first()).toBeVisible({ timeout: 20000 });
        await H.verifySameTab(page, page.getByRole('link', { name: /Go to Homepage/i }).first(), /heartfulness\.uk\/?$/, { goBack: false });
    });

    test('HFN-UK-SMK-003 | The 404 page keeps the site header and footer [DEF-UK-SMK-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-SMK-2', 'The 404 page is the bare Wix error page ("ERROR: PAGE NOT FOUND ... Go to Homepage") without the site header, menu or footer - the visitor loses all navigation');
        await page.goto(H.BASE_URL + 'this-page-does-not-exist-qa', { waitUntil: 'domcontentloaded' });
        await expect(page.getByText(/PAGE NOT FOUND/i).first()).toBeVisible({ timeout: 20000 });
        await expect(page.locator('header').first(), 'site header on the 404 page').toBeVisible({ timeout: 10000 });
    });

    test('HFN-UK-SMK-004 | HTTP and the bare domain redirect to https://www.heartfulness.uk/', async ({ request }) => {
        for (const u of ['http://www.heartfulness.uk/', 'https://heartfulness.uk/']) {
            const r = await request.get(u, { maxRedirects: 5 });
            expect(r.url(), u).toMatch(/^https:\/\/www\.heartfulness\.uk\/?/);
            expect(r.status(), u).toBe(200);
        }
    });

    test('HFN-UK-SMK-005 | Home page has an Open Graph title (link previews)', async ({ page }) => {
        await H.openPage(page);
        await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /\S/);
    });

    test('HFN-UK-SMK-007 | Home page has a meta description (search results snippet) [DEF-UK-SMK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-SMK-1', 'Home page has no <meta name="description"> (search engines show a random text snippet) and its og:title is only "EXPERIENCE MEDITATION"');
        await H.openPage(page);
        expect(await page.locator('meta[name="description"]').count(), 'meta description').toBeGreaterThan(0);
    });

    test('HFN-UK-SMK-006 | heartfulness.org/uk/ forwards to the uk site', async ({ request }) => {
        const r = await request.get('https://heartfulness.org/uk/', { maxRedirects: 5 });
        expect(r.url()).toMatch(/^https:\/\/www\.heartfulness\.uk\/?$/);
        expect(r.status()).toBe(200);
    });
});

test.describe('Broken links', () => {
    // Every outgoing link of these pages is checked. 403/405/429/999 = bot protection, not broken. Known (logged) broken links
    // are listed in H.KNOWN_BROKEN - they are reported in the annotation, only NEW breakages fail the scenario.
    const AUDIT = ['', 'about-heartfulness', 'heartfulness-practices', 'events', 'donate', 'terms', 'policies', 'masterclass', 'faq'];
    for (const path of AUDIT) {
        test(`HFN-UK-BRK-001 | No new broken links on /${path}`, async ({ page, request }) => {
            test.setTimeout(300000);
            await H.openPage(page, path);
            await H.loadLazyContent(page);
            const hrefs = await page.locator('a[href^="http"]').evaluateAll((as) => [...new Set(as.map((a) => a.href.split('#')[0]))]);
            const broken = [];
            const unreachable = [];
            for (let i = 0; i < hrefs.length; i += 4) {
                await Promise.all(hrefs.slice(i, i + 4).map(async (u) => {
                    if (H.BOT_PROTECTED.test(new URL(u).hostname) || /eventbrite\./.test(u)) return; // Eventbrite rate-limits; booking links are checked in 12_Events
                    const { status: s, url } = await H.finalStatus(request, u);
                    if (s === 0) unreachable.push(u);
                    else if (s >= 400 && ![403, 405, 429, 999].includes(s)) broken.push({ s, u, url });
                }));
            }
            test.info().annotations.push({ type: 'broken-links', description: broken.map((b) => `${b.s} ${b.u}${b.url !== b.u ? ' -> ' + b.url : ''}${H.KNOWN_BROKEN[b.u] ? ' (' + H.KNOWN_BROKEN[b.u] + ')' : ''}`).join(' | ') || 'none' });
            if (unreachable.length) test.info().annotations.push({ type: 'warning', description: 'Unreachable from test runner (timeout/abort): ' + unreachable.join(' | ') });
            const known = (u) => H.KNOWN_BROKEN[u] || /heartfulness\.org\/uk\/events\/detail/.test(u); // event detail links: DEF-UK-HOME-2
            expect(broken.filter((b) => !known(b.u)).map((b) => `${b.s} ${b.u}`), `NEW broken links on /${path}`).toEqual([]);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
