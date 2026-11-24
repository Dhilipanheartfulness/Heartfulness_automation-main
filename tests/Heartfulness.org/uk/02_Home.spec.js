// HFN uk | Home of https://www.heartfulness.uk/ (Wix): hero + "What's new?" panel, Heartfulness stories videos, Why practice,
// Explore Heartfulness Meditation, Daaji insights (blog), Events, Start meditating, Initiatives, app badges, FAQ.
// Mirrors in-en 02_Home where the section exists (HFN-HOME-xxx -> HFN-UK-HOME-xxx).
// The What's new items, blog posts and events change: they are read from the page, never hardcoded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 02 Home page - all sections, CTAs, videos, FAQ');

/** A home section (Wix <section>) by its heading text. */
const section = (page, heading) => page.locator('section').filter({ has: page.getByRole('heading', { name: heading }) }).first();
const HERO = /Meditation made simple/;

const SECTIONS = [HERO, /Heartfulness stories/, /Why practice Heartfulness/, /Explore Heartfulness Meditation/,
    /Helpful Insights by the Heartfulness Guide Daaji/, /Events that help to know more/, /Start meditating in the Heartfulness way/,
    /Worldwide Heartfulness initiatives/, /20 million people worldwide/, /More about Heartfulness/];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-UK-HOME-001 | Home loads (HTTP 200) with title and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/\S/);
        await H.waitForHydration(page);
        await H.loadLazyContent(page);
        for (const h of SECTIONS) await expect(page.getByRole('heading', { name: h }).first(), `section ${h}`).toBeAttached({ timeout: 20000 });
    });

    test('HFN-UK-HOME-006 | Hero "EXPERIENCE MEDITATION" opens the Practices page', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await H.verifySameTab(page, section(page, HERO).getByRole('link', { name: 'EXPERIENCE MEDITATION' }).first(), /heartfulness\.uk\/heartfulness-practices\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: /Four daily Practices/i }).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-UK-HOME-009 | Hero "What\'s new?" panel shows an article, a thought and an event, each with a link', async ({ page }) => {
        const hero = section(page, HERO);
        await expect(hero).toContainText(/What.s new/i);
        const links = hero.locator('a[href]').filter({ hasNotText: 'EXPERIENCE MEDITATION' });
        expect(await links.count(), 'What\'s new entries').toBeGreaterThanOrEqual(3);
        for (const t of await links.allInnerTexts()) expect(t.trim().length, 'entry has a title').toBeGreaterThan(3);
    });

    test('HFN-UK-HOME-010 | What\'s new > article opens its blog post', async ({ page }) => {
        const link = section(page, HERO).locator('a[href*="/post/"]').first();
        const title = (await link.innerText()).trim();
        await H.verifySameTab(page, link, /heartfulness\.uk\/post\/[\w-]+\/?$/, { goBack: false });
        await expect(page.locator('h1').filter({ visible: true }).first()).toContainText(title.slice(0, 20), { timeout: 20000 });
    });

    test('HFN-UK-HOME-011 | What\'s new > One Beautiful Thought opens a working subscription page [DEF-UK-HOME-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-HOME-1', 'Home "What\'s new?" thought links to https://heartfulness.org/uk/subscribe-to-one-beautiful-thought/, which redirects to https://www.heartfulness.uk/subscribe-to-one-beautiful-thought - a 404 page');
        const href = await section(page, HERO).locator('a[href*="one-beautiful-thought"]').first().getAttribute('href');
        const { status, url } = await H.finalStatus(page.request, href);
        expect(status, `${href} -> ${url}`).toBeLessThan(400);
    });

    test('HFN-UK-HOME-012 | What\'s new > event opens the event detail page [DEF-UK-HOME-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-HOME-2', 'Home "What\'s new?" event links to https://heartfulness.org/uk/events/detail?eid=..., which redirects to https://www.heartfulness.uk/events/detail - a 404 page');
        const href = await section(page, HERO).locator('a[href*="events"]').first().getAttribute('href');
        const { status, url } = await H.finalStatus(page.request, href);
        expect(status, `${href} -> ${url}`).toBeLessThan(400);
    });

    test('HFN-UK-HOME-013 | Heartfulness stories: videos play and Next / Previous change the story', async ({ page }) => {
        const sec = section(page, /Heartfulness stories/);
        await H.scrollTo(sec);
        // the slider loads its videos lazily (slow under load): wait for them instead of counting at once
        await expect.poll(() => sec.locator('video').count(), { message: 'story videos', timeout: 30000 }).toBeGreaterThan(1);
        // the story on screen = its quote + name (the video sources are lazy and not reliable to compare)
        const story = async () => (await sec.innerText()).replace(/\s+/g, ' ').trim();
        const start = await story();
        const go = async (name, check, msg) => expect(async () => { // a click before Wix has hydrated is ignored: click again
            await sec.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click({ force: true, timeout: 10000 });
            await expect.poll(async () => check(await story()), { timeout: 4000 }).toBe(true);
        }, msg).toPass({ timeout: 45000 });
        await go('Next', (t) => t !== start, 'Next shows another story');
        await go('Previous', (t) => t === start, 'Previous returns to the first story');
    });

    test('HFN-UK-HOME-014 | Heartfulness stories: the shown video PLAYS (time advances)', async ({ page }) => {
        const sec = section(page, /Heartfulness stories/);
        await H.scrollTo(sec);
        const video = sec.locator('video').filter({ visible: true }).first();
        await expect(video).toBeAttached();
        await video.evaluate((v) => { v.muted = true; return v.play(); });
        await expect.poll(() => video.evaluate((v) => v.currentTime), { message: 'video time should advance', timeout: 30000 }).toBeGreaterThan(0.5);
        await video.evaluate((v) => v.pause());
    });

    test('HFN-UK-HOME-015 | "Why practice Heartfulness" shows its benefits', async ({ page }) => {
        const sec = section(page, /Why practice Heartfulness/);
        await expect(sec).toContainText(/balanced and calm/i);
        await expect(sec).toContainText(/anxiety/i);
    });

    // ---------------- Explore Heartfulness Meditation (REMOTE / IN PERSON cards) ----------------
    const EXPLORE = [
        ['HFN-UK-HOME-016', 'image', 'img link (REMOTE)', 'a[href$="/meditate-online"]', /heartfulness\.uk\/meditate-online\/?$/],
        ['HFN-UK-HOME-017', 'title', '"Meditate online with a trainer"', 'a[href*="meditate-online"]:has-text("Meditate online")', /heartfulness\.uk\/meditate-online\/?$/],
        ['HFN-UK-HOME-018', 'image', 'img link (IN PERSON)', 'a[href$="/heartspots"]', /heartfulness\.uk\/heartspots\/?$/],
        ['HFN-UK-HOME-019', 'title', '"Learn the basics with a certified trainer"', 'a[href*="heartspots"]:has-text("Learn the basics")', /heartfulness\.uk\/heartspots\/?$/],
    ];
    for (const [id, , label, sel, url] of EXPLORE) {
        test(`${id} | Explore Heartfulness Meditation: ${label} opens ${url.source.replace(/\\/g, '').replace(/\?\$$/, '')}`, async ({ page }) => {
            const link = section(page, /Explore Heartfulness Meditation/).locator(sel).first();
            await H.scrollTo(link);
            const { url: final, status } = await H.followLink(page, link);
            expect(final, 'destination').toMatch(url);
            expect(status, 'page loads').toBeLessThan(400);
        });
    }

    test('HFN-UK-HOME-020 | Daaji insights: every post card opens its blog post (HTTP 200)', async ({ page }) => {
        const hrefs = [...new Set(await section(page, /Helpful Insights/).locator('a[href*="/post/"]').evaluateAll((as) => as.map((a) => a.href)))];
        expect(hrefs.length, 'insight posts').toBeGreaterThan(0);
        for (const h of hrefs) expect((await H.finalStatus(page.request, h)).status, h).toBe(200);
    });

    test('HFN-UK-HOME-021 | Daaji insights: first post opens in the same tab', async ({ page }) => {
        const link = section(page, /Helpful Insights/).locator('a[href*="/post/"]').first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.uk\/post\/[\w-]+\/?$/, { goBack: false });
    });

    test('HFN-UK-HOME-022 | Events section: "EXPLORE ALL EVENTS" opens the Events page', async ({ page }) => {
        const sec = section(page, /Events that help to know more/);
        await expect(sec).toContainText(/Weekly Meditations/i);
        const link = sec.getByRole('link', { name: 'EXPLORE ALL EVENTS' }).first();
        await H.scrollTo(link);
        const { url, status } = await H.followLink(page, link);
        expect(url).toMatch(/heartfulness\.uk\/events\/?$/);
        expect(status).toBeLessThan(400);
    });

    test('HFN-UK-HOME-019b | "Start meditating" EXPERIENCE MEDITATION opens the Practices page', async ({ page }) => {
        const link = section(page, /Start meditating in the Heartfulness way/).getByRole('link', { name: 'EXPERIENCE MEDITATION' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.uk\/heartfulness-practices\/?$/, { goBack: false });
    });

    // ---------------- Initiatives ----------------
    const INITIATIVES = [
        ['HFN-UK-HOME-023', 'Meditation Masterclass', /masterclass/],
        ['HFN-UK-HOME-024', 'Heartfulness Learning Platform', /learning\.heartfulness\.org/],
        ['HFN-UK-HOME-025', 'Heartfulness Green', /greenkanharun\.com|greenheartfulnessrun\.com/], // greenkanharun.com redirects to greenheartfulnessrun.com
    ];
    for (const [id, name, url] of INITIATIVES) {
        test(`${id} | Initiatives: "${name}" opens in a new tab and loads`, async ({ page }) => {
            const link = section(page, /Worldwide Heartfulness initiatives/).getByRole('link', { name, exact: true }).first();
            await H.scrollTo(link);
            const opened = await H.verifyNewTab(page, link, url);
            expect((await H.finalStatus(page.request, opened)).status, `${opened} loads`).toBeLessThan(400);
        });
    }

    test('HFN-UK-HOME-026 | Initiatives "Check all" opens a working Initiatives page [DEF-UK-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-HDR-1', 'Home Initiatives "Check all" (also header INSIGHTS and footer) links to https://heartfulness.org/uk/heartfulness-initiatives/ -> https://www.heartfulness.uk/heartfulness-initiatives, a 404 page');
        const href = await section(page, /Worldwide Heartfulness initiatives/).getByRole('link', { name: 'Check all' }).first().getAttribute('href');
        const { status, url } = await H.finalStatus(page.request, href);
        expect(status, `${href} -> ${url}`).toBeLessThan(400);
    });

    test('HFN-UK-HOME-027 | "20 million people" Google Play / App Store badges open the Heartfulness app link (new tab)', async ({ page }) => {
        const badges = section(page, /20 million people worldwide/).locator('a[href*="heartfulness.app.link"]');
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await H.scrollTo(badges.nth(i));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/, { force: true });
        }
    });

    test('HFN-UK-HOME-028 | FAQ: every question expands to show its answer', async ({ page }) => {
        const sec = section(page, /More about Heartfulness/);
        const qs = sec.locator('button[aria-expanded]');
        const n = await qs.count();
        expect(n, 'FAQ questions').toBeGreaterThanOrEqual(4);
        for (let i = 0; i < n; i++) {
            const q = qs.nth(i);
            await H.scrollTo(q);
            await expect(async () => {
                if ((await q.getAttribute('aria-expanded')) !== 'true') await q.click();
                await expect(q).toHaveAttribute('aria-expanded', 'true', { timeout: 3000 });
            }, `"${(await q.innerText()).trim()}" should expand`).toPass({ timeout: 30000 });
            const answer = page.locator(`[id="${await q.getAttribute('aria-controls')}"]`);
            await expect.poll(async () => (await answer.innerText().catch(() => '')).trim().length, { message: `answer of "${(await q.innerText()).trim()}"` }).toBeGreaterThan(20);
        }
    });

    test('HFN-UK-HOME-029 | "Browse all FAQs" opens the FAQ page', async ({ page }) => {
        const link = section(page, /More about Heartfulness/).getByRole('link', { name: 'Browse all FAQs' });
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.uk\/faq\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: 'Frequently Asked Questions' }).first()).toBeVisible({ timeout: 20000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
