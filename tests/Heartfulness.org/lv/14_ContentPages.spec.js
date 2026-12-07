// HFN lv | Content pages: Viena skaista doma (One Beautiful Thought archive), Ziedojumi (donations), Heartfulness centri
// Latvijā (Riga + Valmiera centres), Hatha Joga, Terms of Use.
// lv has no Bhandara Messages / Celebrations / Retreat / Kaushalam / Refund pages; its privacy page is missing (DEF-LV-FTR-1).
// Daily content (the thoughts) is read from the page - never hardcoded. Texts verified 24-Nov-2026.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/lv/14_ContentPages.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN lv | 14 Content pages - OBT, Ziedojumi, Centri, Joga, Legal');

// Latvian thought dates, e.g. "Otr, novembris 24, 2026" / "Pkt., novembris 20, 2026"
const OBT_DATE = /^[a-zāčēģīķļņšūž]{2,5}\.?, [a-zāčēģīķļņšūž]+ \d{1,2}, \d{4}$/iu; // case-insensitive: the site changes capitalisation
const LV_MONTHS = ['janvāris', 'februāris', 'marts', 'aprīlis', 'maijs', 'jūnijs', 'jūlijs', 'augusts', 'septembris', 'oktobris', 'novembris', 'decembris'];
/** "Otr, novembris 24, 2026" -> timestamp */
const parseLvDate = (s) => {
    const m = s.match(/, ([a-zāčēģīķļņšūž]+) (\d{1,2}), (\d{4})$/iu);
    return m ? new Date(Number(m[3]), LV_MONTHS.indexOf(m[1].toLowerCase()), Number(m[2])).getTime() : NaN;
};

/** A search word taken from the newest thought on the page (thoughts change daily): its longest real word. */
async function wordFromLatestThought(page) {
    const date = page.getByText(OBT_DATE).first();
    const card = date.locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]');
    const text = (await card.innerText()).replace((await date.innerText()).trim(), ' ');
    const words = text.split(/[^\p{L}\p{M}]+/u).filter((w) => w.length >= 4);
    expect(words.length, 'the newest thought should contain words to search for').toBeGreaterThan(0);
    return words.sort((a, b) => b.length - a.length)[0];
}

test.describe('One Beautiful Thought archive', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'one-beautiful-thought-archive/'); await showThoughts(page, OBT_DATE); });

    test('HFN-LV-OBT-001 | Archive shows "Viena skaista doma", month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Viena skaista doma' })).toBeVisible();
        await expect(page.getByPlaceholder('Meklēt...')).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(3);
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-LV-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map((d) => parseLvDate(d.trim()));
        expect(parsed.every((t) => !Number.isNaN(t)), `dates parse: ${dates.slice(0, 5).join(' | ')}`).toBe(true);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-LV-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        await expect(async () => {
            if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await monthBtn.click({ timeout: 10000 });
            await expect(page.getByRole('option').first()).toBeVisible({ timeout: 4000 });
        }, 'month list should open').toPass({ timeout: 45000 });
        const opts = page.getByRole('option');
        const target = (await opts.nth(1).innerText()).trim();
        await opts.nth(1).click();
        await expect(monthBtn).toContainText(target);
    });

    test('HFN-LV-OBT-004 | Search filters thoughts by text (a word of today\'s thought)', async ({ page }) => {
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const word = await wordFromLatestThought(page);
        test.info().annotations.push({ type: 'search', description: `OBT search word (from the newest thought): ${word}` });
        const box = page.getByPlaceholder('Meklēt...');
        await expect(async () => {
            await box.fill('');
            await box.pressSequentially(word, { delay: 40 });
            await box.press('Enter');
            await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 5000 });
        }, 'search should list the matching thoughts').toPass({ timeout: 45000 });
        // the first listed thought must contain the word (a bare getByText(word) can hit a hidden header/menu copy first)
        await expect(page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]')).toContainText(word);
    });

    test('HFN-LV-OBT-005 | "Abonēt" (subscribe) opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: /abonēt/i }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-LV-OBT-006 | "Atpakaļ" (back) returns to lv home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: /atpakaļ/i }), /\/lv\/?$/, { goBack: false });
    });
});

test.describe('Ziedojumi (donations)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'ziedojumi/'); });

    test('HFN-LV-DON-001 | Ziedojumi page explains donations and shows the bank details (Heartfulness Institute, IBAN, Swedbank, SWIFT)', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Ziedojumi', exact: true }))).toBeVisible();
        const body = page.locator('main');
        await expect(body).toContainText(/bezpeļņas organizācija/);
        await expect(body).toContainText('Heartfulness Institute');
        await expect(body).toContainText(/LV\d{2}[A-Z]{4}\d{13}/); // IBAN
        await expect(body).toContainText(/Swedbank/);
        await expect(body).toContainText(/SWIFT:\s*HABALV22/);
    });

    test('HFN-LV-DON-002 | The IBAN on the page has a valid checksum', async ({ page }) => {
        const iban = ((await page.locator('main').innerText()).match(/LV\d{2}[A-Z]{4}\d{13}/) || [])[0];
        expect(iban, 'IBAN on the page').toBeTruthy();
        // ISO 13616 mod-97 check: move the first 4 chars to the end, letters -> numbers, remainder must be 1
        const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
        const mod = [...digits].reduce((r, d) => (r * 10 + Number(d)) % 97, 0);
        expect(mod, `IBAN ${iban} checksum`).toBe(1);
    });
});

test.describe('Heartfulness centri Latvijā', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-center/'); });

    test('HFN-LV-CTR-001 | Page shows the Riga and Valmiera centres with their schedule', async ({ page }) => {
        const body = page.locator('main');
        await expect(body).toContainText('Heartfulness centri Latvijā');
        await expect(body).toContainText('Heartfulness centrs Rīgā');
        await expect(body).toContainText('Heartfulness centrs Valmierā');
        await expect(body).toContainText(/Robežu ielā 13/);
        await expect(body).toContainText(/svētdienās\s+pl\.\s*9:00|Katru svētdienu pl\.\s*9:00/);
    });

    test('HFN-LV-CTR-002 | Each centre has a Google Map that loads', async ({ page }) => {
        const maps = page.locator('iframe[src*="google.com/maps/embed"]');
        await expect(maps).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await H.scrollTo(maps.nth(i));
            await expect(maps.nth(i)).toBeVisible();
            const src = await maps.nth(i).getAttribute('src');
            expect(await H.linkStatus(page.request, src), 'map embed should load').toBeLessThan(400);
        }
    });

    test('HFN-LV-CTR-003 | Page title and section names are headings [DEF-LV-CTR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CTR-1', 'Heartfulness centri Latvijā page has no headings at all (no h1/h2): "Heartfulness centri Latvijā", "Heartfulness centrs Rīgā" and "... Valmierā" are plain text - bad for screen readers and search engines');
        await expect(page.getByRole('heading', { name: /Heartfulness centr/ }).first()).toBeAttached({ timeout: 5000 });
    });

    test('HFN-LV-CTR-004 | Valmiera centre Facebook / Instagram / phone are clickable links [DEF-LV-CTR-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CTR-2', 'Valmiera centre contacts ("+371 20035345", "Facebook: Meditācijas centrs Valmierā", "Instagram: meditacija.valmiera") are plain text, not tel: / Facebook / Instagram links');
        await expect(page.locator('main a[href*="facebook.com"], main a[href*="instagram.com"], main a[href^="tel:"]').first()).toBeAttached({ timeout: 5000 });
    });
});

test.describe('Hatha Joga', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-joga/'); });

    test('HFN-LV-JOG-001 | Hatha Joga page shows the class details (place, day/time, price) and the teachers', async ({ page }) => {
        const body = page.locator('main');
        await expect(body).toContainText('Hatha Joga');
        await expect(body).toContainText(/Ūdens ielā 12/);
        await expect(body).toContainText(/otrdienās pl\.\s*17\.30/);
        await expect(body).toContainText(/10 eiro/);
        await expect(body).toContainText(/Hatha jogas pasniedzējas/);
        await expect(page.locator('main img').first()).toBeVisible();
    });

    test('HFN-LV-JOG-002 | Page title is "Hatha Joga" and the teacher (Olena Kutas) of the Tuesday class is named', async ({ page }) => {
        await expect(page).toHaveTitle(/Hatha Joga/);
        await expect(page.locator('main')).toContainText(/Olenas Kutas|Olena Kutas/);
    });
});

test.describe('Legal pages', () => {
    test('HFN-LV-LGL-001 | Terms of Use page loads with heading and numbered sections', async ({ page }) => {
        const resp = await H.openPage(page, 'terms/');
        expect(resp.status()).toBe(200);
        await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible();
        expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(20);
    });

    test('HFN-LV-LGL-002 | Privacy policy page exists on lv (/lv/privacy-policy/) [DEF-LV-FTR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-FTR-1', 'Footer "Privātums" (Privacy) links to the English /en/privacy-policy/ - lv has no privacy page (/lv/privacy-policy/ is 404)');
        expect(await H.linkStatus(page.request, H.BASE_URL + 'privacy-policy/')).toBeLessThan(400);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
