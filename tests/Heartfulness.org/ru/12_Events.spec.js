// HFN ru | Events (События): city search, radius, unit, language / type / status filters, Clear Filters, VIEW DETAILS
// Mirrors tests/Heartfulness.org/in-en/12_Events.spec.js (same scenarios, IDs HFN-EVT-xxx -> HFN-RU-EVT-xxx).
// ru (verified 25-Nov-2026): only the heading and intro are Russian - the filters, buttons, labels and cards are the in-en
// ENGLISH texts [DEF-RU-EVT-1]; the listing shows the in-en (mostly Indian) events, which change daily (never hard-coded).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ru/12_Events.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 12 Events - filters, search, view details');

// The search / clear buttons show "SEARCH" / "CLEAR FILTERS" (accessible names SEARCH / FILTER) - English on ru [DEF-RU-EVT-1].
const clearBtn = (page) => page.getByRole('button', { name: 'FILTER', exact: true }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first();
const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' }).filter({ visible: true });
const city = (page) => page.getByPlaceholder('Search the City');
const EMPTY = /нет мероприятий|no (events|records|results)/i;
// Filter comboboxes in order: [0] distance unit, [1] language, [2] event category, [3] event status
const combo = (page, i) => page.getByRole('combobox').filter({ visible: true }).nth(i);

/** Open dropdown i (re-clicks until its options render - the filters hydrate late on a slow connection). */
async function openCombo(page, i, firstOption) {
    await expect(async () => {
        if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await combo(page, i).click();
        await expect(page.getByRole('option', { name: firstOption, exact: true })).toBeVisible({ timeout: 5000 });
    }).toPass({ timeout: 60000 });
}

async function pick(page, i, option) {
    await openCombo(page, i, option);
    await page.getByRole('option', { name: option, exact: true }).click();
}

test.describe('Events page', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'events/');
        // the events app (heading, filters) renders client-side after the header
        await expect(H.visible(page.getByRole('heading', { name: H.L.events, exact: true }))).toBeVisible({ timeout: 30000 });
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(4, { timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    });

    test('HFN-RU-EVT-001 | Page shows heading, intro, filters and event cards', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: H.L.events, exact: true }))).toBeVisible();
        await expect(page.getByText(/Миллионы людей получают пользу/).first()).toBeVisible();
        await expect(city(page)).toBeVisible();
        await expect(searchBtn(page)).toBeVisible();
        await expect(clearBtn(page)).toBeVisible();
        for (const label of ['Language', 'Event Category', 'Event Status']) {
            await expect(page.getByText(label, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
    });

    test('HFN-RU-EVT-001b | Default (Active) listing shows event cards (read from the page - they change daily)', async ({ page }) => {
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        test.info().annotations.push({ type: 'note', description: `Events: ${await cards(page).count()} active event cards` });
    });

    test('HFN-RU-EVT-001c | Filters, buttons and labels are in Russian [DEF-RU-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-EVT-1', 'ru Events page is untranslated except its heading and intro: "Search the City", "SEARCH", "CLEAR FILTERS", "Language", "Event Category", "Event Status", "All", "Active" and "VIEW DETAILS" are English');
        await expect(page.getByText(/^(Language|Event Category|Event Status|CLEAR FILTERS)$/).filter({ visible: true })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-RU-EVT-002 | Language filter lists all languages (incl. English, Hindi, Tamil)', async ({ page }) => {
        await openCombo(page, 1, 'Hindi');
        for (const l of ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Marathi']) {
            await expect(page.getByRole('option', { name: l, exact: true })).toBeVisible();
        }
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(30);
    });

    test('HFN-RU-EVT-003 | Event type filter offers All / Gathering / Workshop', async ({ page }) => {
        await openCombo(page, 2, 'Workshop');
        for (const t of ['All', 'Gathering', 'Workshop']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-RU-EVT-004 | Status filter offers Active / All / Archive', async ({ page }) => {
        await openCombo(page, 3, 'Archive');
        for (const t of ['Active', 'All', 'Archive']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-RU-EVT-005 | Distance unit offers KM / MILES', async ({ page }) => {
        await openCombo(page, 0, 'MILES');
        for (const t of ['KM', 'MILES']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-RU-EVT-006 | Filter by language Hindi + SEARCH returns results or empty state', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await searchBtn(page).click();
        await expect(combo(page, 1)).toContainText('Hindi');
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(EMPTY).filter({ visible: true }).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-RU-EVT-007 | Status "Archive" lists past events', async ({ page }) => {
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-RU-EVT-008 | City search with suggestion + SEARCH filters by location', async ({ page }) => {
        await city(page).click();
        await city(page).pressSequentially('Hyderabad', { delay: 60 });
        const suggestion = page.locator('li', { hasText: 'Hyderabad, Telangana, India' }).first();
        await expect(suggestion).toBeVisible({ timeout: 30000 });
        await suggestion.click();
        await expect(city(page)).toHaveValue(/Hyderabad/);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await searchBtn(page).click();
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(EMPTY).filter({ visible: true }).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-RU-EVT-009 | Clear Filters resets all filters to defaults', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 1)).toContainText('All');
        await expect(combo(page, 3)).toContainText('Active');
    });

    test('HFN-RU-EVT-009b | Clear Filters resets Event Type to "All" [DEF-RU-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-EVT-2', 'After Clear Filters the Event Category dropdown is blank instead of showing "All" (same as in-en DEF-016)');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 2)).toContainText('All', { timeout: 5000 });
    });

    test('HFN-RU-EVT-010 | Radius field accepts numbers only', async ({ page }) => {
        const r = page.locator('input[type="number"]').filter({ visible: true }).first();
        await r.fill('');
        await r.pressSequentially('abc');
        await expect(r).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-RU-EVT-011 | VIEW DETAILS opens the event registration page (new tab)', async ({ page }) => {
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        await H.verifyNewTab(page, cards(page).first(), /uepreg\.heartfulness\.org\/event-detail|hileadership\.org|heartfulness\.org/);
        await expect(page).toHaveURL(/\/ru\/events\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
