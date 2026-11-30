// HFN no-no | Utforske (Explore) > Hjertefullhetsinitiativer (Heartfulness Initiatives) on https://heartfulness.org/no-no/heartfulness-initiatives/
// Built from the ro suite (both pages still use the OLD single-grid layout) - IDs HFN-INI-xxx -> HFN-NONO-INI-xxx.
//
// The no-no page (verified 30-Nov-2026): heading "Heartfulness Initiatives", Norwegian intro, 13 offering cards (image, H5 title,
// description, "VITE MER" button). none of the in-en / no-en redesign (section navigation, offerings search, FAQ, card videos)
// - that gap is asserted once as DEF-NONO-INI-1. Every card is checked: its button (new tab -> URL verified + closed, or same
// tab -> URL verified + back), its image link and a link audit. Each card is numbered after the in-en card it corresponds to.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 11 Initiatives - every card, button, image link and link audit');

const PATH = 'heartfulness-initiatives/';
const PAGE_RE = /\/no-no\/heartfulness-initiatives/;
const MORE = 'VITE MER'; // "Know more" button of every card; DOM text may be lower case (CSS upper-case)

// Every offering card: [in-en scenario number it mirrors, Norwegian card title (H5), expected URL of "VITE MER", opens in a new tab?]
const CARDS = [
    [110, 'Hjertefullhetsyoga', /yogaacademy\.heartfulness\.org/, true],                                  // in-en Yoga
    [102, 'Meditasjonsmesterklasse', /heartfulness\.org\/no-no\/masterclass/, false],                     // in-en Masterclasses
    [106, 'Udemy-klasser', /daaji\.org\/(udemy|masterclass)/, true],                                     // in-en Udemy Classes
    [103, 'Heartfulness-appen', /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com/, true], // in-en Heartfulness App
    [130, 'Heartfulness-studenter', /education\.heartfulness\.org|heartfulness\.org\/education/, true],    // in-en Heartfulness Students
    [131, 'Hjertefølelseslærere', /heartfulness\.org\/education/, true],                              // in-en Heartfulness Teachers
    [120, 'Hjertefullhetsledere', /heartfulness\.org\/no-no\/kaushalam/, false],                              // in-en Kaushalam
    [122, 'Heartfulness medisinske fagfolk', /heartfulnessinstitute\.org\/(medical|healthcare)/, true], // in-en Contemplate Meditate Evolve
    [123, 'Hjertefølelse på jobb', /heartfulness\.org\/heartfulness-at-work/, true],                     // in-en Heartfulness at Work
    [105, 'Hjertefullhetsretreater', /heartfulness\.org\/no-no\/wellness-retreats/, false],                   // in-en Retreat Programmes
    [124, 'Hjertelighet Kanha', /heartfulness\.org\/kanha/, true],                                         // in-en Heartfulness Kanha
    [132, 'Heartfulness læringsplattform', /learning\.heartfulness\.org/, true],                        // in-en Heartfulness Learning Platform
    [133, 'Hjertefullhet Grønn', /greenkanharun\.com|greenheartfulnessrun\.com/, true],                     // in-en Heartfulness Green
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const grid = (page) => page.locator('.Events-seminar-container').first();
/** The card whose H5 title is exactly `title`. */
const card = (page, title) => grid(page).locator(':scope > *').filter({ has: page.locator('h5', { hasText: new RegExp(`^\\s*${esc(title)}\\s*$`) }) }).first();
const cardButton = (page, title) => card(page, title).getByRole('link', { name: /^\s*vite mer\s*$/i });

/** Open the page and wait until the client-rendered grid shows all cards (slow under parallel load). */
async function loadGrid(page) {
    await H.openPage(page, PATH);
    await expect(grid(page).locator(':scope > *')).toHaveCount(CARDS.length, { timeout: 45000 });
    await H.loadLazyContent(page);
}

async function openInitiatives(page) {
    if (!PAGE_RE.test(page.url()) || !(await grid(page).count())) await loadGrid(page);
}

// ======================================================================================
test.describe('Initiatives - page, layout, link audit', () => {
    test.beforeEach(async ({ page }) => { await loadGrid(page); });

    test('HFN-NONO-INI-001 | Page shows the heading, intro and all 13 offering cards (image, title, description, VITE MER)', async ({ page }) => {
        await expect(page.getByRole('heading', { level: 1, name: 'Heartfulness Initiatives' })).toBeVisible();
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

    test('HFN-NONO-INI-001b | Card titles keep the brand name "Heartfulness" (not machine-translated) [DEF-NONO-INI-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-INI-2', 'no-no translates the brand name "Heartfulness" in four different ways: card titles "Hjertefullhetsyoga", "Hjertefølelseslærere", "Hjertelighet Kanha", "Hjertefullhet Grønn" next to "Heartfulness-appen" / "Heartfulness læringsplattform" (also in page titles, e.g. "Hjertefølelse: Ta kontakt med oss")');
        const titles = await grid(page).locator('h5').allInnerTexts();
        test.info().annotations.push({ type: 'note', description: 'card titles: ' + titles.join(' | ') });
        expect(titles.filter((t) => /Hjertef|Hjertel/.test(t)), 'titles with a translated brand name').toEqual([]);
    });

    test('HFN-NONO-INI-002 | Page offers the in-en section navigation and FAQ [DEF-NONO-INI-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-INI-1', 'no-no Initiatives page was not migrated to the in-en / no-en redesign: no section navigation (#row_*), no FAQ, no "Explore all offerings" / "Plan your visit" / "Send an enquiry" - only the search box and 13 cards');
        const main = page.locator('main').first();
        await expect(page.locator('a[href*="#row_"]').first(), 'section navigation').toBeAttached({ timeout: 3000 });
        await expect(main.locator('button[aria-expanded]').first(), 'FAQ accordion').toBeAttached({ timeout: 3000 });
    });

    test('HFN-NONO-INI-002b | "Søk" (search) box filters the offering cards by title and clearing it restores all cards', async ({ page }) => {
        const box = page.getByPlaceholder('Søk').filter({ visible: true }).first();
        await expect(box).toBeVisible();
        const [, target] = CARDS[0];
        await box.fill(target);
        await expect.poll(() => page.locator('main h5').filter({ visible: true }).count(), { message: `searching "${target}" should narrow the cards` }).toBeLessThan(CARDS.length);
        await expect(card(page, target)).toBeVisible();
        await box.fill('zzqqxxyy');
        await expect.poll(() => page.locator('main h5').filter({ visible: true }).count(), { message: 'gibberish should match no card' }).toBe(0);
        await expect(page.getByText(/Ingen (poster|oppføringer|resultater)|No Records Found/i).first()).toBeVisible(); // "no records found"
        await box.fill('');
        await expect.poll(() => page.locator('main h5').filter({ visible: true }).count(), { message: 'clearing should restore all cards' }).toBe(CARDS.length);
    });

    test('HFN-NONO-INI-011 | Link audit: every offering link on the page responds (HTTP < 400)', async ({ page, request }) => {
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

    test('HFN-NONO-INI-040 | Every card image link opens in the same tab and goes where the card\'s VITE MER button goes', async ({ page }) => {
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
test.describe('Initiatives - every card "VITE MER" button', () => {
    test.beforeEach(async ({ page }) => { await openInitiatives(page); });

    for (const [n, title, url, newTab] of CARDS) {
        test(`HFN-NONO-INI-${n} | ${title} > "${MORE}" opens ${newTab ? 'in a new tab (URL + page load verified, closed)' : 'in the same tab (URL verified, back)'}`, async ({ page }) => {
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
