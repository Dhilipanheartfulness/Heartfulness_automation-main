// HFN si | Preglej (Insights) > Heartfulness Initiatives (Hearrtfulness pobude) on https://heartfulness.org/si/heartfulness-initiatives/
// Mirrors the in-en suite tests/Heartfulness.org/in-en/11_Initiatives.spec.js (IDs HFN-INI-xxx -> HFN-SI-INI-xxx).
//
// The si page is still the OLD single-grid layout: 13 offering cards (image, H5 title, description, "IZVEJTE VEČ"
// button). It has none of the in-en redesign (section navigation, offerings search, FAQ, card videos,
// "Explore all offerings", "Plan your visit", "Send an enquiry") - that gap is asserted once as DEF-SI-INI-1;
// every card that exists is checked: its button (new tab -> URL verified + closed, or same tab -> URL verified + back),
// its image link and a link audit. Each card is numbered after the in-en card it corresponds to.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 11 Initiatives - every card, button, image link and link audit');

const PATH = 'heartfulness-initiatives/';
const PAGE_RE = /\/si\/heartfulness-initiatives/;
const MORE = 'IZVEJTE VEČ'; // "Know more" button of every card

// Every offering card: [in-en scenario number it mirrors, Slovenian card title (H5), expected URL of "IZVEJTE VEČ", opens in a new tab?]
const CARDS = [
    [110, 'Heartfulness joga', /yogaacademy\.heartfulness\.org/, true],                                   // in-en Yoga
    [102, 'Masterclass tečaji', /heartfulness\.org\/si\/masterclass/, false],                      // in-en Masterclasses
    [106, 'Razredi Udemy', /daaji\.org\/(udemy|masterclass)/, true],                                    // in-en Udemy Classes
    [103, 'Heartfulness App', /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com/, true],          // in-en Heartfulness App
    [130, 'Heartfulness za študente', /heartfulness\.org\/education/, true],                                  // in-en Heartfulness Students
    [131, 'Učitelji joge', /heartfulness\.org\/education/, true],                                // in-en Heartfulness Teachers
    [120, 'Heartfulness za vodje', /heartfulness\.org\/si\/kaushalam/, false],                         // in-en Kaushalam
    [122, 'Heartfulness za zdravstvene delavce', /heartfulnessinstitute\.org\/(medical|healthcare)/, true],      // in-en Contemplate Meditate Evolve
    [123, 'Heartfulness na delovnem mestu', /heartfulness\.org\/heartfulness-at-work/, true],                // in-en Heartfulness at Work
    [105, 'Heartfulness retreat', /heartfulness\.org\/si\/wellness-retreats/, false],                  // in-en Retreat Programmes
    [124, 'Heartfulness Kanha', /heartfulness\.org\/kanha/, true],                                     // in-en Heartfulness Kanha
    [132, 'Platforma za učenje Heartfulnessa', /learning\.heartfulness\.org/, true],                              // in-en Heartfulness Learning Platform
    [133, 'Heartfulness Green', /greenkanharun\.com|greenheartfulnessrun\.com/, true],                   // in-en Heartfulness Green
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const grid = (page) => page.locator('.Events-seminar-container').first();
/** The card whose H5 title is exactly `title`. */
const card = (page, title) => grid(page).locator(':scope > *').filter({ has: page.locator('h5', { hasText: new RegExp(`^\\s*${esc(title)}\\s*$`) }) }).first();
const cardButton = (page, title) => card(page, title).getByRole('link', { name: MORE, exact: true });

async function openInitiatives(page) {
    if (!PAGE_RE.test(page.url())) { await H.openPage(page, PATH); await H.loadLazyContent(page); }
}

// ======================================================================================
test.describe('Initiatives - page, layout, link audit', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.loadLazyContent(page); });

    test('HFN-SI-INI-001 | Page shows the heading, intro and all 13 offering cards (image, title, description, IZVEJTE VEČ)', async ({ page }) => {
        await expect(page.getByRole('heading', { level: 1, name: /pobude$/ })).toBeVisible();
        await expect(page.locator('main p').filter({ visible: true }).first()).toBeVisible(); // intro text
        await expect(grid(page).locator(':scope > *')).toHaveCount(CARDS.length);
        for (const [, title] of CARDS) {
            const c = card(page, title);
            await expect(c, `card "${title}"`).toBeVisible();
            await expect(cardButton(page, title)).toBeVisible();
            expect((await c.innerText()).trim().length, `"${title}" should have a description`).toBeGreaterThan(title.length + 20);
            // the card image is really loaded (not a broken image)
            const img = c.locator('img').first();
            await H.scrollTo(img);
            await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0), { timeout: 15000, message: `"${title}" image should load` }).toBe(true);
        }
    });

    test('HFN-SI-INI-001b | Page heading spells "Heartfulness" correctly [DEF-SI-INI-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-INI-2', 'Initiatives page heading reads "Hearrtfulness pobude" (double "r") - should be "Heartfulness pobude" (as in the menu "Heartfulness Pobude")');
        await expect(page.getByRole('heading', { level: 1, name: 'Heartfulness pobude' })).toBeVisible({ timeout: 5000 });
    });

    test('HFN-SI-INI-002 | Page offers the in-en section navigation and FAQ [DEF-SI-INI-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-INI-1', 'si Initiatives page was not migrated to the in-en redesign: no section navigation (#row_*), no FAQ, no "Explore all offerings" / "Plan your visit" / "Send an enquiry" - only the search box and 13 cards');
        const main = page.locator('main').first();
        await expect(page.locator('a[href*="#row_"]').first(), 'section navigation').toBeAttached({ timeout: 3000 });
        await expect(main.locator('button[aria-expanded]').first(), 'FAQ accordion').toBeAttached({ timeout: 3000 });
    });

    test('HFN-SI-INI-002b | "Iskanje" (search) box filters the offering cards by title and clearing it restores all cards', async ({ page }) => {
        const box = page.getByPlaceholder('Iskanje').filter({ visible: true }).first();
        await expect(box).toBeVisible();
        const [, target] = CARDS[0];
        await box.fill(target);
        await expect.poll(() => page.locator('main h5').filter({ visible: true }).count(), { message: `searching "${target}" should narrow the cards` }).toBeLessThan(CARDS.length);
        await expect(card(page, target)).toBeVisible();
        await box.fill('zzqqxxyy');
        await expect.poll(() => page.locator('main h5').filter({ visible: true }).count(), { message: 'gibberish should match no card' }).toBe(0);
        await expect(page.getByText('Ni najdenih zapisov')).toBeVisible(); // "no records found"
        await box.fill('');
        await expect.poll(() => page.locator('main h5').filter({ visible: true }).count(), { message: 'clearing should restore all cards' }).toBe(CARDS.length);
    });

    test('HFN-SI-INI-011 | Link audit: every offering link on the page responds (HTTP < 400)', async ({ page, request }) => {
        test.slow(); // yogaacademy.heartfulness.org/yoga takes 15-40 s to answer
        const hrefs = await grid(page).locator('a[href]').evaluateAll((as) => [...new Set(as.map((a) => a.href.trim()).filter((u) => /^https?:/.test(u)))]);
        expect(hrefs.length).toBeGreaterThanOrEqual(CARDS.length);
        const broken = [];
        for (const u of hrefs) {
            if (H.BOT_PROTECTED.test(u)) continue;
            const s = await H.linkStatus(request, u);
            if (s >= 400) broken.push({ s, u });
        }
        test.info().annotations.push({ type: 'broken-links', description: broken.map((b) => `${b.s} ${b.u}${H.KNOWN_BROKEN[b.u] ? ' (' + H.KNOWN_BROKEN[b.u] + ')' : ''}`).join(' | ') || 'none' });
        expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s} ${b.u}`), 'NEW broken offering links').toEqual([]);
    });

    test('HFN-SI-INI-040 | Every card image link opens in the same tab and goes where the card\'s IZVEJTE VEČ button goes', async ({ page }) => {
        test.slow(); // yogaacademy.heartfulness.org/yoga takes 15-40 s to answer
        const pairs = await grid(page).evaluate((g) => [...g.children].map((c) => {
            const title = (c.querySelector('h5') || {}).innerText || '';
            const as = [...c.querySelectorAll('a[href]')];
            return {
                title: title.trim(),
                images: as.filter((a) => !a.innerText.trim() && a.querySelector('img')).map((a) => ({ href: a.href, target: a.target })),
                buttons: as.filter((a) => a.innerText.trim()).map((a) => a.href),
            };
        }).filter((c) => c.images.length));
        expect(pairs.length, 'cards with an image link').toBeGreaterThan(0);
        const problems = [];
        const norm = (u) => u.replace(/\/$/, '');
        for (const p of pairs) {
            for (const img of p.images) {
                if (img.target === '_blank') problems.push(`${p.title}: image link opens a new tab`);
                if (!p.buttons.map(norm).includes(norm(img.href))) problems.push(`${p.title}: image -> ${img.href} but button -> ${p.buttons.join(', ')}`);
                if (!H.BOT_PROTECTED.test(img.href)) {
                    const s = await H.linkStatus(page.request, img.href);
                    if (s >= 400) problems.push(`${p.title}: image link ${img.href} -> HTTP ${s}`);
                }
            }
        }
        test.info().annotations.push({ type: 'link', description: `${pairs.length} card image links checked` + (problems.length ? ' | ' + problems.join(' | ') : '') });
        expect(problems, 'card image link problems').toEqual([]);
    });
});

// ======================================================================================
test.describe('Initiatives - every card "IZVEJTE VEČ" button', () => {
    test.beforeEach(async ({ page }) => { await openInitiatives(page); });

    for (const [n, title, url, newTab] of CARDS) {
        test(`HFN-SI-INI-${n} | ${title} > "${MORE}" opens ${newTab ? 'in a new tab (URL + page load verified, closed)' : 'in the same tab (URL verified, back)'}`, async ({ page }) => {
            test.slow(); // some destinations (e.g. yogaacademy.heartfulness.org) take 15-40 s to answer
            const btn = cardButton(page, title);
            await H.scrollTo(btn);
            if (newTab) {
                await expect(btn).toHaveAttribute('target', '_blank');
                // Page load is verified in the new tab itself: HTTP status of the navigation + a real page title.
                // (yogaacademy.heartfulness.org answers 200 at once but streams its HTML for > 90 s, so
                // domcontentloaded / API requests are not usable there.)
                const opened = await H.verifyNewTab(page, btn, url, {
                    inspect: async (tab) => {
                        // a real page title, or (app-store / deep-link pages) rendered body content
                        await expect.poll(async () => (await tab.title().catch(() => '')) || (await tab.locator('body').innerText({ timeout: 2000 }).catch(() => '')).trim(),
                            { timeout: 45000, message: `${title} page should render (title or content)` }).not.toBe('');
                        expect(await tab.title(), `${title} page should not be an error page`).not.toMatch(/404|not found|server error/i);
                        const status = await tab.evaluate(() => (performance.getEntriesByType('navigation')[0] || {}).responseStatus || 0).catch(() => 0);
                        if (status) expect(status, `${title} page HTTP status`).toBeLessThan(400);
                    },
                });
                test.info().annotations.push({ type: 'link', description: `${title} > ${MORE} -> ${opened}` });
            } else {
                const href = await btn.evaluate((a) => a.href);
                expect(href).toMatch(url);
                expect(await H.loadStatus(page.request, href), `${title} page should load`).toBeLessThan(400);
                await H.verifySameTab(page, btn, url); // navigates, URL verified, then back
                test.info().annotations.push({ type: 'link', description: `${title} > ${MORE} -> ${href} (same tab)` });
            }
            await expect(page).toHaveURL(PAGE_RE); // flow continues on the Initiatives page
            await expect(cardButton(page, title)).toBeVisible();
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
