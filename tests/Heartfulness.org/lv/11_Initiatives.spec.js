// HFN lv | Ieskaties > Heartfulness Programmas (Initiatives): the lv card grid - 13 initiative cards with "zināt vairāk"
// (know more) links, the "Meklēt" search box and its empty state.
// lv has its own (Latvian, older-style) initiatives grid - verified 24-Nov-2026; the in-en "deepen / explore" rows do not exist.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/lv/11_Initiatives.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 11 Initiatives - every card, link and search');

const PATH = 'heartfulness-initiatives/';

// [id, card title (lv), expected destination, opens in a new tab?]
const CARDS = [
    ['HFN-LV-INI-101', 'Sirsnības joga', /yogaacademy\.heartfulness\.org/, true],
    ['HFN-LV-INI-102', 'Meditācijas meistarklase', /heartfulness\.org\/(en|global)\/masterclass/, false],
    ['HFN-LV-INI-103', 'Udemy nodarbības', /daaji\.org|udemy\.com/, true],
    ['HFN-LV-INI-104', 'Sirsnības lietotne', /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/, true],
    ['HFN-LV-INI-105', 'Sirsnības studenti', /education\.heartfulness\.org|heartfulness\.org/, true],
    ['HFN-LV-INI-106', 'Sirsnības skolotāji', /heartfulness\.org\/education/, true],
    ['HFN-LV-INI-107', 'Sirsnības līderi', /heartfulness\.org\/(en|global)\/kaushalam/, false],
    ['HFN-LV-INI-108', 'Sirdsmīlības medicīnas speciālisti', /heartfulnessinstitute\.org\/medical|heartfulness/, true],
    ['HFN-LV-INI-109', 'Sirsnība darbā', /heartfulness\.org\/heartfulness-at-work/, true],
    ['HFN-LV-INI-110', 'Sirdsmīlības retrīti', /heartfulness\.org\/(en|global)\/wellness-retreats/, false],
    ['HFN-LV-INI-111', 'Sirsnība Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-LV-INI-112', 'Sirsnības mācību platforma', /learning\.heartfulness\.org/, true],
    ['HFN-LV-INI-113', 'Sirsnība Zaļā', /greenkanharun\.com|greenheartfulnessrun\.com/, true], // redirects to greenheartfulnessrun.com
];

/** The card (shadcn card) with this title. */
const card = (page, title) => page.locator('div[class*="text-card-foreground"]').filter({ has: page.getByText(title, { exact: true }) }).first();
/** The card's "zināt vairāk" (know more) link. */
const knowMore = (page, title) => card(page, title).getByRole('link', { name: /zināt vairāk/i }).first();
const searchBox = (page) => page.getByPlaceholder('Meklēt').filter({ visible: true }).first();

test.describe('Initiatives - page and search', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-LV-INI-001 | Page shows "Heartfulness Initiatives", the search box and all 13 initiative cards', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Heartfulness Initiatives', exact: true }))).toBeVisible();
        await expect(searchBox(page)).toBeVisible();
        for (const [, title] of CARDS) await expect(card(page, title), title).toBeVisible();
        await expect(page.getByRole('link', { name: /zināt vairāk/i })).toHaveCount(CARDS.length);
    });

    test('HFN-LV-INI-002 | Every card has a title, a description and an image', async ({ page }) => {
        for (const [, title] of CARDS) {
            const c = card(page, title);
            expect((await c.innerText()).length, `${title} description`).toBeGreaterThan(title.length + 30);
            await expect(c.locator('img').first(), `${title} image`).toBeAttached();
        }
    });

    test('HFN-LV-INI-003 | Search "joga" shows the yoga card and hides the others', async ({ page }) => {
        await expect(async () => {
            await searchBox(page).fill('');
            await searchBox(page).pressSequentially('joga', { delay: 60 });
            await expect(card(page, 'Sirsnības joga')).toBeVisible({ timeout: 4000 });
            await expect(card(page, 'Udemy nodarbības')).toBeHidden({ timeout: 4000 });
        }, 'search should filter the cards').toPass({ timeout: 45000 });
    });

    test('HFN-LV-INI-004 | Search with no match shows "Ieraksti nav atrasti" (no records found)', async ({ page }) => {
        await expect(async () => {
            await searchBox(page).fill('');
            await searchBox(page).pressSequentially('zzzzqx', { delay: 60 });
            await expect(page.getByText('Ieraksti nav atrasti')).toBeVisible({ timeout: 4000 });
        }, 'empty state should show').toPass({ timeout: 45000 });
        await expect(page.getByRole('link', { name: /zināt vairāk/i }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-LV-INI-005 | Clearing the search shows all cards again', async ({ page }) => {
        await searchBox(page).pressSequentially('zzzzqx', { delay: 60 });
        await expect(page.getByText('Ieraksti nav atrasti')).toBeVisible({ timeout: 20000 });
        await searchBox(page).fill('');
        await expect.poll(() => page.getByRole('link', { name: /zināt vairāk/i }).filter({ visible: true }).count(), { timeout: 15000 }).toBe(CARDS.length);
    });

    test('HFN-LV-INI-006 | Card titles keep the brand name "Heartfulness" (not translated) [DEF-LV-INI-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-INI-1', 'Initiative cards translate the brand name "Heartfulness" inconsistently: "Sirsnības joga", "Sirdsmīlības retrīti", "Sirsnība Kanha", "Sirdsapziņas institūts", "Sirds pilnības jogas skolotājs" - the menu and other pages keep "Heartfulness"');
        const titles = await page.locator('div[class*="text-card-foreground"] h1, div[class*="text-card-foreground"] h2, div[class*="text-card-foreground"] h3, div[class*="text-card-foreground"] h4, div[class*="text-card-foreground"] h5').allInnerTexts();
        const translated = titles.filter((t) => /Sirsnīb|Sirsnīb|Sirsnība|Sirsnības|Sirdsmīlīb|Sirdsapziņ|Sirds pilnīb/i.test(t));
        expect(translated, 'card titles with a translated brand name').toEqual([]);
    });

    test('HFN-LV-INI-007 | Page intro text is in Latvian [DEF-LV-INI-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-INI-2', 'Initiatives page: the heading "Heartfulness Initiatives" intro "Check out some of our local initiatives aimed at environmental impact, sustainability and much more." is English (menu calls the page "Heartfulness Programmas")');
        await expect(page.getByText(/Check out some of our local initiatives/)).toHaveCount(0);
    });
});

test.describe('Initiatives - every card link', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    for (const [id, title, url, newTab] of CARDS) {
        test(`${id} | "${title}" > zināt vairāk opens ${newTab ? 'in a new tab' : 'in the same tab'} (URL + page load verified)`, async ({ page }) => {
            const link = knowMore(page, title);
            await H.scrollTo(link);
            if (newTab) {
                await expect(link).toHaveAttribute('target', '_blank');
                const opened = await H.verifyNewTab(page, link, url, { force: true });
                expect(await H.loadStatus(page.request, opened), `${title} page should load`).toBeLessThan(400);
            } else {
                const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
                expect(await H.loadStatus(page.request, href), `${title} page should load`).toBeLessThan(400);
                await H.verifySameTab(page, link, url, { goBack: false });
            }
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
