// HFN lv | About > Kas ir Heartfulness? (Who We Are): sections, The Four Guides carousel and Read More links, app badges.
// lv has no guide detail pages of its own (/lv/lalaji/ etc. are 404): every "Read More" goes to the English
// /en/lalaji (verified 24-Nov-2026) - the guide cards are checked against the right guide (DEF-LV-ABT-1 / -2).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/lv/05_About.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 05 About - Who We Are and the four guides');

// The four guide cards (Latvian names on the cards) and the guide page each card should open.
const GUIDES = [
    { name: 'Laladži', slug: 'lalaji' },
    { name: 'Babudži', slug: 'babuji' },
    { name: 'Čaridži', slug: 'chariji' },
    { name: 'Daadži', slug: 'kamlesh-d-patel|daaji' },
];

/** The four guide cards: the container of each "Read More" link with the card's text. */
const guideCards = (page) => page.locator('a', { hasText: /^\s*Read More\s*$/ }).evaluateAll((as) => as.map((a) => {
    let card = a; for (let k = 0; k < 8 && card.parentElement && !/\d{4}\s*-/.test(card.textContent); k++) card = card.parentElement; // up to the card with the name + years
    return { href: a.getAttribute('href'), text: card.textContent.trim().replace(/\s+/g, ' ') };
}));

test.describe('About - Kas ir Heartfulness?', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-LV-ABT-001 | Page shows Kas ir Heartfulness?, Misija, Atbalsts, Origins and The Four Guides', async ({ page }) => {
        for (const h of ['Kas ir Heartfulness?', 'Misija', 'Atbalsts', 'Origins', 'The Four Guides']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), h).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-LV-ABT-002 | Four Guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    test('HFN-LV-ABT-003 | The carousel shows all four guides (Laladži, Babudži, Čaridži, Daadži) with years', async ({ page }) => {
        const cards = await guideCards(page);
        expect(cards.length, 'four guide cards').toBe(4);
        for (const g of GUIDES) {
            const card = cards.find((c) => c.text.toLowerCase().includes(g.name.toLowerCase()));
            expect(card, `${g.name} card`).toBeTruthy();
            expect(card.text, `${g.name} years`).toMatch(/\d{4}/);
        }
    });

    test('HFN-LV-ABT-004 | Each guide card has its own description [DEF-LV-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-ABT-1', 'The Four Guides: all four cards (Daadži, Čaridži, Babudži, Laladži) show the same description - Lalaji\'s "Shri Ram Chandra of Fatehgarh..." text, in English');
        const cards = await guideCards(page);
        const descriptions = cards.map((c) => c.text.replace(/^.*?\d{4}\s*-\s*(\d{4}|pašlaik)\s*/i, '').slice(0, 80));
        expect(new Set(descriptions).size, `guide descriptions: ${descriptions.join(' || ')}`).toBe(4);
    });

    test('HFN-LV-ABT-005 | Each guide\'s "Read More" opens that guide\'s page [DEF-LV-ABT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-ABT-2', 'The Four Guides: every "Read More" (Babudži, Čaridži, Daadži too) links to /en/lalaji - the English Lalaji page');
        const cards = await guideCards(page);
        const wrong = GUIDES.filter((g) => {
            const card = cards.find((c) => c.text.toLowerCase().includes(g.name.toLowerCase()));
            return !card || !new RegExp(`/(${g.slug})/?$`).test(card.href || '');
        }).map((g) => g.name);
        expect(wrong, 'guides whose Read More does not open their own page').toEqual([]);
    });

    test('HFN-LV-ABT-006 | "Read More" opens a working guide page', async ({ page }) => {
        const link = page.locator('a', { hasText: /^\s*Read More\s*$/ }).first();
        const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
        expect(await H.loadStatus(page.request, href), `${href} should load`).toBeLessThan(400);
        await link.evaluate((el) => el.click());
        await expect(page).not.toHaveURL(/\/lv\/about-heartfulness\/?$/, { timeout: 30000 });
        await expect(page.locator('h1, h2').first()).toBeVisible();
    });

    // "Vairāk kā 10 miljoni ..." section: Google Play + App Store badges (open in the SAME tab).
    [['HFN-LV-ABT-014', 'Play Store', 'playstore-wrapper'], ['HFN-LV-ABT-015', 'App Store', 'appstore-wrapper']].forEach(([id, store, cls]) => {
        test(`${id} | "Vairāk kā 10 miljoni..." ${store} badge opens the Heartfulness app link`, async ({ page }) => {
            const badges = page.locator('main a[href*="heartfulness.app.link"], a[href*="heartfulness.app.link"]:not(footer a)').filter({ visible: true });
            const byClass = badges.filter({ has: page.locator(`.${cls}`) });
            const badge = (await byClass.count()) ? byClass.first() : badges.nth(store === 'Play Store' ? 0 : 1);
            await H.scrollTo(badge);
            const href = await badge.getAttribute('href');
            expect(href).toMatch(/heartfulness\.app\.link/);
            expect(await H.loadStatus(page.request, href), 'app link page should load').toBeLessThan(400);
        });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
