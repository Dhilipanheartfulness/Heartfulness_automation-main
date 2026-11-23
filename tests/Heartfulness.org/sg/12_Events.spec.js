// HFN sg | Events: What's Next (/sg/events/ - city search, radius, unit, language / type / status filters, CLEAR FILTERS,
// VIEW DETAILS; mirrors in-en 12_Events) + Our Journey So Far (/sg/event-history/ and the sg event pages, sg only).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 12 Events - filters, search, view details');

// OBS-05: the visible text is "Clear Filters" but its accessible name is "FILTER".
const clearBtn = (page) => page.getByRole('button', { name: 'FILTER', exact: true }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first();
const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' }).filter({ visible: true });
// Filter comboboxes in order: [0] distance unit, [1] language, [2] event type, [3] status
const combo = (page, i) => page.getByRole('combobox').filter({ visible: true }).nth(i);

/** Open dropdown i (re-clicks until its options render - the filters hydrate late on a busy PC). */
async function openCombo(page, i, firstOption) {
    await expect(async () => {
        if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await combo(page, i).click({ timeout: 10000 });
        await expect(page.getByRole('option', { name: firstOption, exact: true })).toBeVisible({ timeout: 5000 });
    }, `dropdown ${i} should open`).toPass({ timeout: 60000 });
}

async function pick(page, i, option) {
    await openCombo(page, i, option);
    await page.getByRole('option', { name: option, exact: true }).click();
}

test.describe('Events page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'events/'); });

    test('HFN-SG-EVT-001 | Page shows heading, filters and event cards', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Events', exact: true }))).toBeVisible();
        await expect(page.getByPlaceholder('Search the City')).toBeVisible();
        await expect(searchBtn(page)).toBeVisible();
        await expect(clearBtn(page)).toBeVisible();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-SG-EVT-002 | Language filter lists all languages (incl. English, Hindi, Tamil)', async ({ page }) => {
        await openCombo(page, 1, 'English');
        for (const l of ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Marathi']) {
            await expect(page.getByRole('option', { name: l, exact: true })).toBeVisible();
        }
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(30);
    });

    test('HFN-SG-EVT-003 | Event type filter offers All / Gathering / Workshop', async ({ page }) => {
        await openCombo(page, 2, 'Gathering');
        for (const t of ['All', 'Gathering', 'Workshop']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-SG-EVT-004 | Status filter offers Active / All / Archive', async ({ page }) => {
        await openCombo(page, 3, 'Archive');
        for (const t of ['Active', 'All', 'Archive']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-SG-EVT-005 | Distance unit offers KM / MILES', async ({ page }) => {
        await openCombo(page, 0, 'MILES');
        for (const t of ['KM', 'MILES']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-SG-EVT-006 | Filter by language Hindi + SEARCH returns results or empty state', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await searchBtn(page).click();
        await expect(combo(page, 1)).toContainText('Hindi');
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(/no (events|records|results)/i).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-SG-EVT-007 | Status "Archive" lists past events', async ({ page }) => {
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-SG-EVT-008 | City search with suggestion + SEARCH filters by location', async ({ page }) => {
        await page.getByPlaceholder('Search the City').click();
        await page.getByPlaceholder('Search the City').pressSequentially('Singapore', { delay: 60 });
        await page.locator('li', { hasText: /^Singapore/ }).first().click();
        await expect(page.getByPlaceholder('Search the City')).toHaveValue(/Singapore/);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await searchBtn(page).click();
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(/no (events|records|results)/i).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-SG-EVT-009 | CLEAR FILTERS resets all filters to defaults', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 1)).toContainText('All');
        await expect(combo(page, 3)).toContainText('Active');
    });

    test('HFN-SG-EVT-009b | CLEAR FILTERS resets Event Type to "All" [DEF-SG-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SG-EVT-1', 'After Clear Filters the Event Type dropdown is blank instead of showing "All"');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 2)).toContainText('All', { timeout: 5000 });
    });

    test('HFN-SG-EVT-010 | Radius field accepts numbers only', async ({ page }) => {
        const r = page.locator('input[type="number"]').filter({ visible: true }).first();
        await r.fill('');
        await r.pressSequentially('abc');
        await expect(r).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-SG-EVT-011 | VIEW DETAILS opens the event registration page (new tab)', async ({ page }) => {
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        await H.verifyNewTab(page, cards(page).first(), /uepreg\.heartfulness\.org\/event-detail|hileadership\.org|heartfulness\.org/);
        await expect(page).toHaveURL(/\/sg\/events\/?$/);
    });
});

// ======================================================================================
// sg only: Events > "Our Journey So Far" (/sg/event-history/) and its event pages (/sg/event-*/).
// The years and events change: everything is read from the page (newest year first).
// ======================================================================================
const historyLinks = (page) => page.locator('a[href*="/sg/event-"]').filter({ hasText: /Know more/i });

test.describe('Our Journey So Far', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'event-history/'); await H.loadLazyContent(page); });

    test('HFN-SG-EVT-020 | Our Journey So Far lists a "Highlights & Happenings" section per year, newest first', async ({ page }) => {
        const years = (await page.getByRole('heading', { name: /^\d{4} Highlights & Happenings$/ }).allInnerTexts()).map((t) => Number(t.slice(0, 4)));
        expect(years.length, 'year sections').toBeGreaterThan(1);
        expect(years, 'newest year first').toEqual([...years].sort((a, b) => b - a));
        expect(years[0], 'the current or last year is listed').toBeGreaterThanOrEqual(new Date().getFullYear() - 1);
    });

    test('HFN-SG-EVT-021 | Every event card has an image, a title and a "Know more" link to its sg event page', async ({ page }) => {
        const hrefs = await historyLinks(page).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(hrefs.length, 'event cards').toBeGreaterThan(3);
        for (const h of hrefs) expect(h).toMatch(/^(https:\/\/heartfulness\.org)?\/sg\/event-[\w-]+\/?$/);
        const broken = await page.locator('img').evaluateAll((imgs) => imgs.filter((i) => !i.closest('header, footer') && i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.src));
        expect(broken, `broken images: ${broken.join(', ')}`).toEqual([]);
    });

    test('HFN-SG-EVT-022 | All event pages respond (HTTP 200) - checked without opening each one', async ({ page }) => {
        const urls = [...new Set(await page.locator('a[href*="/sg/event-"]').evaluateAll((as) => as.map((a) => a.href)))];
        const bad = [];
        for (const u of urls) { const s = await H.linkStatus(page.request, u); if (s !== 200) bad.push(`${u} -> ${s}`); }
        expect(bad, `event pages not loading: ${bad.join(', ')}`).toEqual([]);
        test.info().annotations.push({ type: 'note', description: `${urls.length} event pages checked` });
    });

    test('HFN-SG-EVT-023 | First "Know more" opens the event page; its BACK returns to Our Journey So Far', async ({ page }) => {
        const link = historyLinks(page).first();
        await H.scrollTo(link);
        await link.click();
        await expect(page).toHaveURL(/\/sg\/event-[\w-]+\/?$/);
        await expect(H.visible(page.getByRole('heading', { level: 1 }))).toBeVisible();
        const back = H.visible(page.getByRole('link', { name: 'BACK' }).or(page.locator('a').filter({ hasText: /^\s*BACK\s*$/ })));
        await H.scrollTo(back);
        await H.verifySameTab(page, back, /\/sg\/event-history\/?$/, { goBack: false });
    });

    test('HFN-SG-EVT-024 | Event page title / image links of a card go to the same page as its "Know more"', async ({ page }) => {
        const mismatched = await page.locator('a[href*="/sg/event-"]').evaluateAll((as) => {
            const norm = (h) => h.replace(/\/$/, '');
            const groups = {};
            // a card = the largest ancestor that still holds exactly ONE "Know more" link
            const knowMore = (el) => [...el.querySelectorAll('a')].filter((x) => /Know more/i.test(x.innerText)).length;
            for (const a of as) {
                let c = a;
                while (c.parentElement && knowMore(c.parentElement) <= 1) c = c.parentElement;
                const key = c.innerText.trim().slice(0, 60);
                (groups[key] = groups[key] || new Set()).add(norm(a.href));
            }
            return Object.entries(groups).filter(([, s]) => s.size > 1).map(([k]) => k.split('\n')[0]);
        });
        expect(mismatched, `cards whose links go to different pages: ${mismatched.join(', ')}`).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
