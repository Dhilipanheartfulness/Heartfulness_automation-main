// HFN lv | Pasākumi (Events): city search, radius, unit, Valoda / Pasākuma kategorija / Notikuma statuss filters, NOTĪRĪT FILTRUS, VIEW DETAILS
// lv texts verified 24-Nov-2026. Active status usually shows "Nav notikumu" (no events) - the Riga events are under Archive.
//npx playwright test tests/Heartfulness.org/lv/12_Events.spec.js --project=chromium --headed
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 12 Events - filters, search, view details');

// OBS-05: the visible text is "Notīrīt filtrus" but its accessible name is "FILTER".
const clearBtn = (page) => page.getByRole('button', { name: 'FILTER', exact: true }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first();
const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' }).filter({ visible: true });
const cityBox = (page) => page.locator('main input:not([type="number"]):not([type="hidden"])').filter({ visible: true }).first();
const EMPTY = /Nav notikumu/;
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

    test('HFN-LV-EVT-001 | Page shows "Heartfulness pasākumi", the filters and event cards or "Nav notikumu"', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Heartfulness pasākumi', exact: true }))).toBeVisible();
        await expect(cityBox(page)).toBeVisible();
        await expect(searchBtn(page)).toBeVisible();
        await expect(clearBtn(page)).toBeVisible();
        for (const l of ['Valoda', 'Pasākuma kategorija', 'Notikuma statuss']) await expect(page.getByText(l, { exact: true }).first(), l).toBeVisible();
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(EMPTY).count()) > 0, { timeout: 30000 }).toBe(true);
    });

    test('HFN-LV-EVT-012 | City search box placeholder is Latvian [DEF-LV-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-EVT-1', 'Events: the city search box placeholder is Latin "Quaerere urbem" instead of Latvian (e.g. "Meklēt pilsētu"); in-en shows "Search the City"');
        await expect(cityBox(page)).not.toHaveAttribute('placeholder', /Quaerere urbem/);
    });

    test('HFN-LV-EVT-013 | Filter options and VIEW DETAILS are Latvian [DEF-LV-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-EVT-2', 'Events: the filter values (All / Active / Archive / Gathering / Workshop / language names) and the card button "VIEW DETAILS" are English on the lv page');
        await expect(combo(page, 3)).not.toHaveText(/^\s*(Active|All|Archive)\s*$/);
    });

    test('HFN-LV-EVT-002 | Language filter lists all languages (incl. English, Hindi, Tamil)', async ({ page }) => {
        await openCombo(page, 1, 'English');
        for (const l of ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Marathi']) {
            await expect(page.getByRole('option', { name: l, exact: true })).toBeVisible();
        }
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(30);
    });

    test('HFN-LV-EVT-003 | Event type filter offers All / Gathering / Workshop', async ({ page }) => {
        await openCombo(page, 2, 'Gathering');
        for (const t of ['All', 'Gathering', 'Workshop']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-LV-EVT-004 | Status filter offers Active / All / Archive', async ({ page }) => {
        await openCombo(page, 3, 'Archive');
        for (const t of ['Active', 'All', 'Archive']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-LV-EVT-005 | Distance unit offers KM / MILES', async ({ page }) => {
        await openCombo(page, 0, 'MILES');
        for (const t of ['KM', 'MILES']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-LV-EVT-006 | Filter by language Hindi + MEKLĒT returns results or "Nav notikumu"', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await searchBtn(page).click();
        await expect(combo(page, 1)).toContainText('Hindi');
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(EMPTY).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-LV-EVT-007 | Status "Archive" lists past events (Riga events at Ūdens iela 12)', async ({ page }) => {
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        await expect(page.locator('main')).toContainText(/Rīga, Latvija/);
    });

    test('HFN-LV-EVT-008 | City search (Riga) with suggestion + MEKLĒT filters by location', async ({ page }) => {
        const option = page.locator('li', { hasText: 'Riga, Latvia' }).first();
        await expect(async () => { // the Google Places widget can initialise after the first keystrokes
            await cityBox(page).click();
            await cityBox(page).fill('');
            await cityBox(page).pressSequentially('Riga', { delay: 80 });
            await expect(option).toBeVisible({ timeout: 8000 });
        }, 'city suggestion should appear').toPass({ timeout: 60000 });
        await option.click();
        await expect(cityBox(page)).toHaveValue(/Riga/);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await searchBtn(page).click();
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(EMPTY).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-LV-EVT-009 | NOTĪRĪT FILTRUS resets all filters to defaults', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 1)).toContainText('All');
        await expect(combo(page, 3)).toContainText('Active');
    });

    test('HFN-LV-EVT-009b | NOTĪRĪT FILTRUS resets Pasākuma kategorija to "All" [DEF-LV-EVT-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-EVT-3', 'After Notīrīt filtrus the Pasākuma kategorija (event type) dropdown is blank instead of showing "All" (same as in-en DEF-016)');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 2)).toContainText('All', { timeout: 5000 });
    });

    test('HFN-LV-EVT-010 | Radius field accepts numbers only', async ({ page }) => {
        const r = page.locator('input[type="number"]').filter({ visible: true }).first();
        await r.fill('');
        await r.pressSequentially('abc');
        await expect(r).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-LV-EVT-011 | VIEW DETAILS (archived Riga event) opens the event registration page (new tab)', async ({ page }) => {
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        await H.verifyNewTab(page, cards(page).first(), /uepreg\.heartfulness\.org\/event-detail|hileadership\.org|heartfulness\.org/);
        await expect(page).toHaveURL(/\/lv\/events\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
