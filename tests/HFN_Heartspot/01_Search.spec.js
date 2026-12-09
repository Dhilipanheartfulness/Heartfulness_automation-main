// HFN HeartSpots | 01 Search - page, location-access message, place suggestions and search, distance + unit, distance validation, no results.
// The browser location is never used (blocked on the test PCs): every search is a place chosen from the suggestions.
const { expect } = require('@playwright/test');
const S = require('./hs');
const { H, C, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN HeartSpots | 01 Search');
test.use({ actionTimeout: 15000 }); // no browser location: location access is blocked on the test PCs


test.describe('Page, location message and no results', () => {
    test(T('HS-HOME-001'), async ({ page }) => {
        const res = await S.openHome(page, { results: false });
        expect(res.status(), 'HTTP status').toBe(200);
        await expect(page.getByText('QA/STAGING SERVER').first()).toBeVisible();
        await expect(page.getByRole('heading', { level: 1, name: 'Find Certified Trainers or Meditation Centre nearby' }).first()).toBeVisible();
        const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
        expect(t).toContain('What is Heartspots?');
        expect(t).toMatch(/Relax\s*[–-]\s*Meditate\s*[–-]\s*Rejuvenate\s*[–-]\s*Connect/);
        expect(t).toMatch(/locations in over 160 countries/);
        await expect(S.locationBox(page)).toBeVisible();
        expect(await S.unitSelect(page).locator('option').allInnerTexts()).toEqual(['KM', 'MILES']);
        await expect(S.distanceBox(page)).toHaveValue('5');
        await expect(S.slider(page)).toHaveValue('5');
        await expect(S.searchBtn(page)).toBeVisible();
    });

    test(T('HS-HOME-002'), async ({ page }) => {
        await S.openHome(page, { results: false, keepToast: true }); // the suite never allows the browser location
        const note = page.getByText(C.MSG.locationAccess).first();
        await expect(note, 'location access message').toBeVisible({ timeout: 20000 });
        await page.waitForTimeout(2000);
        expect(await S.counts(page), 'no results without a location').toBeNull();
        await page.getByRole('button', { name: 'Close', exact: true }).filter({ visible: true }).first().click();
        await expect(note, 'message closed').toBeHidden({ timeout: 5000 });
    });

    test(T('HS-SRCH-009'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page, { results: false });
        await S.choosePlace(page, C.NO_PLACE.query, C.NO_PLACE.label);
        await S.search(page, searches);
        await expect(page.getByText(C.MSG.noResults).first()).toBeVisible({ timeout: 30000 });
        expect(await S.counts(page), 'no result tabs').toBeNull();
    });
});

test.describe('Place search and unit', () => {

    test(T('HS-SRCH-002'), async ({ page }) => {
        await S.openHome(page, { results: false });
        await S.locationBox(page).pressSequentially('Chennai', { delay: 50 });
        const items = page.locator('button.prediction-item').filter({ visible: true });
        await expect(items.first()).toBeVisible({ timeout: 15000 });
        const all = await items.allInnerTexts();
        expect(all.length, 'suggestions').toBeGreaterThanOrEqual(2);
        expect(all.every((s) => /Chennai/i.test(s)), `all suggestions about Chennai: ${all.join(' | ')}`).toBe(true);
        await items.filter({ hasText: 'Chennai, Tamil Nadu, India' }).first().click();
        await expect(S.locationBox(page)).toHaveValue('Chennai, Tamil Nadu, India');
        await expect(items).toHaveCount(0);
    });

    test(T('HS-SRCH-003'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page, { results: false });
        await S.choosePlace(page, 'Chennai', 'Chennai, Tamil Nadu, India');
        await S.distanceBox(page).fill('50');
        const reqs = await S.search(page, searches);
        const r = reqs.find((x) => x.kind === 'trainers');
        expect(r.lat, 'Chennai latitude').toBeGreaterThan(12.8); expect(r.lat).toBeLessThan(13.3);
        expect(r.lng, 'Chennai longitude').toBeGreaterThan(80.0); expect(r.lng).toBeLessThan(80.4);
        expect(r.distance).toBe('50');
        expect((await S.counts(page)).trainers, 'trainers around Chennai').toBeGreaterThan(0);
        await S.trainersTab(page).click();
        const cards = await S.trainerCards(page);
        expect(cards.length).toBeGreaterThan(0);
        expect(cards.every((c) => c.distance <= 50), `distances <= 50 KM: ${cards.map((c) => c.distance)}`).toBe(true);
        const d = cards.map((c) => c.distance);
        expect(d, 'nearest first').toEqual([...d].sort((a, b) => a - b));
    });

    test(T('HS-SRCH-004'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page, { results: false });
        await S.locationBox(page).fill('Chennai'); // typed, NOT chosen
        await page.keyboard.press('Escape');
        const reqs = await S.search(page, searches, { expectRequest: false });
        const chennai = reqs.filter((x) => x.lat > 12.8 && x.lat < 13.3);
        expect(chennai, 'no search for the typed (not chosen) text').toEqual([]);
    });

    test(T('HS-SRCH-005'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page, { results: false });
        await S.choosePlace(page, 'Chennai', 'Chennai, Tamil Nadu, India');
        await S.distanceBox(page).fill('30');
        await S.unitSelect(page).selectOption('MILES');
        const reqs = await S.search(page, searches);
        expect(reqs.every((x) => x.unit === 'MILES' && x.distance === '30'), JSON.stringify(reqs)).toBe(true);
        await S.trainersTab(page).click();
        const cards = await S.trainerCards(page);
        expect(cards.length, 'trainer cards').toBeGreaterThan(0);
        expect(cards.map((c) => c.unit), 'distances shown in MILES').toEqual(cards.map(() => 'MILES'));
        expect(cards.every((c) => c.distance <= 30), `within 30 miles: ${cards.map((c) => c.distance)}`).toBe(true);
    });

});

test.describe('Distance', () => {
    test(T('HS-SRCH-006'), async ({ page }) => {
        await S.openHome(page, { results: false });
        await S.distanceBox(page).fill('50');
        await expect(S.slider(page)).toHaveValue('50');
        await S.slider(page).fill('80'); // moves the range input
        await expect(S.distanceBox(page)).toHaveValue('80');
    });

    test(T('HS-SRCH-007'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page, { results: false });
        await S.choosePlace(page, 'Chennai', 'Chennai, Tamil Nadu, India');
        await S.distanceBox(page).fill('5000');
        await expect(S.slider(page), 'slider stops at its maximum').toHaveValue('100');
        H.knownDefect(test, ...KD('DEF-HS-DIST-1'));
        const sent = [];
        for (const v of ['0', '-5', '4', '5000']) {
            await S.distanceBox(page).fill(v);
            const reqs = await S.search(page, searches, { expectRequest: false });
            for (const r of reqs) if (Number(r.distance) < 5 || Number(r.distance) > 100) sent.push(`${v} -> distance=${r.distance}`);
        }
        expect([...new Set(sent)], 'searches with a distance outside 5 - 100').toEqual([]);
    });

});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
