// HFN uk | Header of https://www.heartfulness.uk/ (Wix): logo, ABOUT / EXPLORE / INSIGHTS dropdowns (incl. books), EVENTS,
// DONATE, site search. Mirrors in-en 01_Header where the item exists (HFN-HDR-xxx -> HFN-UK-HDR-xxx).
// No sign-in and no language selector on the uk site.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/01_Header.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 01 Header - logo, menus, books, events, donate, search');

// [menu, list scenario id, [[id, item, expected URL, expected heading]]] - same-tab pages of the uk site
const MENUS = [
    [H.L.about, 'HFN-UK-HDR-003', [
        ['HFN-UK-HDR-004', 'Who We Are', /heartfulness\.uk\/about-heartfulness\/?$/, /Humanity.s way forward/i],
        ['HFN-UK-HDR-005', 'Connect With Us', /heartfulness\.uk\/connect-with-us\/?$/, /Connect with us/i],
    ]],
    [H.L.explore, 'HFN-UK-HDR-006', [
        ['HFN-UK-HDR-007', 'Individual Practice', /heartfulness\.uk\/heartfulness-practices\/?$/, /Four daily Practices/i],
        ['HFN-UK-HDR-008', 'Personal Trainer', /heartfulness\.uk\/meditate-online\/?$/, /Meditate online/i],
        ['HFN-UK-HDR-009', 'Group Sessions', /heartfulness\.uk\/heartspots\/?$/, null],
    ]],
];

// Insights: [id, item, expected final URL, known defect]
const INSIGHTS = [
    ['HFN-UK-HDR-012', 'Heartfulness Research', /heartfulness\.org\/research/],
    ['HFN-UK-HDR-010', 'Heartfulness Initiatives', /heartfulness/, ['DEF-UK-HDR-1', 'Header INSIGHTS > "Heartfulness Initiatives" (also footer and home "Check all") links to https://heartfulness.org/uk/heartfulness-initiatives/, which redirects to https://www.heartfulness.uk/heartfulness-initiatives - a 404 "Page Not Found"']],
    ['HFN-UK-HDR-024', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
];
// Insights > books (all open a new tab)
const BOOKS = [
    ['HFN-UK-HDR-029', 'The Power Of Paradox', /the-power-of-paradox/],
    ['HFN-UK-HDR-030', 'Designing Destiny', /designing-destiny/, ['DEF-UK-HDR-2', 'INSIGHTS > "Designing Destiny" links to https://www.daaji.org/designing-destiny - a 404 page (heartfulness.org fixed the same link to https://heartfulness.org/books/designing-destiny, in-en DEF-015)']],
    ['HFN-UK-HDR-031', 'Wisdom Bridge', /wisdom-bridge/],
    ['HFN-UK-HDR-032', 'Spiritual Anatomy', /spiritual-anatomy/],
    ['HFN-UK-HDR-033', 'The Heartfulness Way', /the-heartfulness-way/],
];

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-UK-HDR-001 | Header shows logo, ABOUT / EXPLORE / INSIGHTS menus, EVENTS, DONATE and search', async ({ page }) => {
        const hdr = H.header(page);
        await expect(hdr.locator('a').filter({ has: page.locator('img') }).first(), 'logo').toBeVisible();
        for (const m of [H.L.about, H.L.explore, H.L.insights]) {
            await expect(page.getByRole('button', { name: `More ${m} pages` }).filter({ visible: true }), `${m} dropdown`).toHaveCount(1);
            await expect(hdr.getByText(m, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
        await expect(H.headerLink(page, H.L.events)).toBeVisible();
        await expect(H.headerLink(page, H.L.donate)).toBeVisible();
        await expect(page.getByRole('button', { name: H.L.search }).filter({ visible: true }).first()).toBeVisible();
    });

    test('HFN-UK-HDR-002 | Logo click from an inner page returns to the uk home', async ({ page }) => {
        await H.openPage(page, 'events');
        await H.header(page).locator('a').filter({ has: page.locator('img') }).first().click();
        await expect(page).toHaveURL(/heartfulness\.uk\/?$/);
    });

    for (const [menu, listId, items] of MENUS) {
        test(`${listId} | ${menu} menu lists ${items.map((i) => i[1]).join(', ')}`, async ({ page }) => {
            await H.openHeaderMenu(page, menu);
            for (const [, name] of items) await expect(H.headerLink(page, name), `${menu} > ${name}`).toBeVisible();
        });
        for (const [id, name, url, heading] of items) {
            test(`${id} | ${menu} > ${name} opens ${url.source.replace(/\\/g, '').replace(/\?\$$/, '')}`, async ({ page }) => {
                await H.openHeaderMenu(page, menu);
                await H.verifySameTab(page, H.headerLink(page, name), url, { goBack: false });
                if (heading) await expect(page.getByRole('heading', { name: heading }).filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
            });
        }
    }

    test('HFN-UK-HDR-021 | INSIGHTS menu lists Research, Initiatives, Magazine and the 5 books', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.insights);
        for (const [, name] of [...INSIGHTS, ...BOOKS]) await expect(H.headerLink(page, name), `INSIGHTS > ${name}`).toBeVisible();
    });

    for (const [id, name, url, defect] of INSIGHTS) {
        test(`${id} | INSIGHTS > ${name} opens in a new tab and the page loads${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, ...defect);
            await H.openHeaderMenu(page, H.L.insights);
            const link = H.headerLink(page, name);
            await expect(link).toHaveAttribute('target', '_blank');
            const opened = await H.verifyNewTab(page, link, url);
            const { status, url: final } = await H.finalStatus(page.request, opened);
            expect(status, `${name} -> ${final} should load (HTTP < 400)`).toBeLessThan(400);
        });
    }

    for (const [id, name, url, defect] of BOOKS) {
        test(`${id} | INSIGHTS > ${name} opens in a new tab (URL + page load verified, tab closed)${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, ...defect);
            await H.openHeaderMenu(page, H.L.insights);
            const opened = await H.verifyNewTab(page, H.headerLink(page, name), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/heartfulness\.uk\/?$/); // flow continues on the uk site
        });
    }

    test('HFN-UK-HDR-014 | EVENTS opens the uk Events page', async ({ page }) => {
        await H.verifySameTab(page, H.headerLink(page, H.L.events), /heartfulness\.uk\/events\/?$/, { goBack: false });
        await expect(page.getByRole('button', { name: 'Search' }).filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-UK-HDR-015 | DONATE opens the uk Donate page', async ({ page }) => {
        await H.verifySameTab(page, H.headerLink(page, H.L.donate), /heartfulness\.uk\/donate\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: 'Donate', exact: true }).filter({ visible: true })).toBeVisible({ timeout: 20000 });
    });

    test('HFN-UK-HDR-016 | An open menu closes again (second click on its button)', async ({ page }) => {
        const btn = await H.openHeaderMenu(page, H.L.explore);
        await expect(H.headerLink(page, 'Personal Trainer')).toBeVisible();
        await btn.click();
        await expect(btn).toHaveAttribute('aria-expanded', 'false');
        await expect(H.header(page).getByRole('link', { name: 'Personal Trainer' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-UK-HDR-018 | Site search for "meditation" lists matching results', async ({ page }) => {
        const box = await H.openSearch(page);
        await box.fill('meditation');
        await box.press('Enter');
        await expect(page).toHaveURL(/heartfulness\.uk\/search\?q=meditation/, { timeout: 30000 });
        await expect(page.getByText(/\d+ results? found for "meditation"/i).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-UK-HDR-019 | Site search for nonsense shows a "no results" message', async ({ page }) => {
        const box = await H.openSearch(page);
        await box.fill('zzqqxxnoresult');
        await box.press('Enter');
        await expect(page).toHaveURL(/search\?q=zzqqxxnoresult/, { timeout: 30000 });
        await expect(page.getByText(/no results|0 results|we couldn.t find/i).first()).toBeVisible({ timeout: 30000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
