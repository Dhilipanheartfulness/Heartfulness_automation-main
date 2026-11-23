// HFN jp | Events (イベント): city search, radius, unit, language / type / status filters, Clear Filters, VIEW DETAILS
// Mirrors tests/Heartfulness.org/in-en/12_Events.spec.js (same scenarios, IDs HFN-EVT-xxx -> HFN-JP-EVT-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/jp/12_Events.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN jp | 12 Events - filters, search, view details');

// Visible texts are Japanese ("検索" / "フィルターをクリア") but the accessible names are still SEARCH / FILTER.
const clearBtn = (page) => page.getByRole('button', { name: 'FILTER', exact: true }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first();
const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' }).filter({ visible: true });
const city = (page) => page.getByPlaceholder('市区町村を検索');
// Empty state on jp: "イベントがありません" (no events)
const EMPTY = /イベントがありません|イベントはありません|no (events|records|results)/i;
// Filter comboboxes in order: [0] distance unit, [1] language (言語), [2] event type (イベントカテゴリー), [3] status (イベントのステータス)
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

    test('HFN-JP-EVT-001 | Page shows heading, filters and event cards', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: H.L.events, exact: true }))).toBeVisible();
        await expect(city(page)).toBeVisible();
        await expect(searchBtn(page)).toBeVisible();
        await expect(searchBtn(page)).toHaveText('検索');
        await expect(clearBtn(page)).toBeVisible();
        await expect(clearBtn(page)).toHaveText('フィルターをクリア');
        for (const label of ['言語', 'イベントカテゴリー', 'イベントのステータス']) {
            await expect(page.getByText(label, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
    });

    test('HFN-JP-EVT-001b | Default (Active) listing shows event cards [DEF-JP-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-EVT-1', 'jp Events page lists no active events ("イベントがありません"): it queries websites=heartfulness_jp (0 results) while in-en lists 14 active events');
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-JP-EVT-002 | Language filter lists all languages (incl. English, Hindi, Tamil)', async ({ page }) => {
        await openCombo(page, 1, 'Hindi');
        for (const l of ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Marathi']) {
            await expect(page.getByRole('option', { name: l, exact: true })).toBeVisible();
        }
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(30);
    });

    test('HFN-JP-EVT-003 | Event type filter offers All / Gathering / Workshop', async ({ page }) => {
        await openCombo(page, 2, 'Workshop');
        for (const t of ['All', 'Gathering', 'Workshop']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-JP-EVT-004 | Status filter offers Active / All / Archive', async ({ page }) => {
        await openCombo(page, 3, 'Archive');
        for (const t of ['Active', 'All', 'Archive']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-JP-EVT-005 | Distance unit offers KM / MILES', async ({ page }) => {
        await openCombo(page, 0, 'MILES');
        for (const t of ['KM', 'MILES']) await expect(page.getByRole('option', { name: t, exact: true })).toBeVisible();
    });

    test('HFN-JP-EVT-006 | Filter by language Hindi + SEARCH returns results or empty state', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await searchBtn(page).click();
        await expect(combo(page, 1)).toContainText('Hindi');
        await expect.poll(async () => (await cards(page).count()) > 0 || (await page.getByText(EMPTY).filter({ visible: true }).count()) > 0, { timeout: 20000 }).toBe(true);
    });

    test('HFN-JP-EVT-007 | Status "Archive" lists past events', async ({ page }) => {
        await pick(page, 3, 'Archive');
        await searchBtn(page).click();
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
    });

    test('HFN-JP-EVT-008 | City search with suggestion + SEARCH filters by location', async ({ page }) => {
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

    test('HFN-JP-EVT-009 | Clear Filters resets all filters to defaults', async ({ page }) => {
        await pick(page, 1, 'Hindi');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 1)).toContainText('All');
        await expect(combo(page, 3)).toContainText('Active');
    });

    test('HFN-JP-EVT-009b | Clear Filters resets Event Type to "All" [DEF-JP-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-EVT-2', 'After Clear Filters the Event Type (イベントカテゴリー) dropdown is blank instead of showing "All" (same as in-en DEF-016)');
        await pick(page, 2, 'Workshop');
        await clearBtn(page).click();
        await expect(combo(page, 2)).toContainText('All', { timeout: 5000 });
    });

    test('HFN-JP-EVT-010 | Radius field accepts numbers only', async ({ page }) => {
        const r = page.locator('input[type="number"]').filter({ visible: true }).first();
        await r.fill('');
        await r.pressSequentially('abc');
        await expect(r).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-JP-EVT-011 | VIEW DETAILS of every listed event leads to a working event page [DEF-JP-EVT-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-EVT-3', 'Events (Archive): every "VIEW DETAILS" links to /jp/events/detail?eid=... in the same tab, which is a "Page Not Found" (404) page');
        // jp may have no active events (DEF-JP-EVT-1): use the Archive listing so cards are available.
        if (!(await cards(page).count())) {
            await pick(page, 3, 'Archive');
            await searchBtn(page).click();
        }
        await expect.poll(() => cards(page).count(), { timeout: 20000 }).toBeGreaterThan(0);
        // the cards change over time: read every card's link from the page and check that it loads
        const hrefs = await cards(page).evaluateAll((bs) => bs.map((b) => (b.closest('a') || {}).href || ''));
        test.info().annotations.push({ type: 'link', description: `VIEW DETAILS links: ${hrefs.join(' | ')}` });
        const broken = [];
        for (const href of hrefs) {
            if (!href) { broken.push('(card without link)'); continue; }
            const status = await H.loadStatus(page.request, href);
            if (status >= 400) broken.push(`${href} -> HTTP ${status}`);
        }
        expect(broken, 'VIEW DETAILS pages that do not load').toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
