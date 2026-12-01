// HFN ua | Події (Events): city search, radius, unit, language / type / status filters, ОЧИСТИТИ ФІЛЬТРИ, event cards
// Mirrors tests/Heartfulness.org/in-en/12_Events.spec.js (same scenarios, IDs HFN-EVT-xxx -> HFN-UA-EVT-xxx).
// ua (verified 01-Dec-2026): heading, intro, labels (Мова / Категорія події / Статус події), Пошук міста, ПОШУК and ОЧИСТИТИ ФІЛЬТРИ are
// Ukrainian; the dropdown VALUES (All / Active / Archive / Gathering / Workshop and the language names) are English [DEF-UA-EVT-1].
// The ua listing is data-driven and currently empty ("Немає подій" = no events) for Active AND Archive: every scenario reads the
// listing from the page and accepts either event cards or the empty state (never hard-coded).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ua/12_Events.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 12 Events - filters, search, view details');

// The search / clear buttons show "ПОШУК" / "ОЧИСТИТИ ФІЛЬТРИ" (their aria-labels are English: SEARCH / FILTER).
const clearBtn = (page) => page.locator('main button').filter({ hasText: /^\s*очистити фільтри\s*$/i }).filter({ visible: true }).first();
const searchBtn = (page) => page.locator('main button').filter({ hasText: /^\s*пошук\s*$/i }).filter({ visible: true }).first();
const cards = (page) => page.getByRole('button', { name: /VIEW DETAILS|ДЕТАЛІ|ДОКЛАДНІШЕ/i }).filter({ visible: true });
const city = (page) => page.getByPlaceholder('Пошук міста');
const EMPTY = /Немає подій|no (events|records|results)/i;
const emptyState = (page) => page.getByText(EMPTY).filter({ visible: true });
/** Resolves once the listing has settled: event cards or the "Немає подій" empty state. Returns the card count. */
async function listing(page) {
    await expect.poll(async () => (await cards(page).count()) > 0 || (await emptyState(page).count()) > 0, { timeout: 20000, message: 'event cards or "Немає подій"' }).toBe(true);
    return cards(page).count();
}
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

    test('HFN-UA-EVT-001 | Page shows heading, intro, filters and event cards', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: H.L.events, exact: true }))).toBeVisible();
        await expect(page.getByText(/Мільйони людей продовжують користуватися/).first()).toBeVisible(); // "Millions of people continue to benefit..."
        await expect(city(page)).toBeVisible();
        await expect(searchBtn(page)).toBeVisible();
        await expect(clearBtn(page)).toBeVisible();
        for (const label of ['Мова', 'Категорія події', 'Статус події']) {
            await expect(page.getByText(label, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
    });

    test('HFN-UA-EVT-001b | Default (Active) listing shows event cards or "Немає подій" (read from the page - they change daily)', async ({ page }) => {
        const n = await listing(page);
        test.info().annotations.push({ type: 'note', description: n ? `Events: ${n} active event cards` : 'Events: no active events listed ("Немає подій")' });
    });

    test('HFN-UA-EVT-001c | Filter values are in Ukrainian [DEF-UA-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-EVT-1', 'ua Events filters: the labels are Ukrainian but the dropdown values are English - "All", "Active", "Archive", "Gathering", "Workshop" and the language names ("English", "Hindi", ...)');
        await expect(page.getByRole('combobox').filter({ visible: true }).filter({ hasText: /^(All|Active|Archive)$/ })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-UA-EVT-002 | Language filter lists all languages (incl. English, Hindi, Tamil)', async ({ page }) => {
        await openCombo(page, 1, 'Hindi');
        for (const l of ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Marathi']) {
            await expect(page.getByRole('option', { name: l, exact: true })).toBeVisible();
        }
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(30);
    });

    test('HFN-UA-EVT-003 | Event type filter offers All / Gathering / Workshop', async ({ page }) => {
        await openCombo(page, 2, 'Workshop');
        for (const t of ['All', 'Gathering', 'Workshop']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-UA-EVT-004 | Status filter offers Active / All / Archive', async ({ page }) => {
        await openCombo(page, 3, 'Archive');
        for (const t of ['Active', 'All', 'Archive']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-UA-EVT-005 | Distance unit offers KM / MILES', async ({ page }) => {
        await openCombo(page, 0, 'MILES');
        for (const t of ['KM', 'MILES']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-UA-EVT-006 | Filter by language Hindi + ПОШУК returns results or the empty state', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await searchBtn(page).click();
        await expect(combo(page, 1)).toContainText('Hindi');
        await listing(page);
    });

    test('HFN-UA-EVT-007 | Status "Archive" + ПОШУК lists past events (or the empty state)', async ({ page }) => {
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect(combo(page, 3)).toContainText('Archive');
        const n = await listing(page);
        test.info().annotations.push({ type: 'note', description: n ? `Events archive: ${n} cards` : 'Events archive: no past ua events listed ("Немає подій")' });
    });

    test('HFN-UA-EVT-008 | City search with suggestion + ПОШУК filters by location', async ({ page }) => {
        await city(page).click();
        await city(page).pressSequentially('Hyderabad', { delay: 60 });
        const suggestion = page.locator('li', { hasText: 'Hyderabad, Telangana, India' }).first();
        await expect(suggestion).toBeVisible({ timeout: 30000 });
        await suggestion.click();
        await expect(city(page)).toHaveValue(/Hyderabad/);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await searchBtn(page).click();
        await listing(page);
    });

    test('HFN-UA-EVT-009 | ОЧИСТИТИ ФІЛЬТРИ (Clear Filters) resets all filters to defaults', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 1)).toContainText('All');
        await expect(combo(page, 3)).toContainText('Active');
    });

    test('HFN-UA-EVT-009b | ОЧИСТИТИ ФІЛЬТРИ resets Категорія події (Event Category) to "All" [DEF-UA-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-EVT-2', 'After ОЧИСТИТИ ФІЛЬТРИ (Clear Filters) the Категорія події (Event Category) dropdown is blank instead of showing "All" (same as in-en DEF-016)');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 2)).toContainText('All', { timeout: 5000 });
    });

    test('HFN-UA-EVT-010 | Radius field accepts numbers only', async ({ page }) => {
        const r = page.locator('input[type="number"]').filter({ visible: true }).first();
        await r.fill('');
        await r.pressSequentially('abc');
        await expect(r).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-UA-EVT-011 | An event card opens the event registration page (new tab) - when events are listed', async ({ page }) => {
        let n = await listing(page);
        if (!n) { // no active events: try the archive
            await pick(page, 3, 'Archive');
            await searchBtn(page).click();
            n = await listing(page);
        }
        if (!n) {
            test.info().annotations.push({ type: 'note', description: 'Events: no active or archived ua events listed - nothing to open (the listing shows "Немає подій")' });
            await expect(emptyState(page).first()).toBeVisible();
            return;
        }
        await H.verifyNewTab(page, cards(page).first(), /uepreg\.heartfulness\.org\/event-detail|hileadership\.org|heartfulness\.org/);
        await expect(page).toHaveURL(/\/ua\/events\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
