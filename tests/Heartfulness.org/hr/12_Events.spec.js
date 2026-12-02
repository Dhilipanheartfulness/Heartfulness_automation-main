// HFN hr | Events: city search, radius, unit, language / type / status filters, CLEAR FILTERS, VIEW DETAILS
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 12 Events - filters, search, view details');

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

    test('HFN-HR-EVT-001 | Page shows heading, filters and event cards', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Događaji', exact: true }))).toBeVisible();
        await expect(page.getByPlaceholder('Pretraži Grad')).toBeVisible();
        await expect(searchBtn(page)).toBeVisible();
        await expect(clearBtn(page)).toBeVisible();
        for (const label of ['Jezik', 'Kategorija događaja', 'Status događaja']) {
            await expect(page.getByText(label, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
    });

    test('HFN-HR-EVT-001b | Default (Active) listing shows event cards [DEF-HR-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-EVT-2', 'hr Events page lists no events at all ("Nema događaja" = No Events) - neither Active nor Archive, while in-en lists its active events');
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-HR-EVT-002 | Language filter lists all languages (incl. English, Hindi, Tamil)', async ({ page }) => {
        await openCombo(page, 1, 'English');
        for (const l of ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Marathi']) {
            await expect(page.getByRole('option', { name: l, exact: true })).toBeVisible();
        }
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(30);
    });

    test('HFN-HR-EVT-003 | Event type filter offers All / Gathering / Workshop', async ({ page }) => {
        await openCombo(page, 2, 'Gathering');
        for (const t of ['All', 'Gathering', 'Workshop']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-HR-EVT-004 | Status filter offers Active / All / Archive', async ({ page }) => {
        await openCombo(page, 3, 'Archive');
        for (const t of ['Active', 'All', 'Archive']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-HR-EVT-005 | Distance unit offers KM / MILES', async ({ page }) => {
        await openCombo(page, 0, 'MILES');
        for (const t of ['KM', 'MILES']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-HR-EVT-006 | Filter by language Hindi + SEARCH returns results or empty state', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await searchBtn(page).click();
        await expect(combo(page, 1)).toContainText('Hindi');
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(/nema događaja|no (events|records|results)/i).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-HR-EVT-007 | Status "Archive" lists past events [DEF-HR-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-EVT-2', 'hr Events page lists no events at all ("Nema događaja" = No Events) - neither Active nor Archive, while in-en lists its active events');
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-HR-EVT-008 | City search with suggestion + SEARCH filters by location', async ({ page }) => {
        await page.getByPlaceholder('Pretraži Grad').click();
        await page.getByPlaceholder('Pretraži Grad').pressSequentially('Hyderabad', { delay: 60 });
        await page.locator('li', { hasText: 'Hyderabad, Telangana, India' }).first().click();
        await expect(page.getByPlaceholder('Pretraži Grad')).toHaveValue(/Hyderabad/);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await searchBtn(page).click();
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(/nema događaja|no (events|records|results)/i).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-HR-EVT-009 | CLEAR FILTERS resets all filters to defaults', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 1)).toContainText('All');
        await expect(combo(page, 3)).toContainText('Active');
    });

    test('HFN-HR-EVT-009b | CLEAR FILTERS resets Event Type to "All" [DEF-HR-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-EVT-1', 'After Clear Filters the Event Type dropdown is blank instead of showing "All"');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 2)).toContainText('All', { timeout: 5000 });
    });

    test('HFN-HR-EVT-012 | Filter values are shown in Croatian [DEF-HR-EVT-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-EVT-3', 'The hr Events filters have Croatian labels (Jezik / Kategorija događaja / Status događaja) but ENGLISH values: "All", "Active", "Archive", "Gathering", "Workshop" and English language names ("Hindi", "English", ...)');
        await expect(combo(page, 3)).toBeVisible();
        expect((await combo(page, 3).innerText()).trim(), 'Status filter value').not.toBe('Active');
    });

    test('HFN-HR-EVT-010 | Radius field accepts numbers only', async ({ page }) => {
        const r = page.locator('input[type="number"]').filter({ visible: true }).first();
        await r.fill('');
        await r.pressSequentially('abc');
        await expect(r).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-HR-EVT-011 | VIEW DETAILS opens the event registration page (new tab) [DEF-HR-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-EVT-2', 'hr Events page lists no events at all ("Nema događaja" = No Events) - neither Active nor Archive, while in-en lists its active events');
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        await H.verifyNewTab(page, cards(page).first(), /uepreg\.heartfulness\.org\/event-detail|hileadership\.org|heartfulness\.org/);
        await expect(page).toHaveURL(/\/hr\/events\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
