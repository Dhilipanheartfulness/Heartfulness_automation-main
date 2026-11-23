// HFN uk | About > Who We Are (https://www.heartfulness.uk/about-heartfulness): purpose, impact, the Four Guides, app badges,
// trainers, initiatives. Mirrors in-en 05_About (HFN-ABT-xxx -> HFN-UK-ABT-xxx). The uk site has no guide pages of its own.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/05_About.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 05 About - Who We Are');

const section = (page, heading) => page.locator('section').filter({ has: page.getByRole('heading', { name: heading }) }).first();
const GUIDES = ['lalaji', 'babuji', 'chariji', 'kamlesh-d-patel'];

test.describe('About - Who We Are', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness'); await H.loadLazyContent(page); });

    test('HFN-UK-ABT-001 | Who We Are loads with its sections', async ({ page }) => {
        for (const h of [/Humanity.s way forward/, /Our Purpose/, /Impact/, /The Four Guides/, /20 million people/, /Heartfulness Meditation Trainers/, /Heartfulness initiatives/]) {
            await expect(page.getByRole('heading', { name: h }).first(), `${h}`).toBeAttached({ timeout: 20000 });
        }
    });

    test('HFN-UK-ABT-002 | The Four Guides carousel: Next / Previous move between the guides', async ({ page }) => {
        const sec = section(page, /The Four Guides/);
        await H.scrollTo(sec);
        const shown = () => sec.locator('a[href*="/uk/"], img').evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }).map((e) => e.getAttribute('href') || e.currentSrc).join('|'));
        const start = await shown();
        await sec.getByRole('button', { name: 'Next' }).filter({ visible: true }).first().click({ force: true });
        await expect.poll(shown, { message: 'Next shows another guide' }).not.toBe(start);
        await sec.getByRole('button', { name: 'Previous' }).filter({ visible: true }).first().click({ force: true });
        await expect.poll(shown, { message: 'Previous returns' }).toBe(start);
    });

    test('HFN-UK-ABT-003 | Every guide "Read More" link opens a working guide page [DEF-UK-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-ABT-1', 'Who We Are: the Four Guides "Read More" links (Lalaji, Babuji, Chariji, Daaji) point to https://heartfulness.org/uk/<guide>, which redirects to https://www.heartfulness.uk/<guide> - all 404 pages');
        const hrefs = [...new Set(await section(page, /The Four Guides/).locator('a[href]').evaluateAll((as) => as.map((a) => a.href)))];
        for (const g of GUIDES) expect(hrefs.some((h) => h.includes(g)), `link to ${g}`).toBe(true);
        const broken = [];
        for (const h of hrefs) { const { status, url } = await H.finalStatus(page.request, h); if (status >= 400) broken.push(`${h} -> ${url} (${status})`); }
        expect(broken, `guide pages not loading: ${broken.join(', ')}`).toEqual([]);
    });

    test('HFN-UK-ABT-004 | Guide links open in a new tab', async ({ page }) => {
        const targets = await section(page, /The Four Guides/).locator('a[href*="/uk/"]').evaluateAll((as) => as.map((a) => a.target));
        expect(targets.length).toBeGreaterThanOrEqual(4);
        for (const t of targets) expect(t).toBe('_blank');
    });

    test('HFN-UK-ABT-014 | App badges and the HeartsApp link open the Heartfulness app link (new tab)', async ({ page }) => {
        const links = page.locator('a[href*="heartfulness.app.link"]').filter({ hasNot: page.locator('footer') }).filter({ visible: true });
        const hrefs = await links.evaluateAll((as) => as.filter((a) => !a.closest('footer')).map((a) => a.target));
        expect(hrefs.length, 'app links on the page').toBeGreaterThanOrEqual(2);
        await H.verifyNewTab(page, links.first(), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/, { force: true });
    });

    test('HFN-UK-ABT-015 | Trainers: "heartspot section" link opens heartspots.heartfulness.org (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'heartspot section' }).first();
        await H.scrollTo(link);
        const opened = await H.verifyNewTab(page, link, /heartspots\.heartfulness\.org/);
        expect(await H.loadStatus(page.request, opened)).toBeLessThan(400);
    });

    test('HFN-UK-ABT-016 | Initiatives: Masterclass, Learning Platform and Heartfulness Green open and load (new tab)', async ({ page }) => {
        const sec = section(page, /Heartfulness initiatives/);
        for (const [name, url] of [['Meditation Masterclass', /masterclass/], ['Heartfulness Learning Platform', /learning\.heartfulness\.org/], ['Heartfulness Green', /greenkanharun\.com|greenheartfulnessrun\.com/]]) {
            const link = sec.getByRole('link', { name, exact: true }).first();
            await H.scrollTo(link);
            const opened = await H.verifyNewTab(page, link, url);
            expect((await H.finalStatus(page.request, opened)).status, `${name} loads`).toBeLessThan(400);
        }
    });

    test('HFN-UK-ABT-017 | Initiatives "Explore all" opens a working page [DEF-UK-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-HDR-1', 'Who We Are "Explore all" initiatives -> https://heartfulness.org/uk/heartfulness-initiatives/ -> https://www.heartfulness.uk/heartfulness-initiatives, a 404 page');
        const href = await page.getByRole('link', { name: 'Explore all' }).first().getAttribute('href');
        const { status, url } = await H.finalStatus(page.request, href);
        expect(status, `${href} -> ${url}`).toBeLessThan(400);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
