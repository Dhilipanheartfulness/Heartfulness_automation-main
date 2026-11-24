// HFN uk | Events (https://www.heartfulness.uk/events): event list (Eventbrite "Book Now"), location search, date range, Clear.
// Mirrors in-en 12_Events (HFN-EVT-xxx -> HFN-UK-EVT-xxx). Events change daily: everything is read from the page.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/12_Events.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 12 Events - list, Book Now, search, range');

const DATE_RE = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4}) at (\d{2}):(\d{2})/;
const dateHeadings = (page) => page.locator('h2').filter({ hasText: / \d{4} at \d{2}:\d{2}/ });
const bookNow = (page) => page.getByRole('link', { name: 'Book Now' });
/** Event titles (the h2 just before each date h2). */
const titles = (page) => page.locator('h2').evaluateAll((hs) => hs.filter((h, i) => hs[i + 1] && / \d{4} at \d{2}:\d{2}/.test(hs[i + 1].innerText)).map((h) => h.innerText.trim()));

test.describe('Events page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'events'); });

    test('HFN-UK-EVT-001 | Events page shows Location search, date range, Search / Clear and event cards with Book Now', async ({ page }) => {
        await expect(page.locator('input[name="location"]')).toBeVisible();
        for (const b of ['Search', 'Clear']) await expect(page.getByRole('button', { name: b, exact: true }).filter({ visible: true }).first(), b).toBeVisible();
        await expect.poll(() => bookNow(page).count(), { timeout: 30000 }).toBeGreaterThan(0);
        expect(await dateHeadings(page).count(), 'every event shows a date').toBe(await bookNow(page).count());
    });

    test('HFN-UK-EVT-002 | Every "Book Now" opens Eventbrite in a new tab', async ({ page }) => {
        await expect.poll(() => bookNow(page).count(), { timeout: 30000 }).toBeGreaterThan(0);
        const links = await bookNow(page).evaluateAll((as) => as.map((a) => [a.href, a.target]));
        for (const [href, target] of links) {
            expect(href, 'Eventbrite booking link').toMatch(/^https:\/\/www\.eventbrite\.(co\.uk|com)\/e\/[\w-]+-tickets-\d+/);
            expect(target, `${href} opens a new tab`).toBe('_blank');
        }
        await H.verifyNewTab(page, bookNow(page).first(), /eventbrite\./);
        await expect(page).toHaveURL(/heartfulness\.uk\/events/);
    });

    test('HFN-UK-EVT-003 | Listed events are upcoming (dated today or later) [DEF-UK-EVT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-EVT-1', 'Events lists only PAST events: every card is dated between 25 August and 27 September 2026 (checked 23 November 2026) - the listing is not updated and shows events that are over');
        await expect.poll(() => dateHeadings(page).count(), { timeout: 30000 }).toBeGreaterThan(0);
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const dates = (await dateHeadings(page).allInnerTexts()).map((t) => { const m = t.trim().match(DATE_RE); return m ? new Date(`${m[1]} ${m[2]} ${m[3]}`) : null; }).filter(Boolean);
        const past = dates.filter((d) => d < today).length;
        test.info().annotations.push({ type: 'note', description: `${dates.length} events: ${past} in the past; first ${dates[0] && dates[0].toDateString()}` });
        expect(past, `${past} of ${dates.length} listed events are already over`).toBe(0);
    });

    test('HFN-UK-EVT-004 | No test / draft events are published [DEF-UK-EVT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-EVT-2', 'Events shows internal / draft entries to the public: "Heartfulness Internal Event Test" and several "Copy of Free Heartfulness Meditation in Amersham" cards');
        await expect.poll(() => bookNow(page).count(), { timeout: 30000 }).toBeGreaterThan(0);
        const bad = (await titles(page)).filter((t) => /\btest\b|^copy of\b/i.test(t));
        expect([...new Set(bad)], 'test / copy events').toEqual([]);
    });

    test('HFN-UK-EVT-005 | Event dates read naturally (no seconds, e.g. "25 August 2026 at 18:30") [DEF-UK-EVT-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-EVT-4', 'Events: every date is shown with seconds ("25 August 2026 at 23:30:00")');
        await expect.poll(() => dateHeadings(page).count(), { timeout: 30000 }).toBeGreaterThan(0);
        const withSeconds = (await dateHeadings(page).allInnerTexts()).filter((t) => /\d{2}:\d{2}:\d{2}/.test(t));
        test.info().annotations.push({ type: 'note', description: `${withSeconds.length} dates show seconds (e.g. "${withSeconds[0] || '-'}")` });
        expect(withSeconds.length, 'dates shown with seconds').toBe(0);
    });

    test('HFN-UK-EVT-006 | Date range dropdown offers Next 30 / 60 / 90 days [DEF-UK-EVT-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-EVT-3', 'Events: the date-range dropdown placeholder reads "Select a size" (Wix template text) instead of e.g. "Select a range"');
        const select = page.locator('select').first();
        const options = await select.evaluate((s) => [...s.options].map((o) => o.text.trim()));
        const listbox = await page.getByRole('option').allInnerTexts();
        const all = [...options, ...listbox];
        for (const o of ['Next 30 days', 'Next 60 days', 'Next 90 days']) expect(all, o).toContain(o);
        expect(all.join('|'), 'placeholder text').not.toMatch(/size/i);
    });

    test('HFN-UK-EVT-007 | Location search + Search keeps a list or shows an empty state; Clear resets the field', async ({ page }) => {
        const loc = page.locator('input[name="location"]');
        const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
        // Wix ignores typing / clicks until the page has hydrated: retry each action until it takes effect
        await expect(async () => {
            await loc.fill('London');
            await expect(loc).toHaveValue('London', { timeout: 2000 });
            await button('Search').click({ timeout: 10000 });
            await expect.poll(async () => (await bookNow(page).count()) > 0 || (await page.getByText(/no (events|results)/i).count()) > 0, { timeout: 10000 }).toBe(true);
        }, 'Search should keep a list or show an empty state').toPass({ timeout: 60000 });
        await expect(async () => {
            await button('Clear').click({ timeout: 10000 });
            await expect(loc).toHaveValue('', { timeout: 3000 });
        }, 'Clear should empty the location field').toPass({ timeout: 45000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
