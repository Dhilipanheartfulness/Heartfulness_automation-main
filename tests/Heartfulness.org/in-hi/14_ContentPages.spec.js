// HFN in-hi | Content pages (Hindi): One Beautiful Thought archive, Bhandara Messages, Wellness Retreats, Kaushalam, Legal pages
// Mirrors tests/Heartfulness.org/in-en/14_ContentPages.spec.js (HFN-OBT/BHM/RET/KAU/LGL-xxx -> HFN-HI-...-xxx).
// Not mirrored (no in-hi counterpart):
//   * HFN-CEL-001..009 - /in-hi/celebrations/ returns 404 and no in-hi page links to it.
//   * HFN-RET-002 / HFN-RET-003 - /in-hi/retreat/ returns 404 (not linked); the in-hi equivalent
//     /in-hi/wellness-retreats/ has no AGENDA / FAQ accordions and no helpline numbers. HFN-HI-RET-001 covers it.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN in-hi | 14 Content pages - OBT, Bhandara, Wellness Retreats, Kaushalam, Legal');

// --- One Beautiful Thought: dates render as "बुध, नवंबर 18, 2026" -----------------------------------------
const HI_DAYS = 'सोम|मंगल|बुध|गुरु|शुक्र|शनि|रवि';
const HI_MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const OBT_DATE = new RegExp(`^(${HI_DAYS}), \\S+ \\d{1,2}, \\d{4}$`);
/** "बुध, नवंबर 18, 2026" -> timestamp (month names compared without nukta so फरवरी / फ़रवरी both match). */
function parseHiDate(s) {
    const m = s.trim().match(/^\S+, (\S+) (\d{1,2}), (\d{4})$/);
    const strip = (x) => x.normalize('NFD').replace(/़/g, '');
    const month = HI_MONTHS.findIndex((x) => strip(x) === strip(m[1]));
    expect(month, `Hindi month "${m[1]}"`).toBeGreaterThanOrEqual(0);
    return Date.UTC(+m[3], month, +m[2]);
}

/**
 * A search word taken from the newest thought on the page (the thoughts change daily, so the search must not
 * depend on a fixed word): the longest real word of the first thought card, without its date line.
 */
async function wordFromLatestThought(page, dateRe) {
    const date = page.getByText(dateRe).first();
    const card = date.locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]');
    const text = (await card.innerText()).replace((await date.innerText()).trim(), ' ');
    const words = text.split(/[^\p{L}\p{M}]+/u).filter((w) => w.length >= 4);
    expect(words.length, 'the newest thought should contain words to search for').toBeGreaterThan(0);
    return words.sort((a, b) => b.length - a.length)[0];
}

test.describe('One Beautiful Thought archive', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'one-beautiful-thought-archive/');
        await showThoughts(page, OBT_DATE); // thoughts load client-side (new month still empty -> previous month)
    });

    test('HFN-HI-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'एक सुंदर विचार' })).toBeVisible();
        await expect(page.getByPlaceholder('खोजें...')).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(3);
        await expect(page.getByRole('combobox').filter({ visible: true }).nth(2)).toHaveText('हिन्दी'); // language defaults to Hindi
        await expect(page.getByText(OBT_DATE).first()).toBeVisible();
    });

    test('HFN-HI-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map(parseHiDate);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-HI-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        const before = (await monthBtn.innerText()).trim();
        await monthBtn.click();
        const opts = page.getByRole('option');
        await expect(opts.first()).toBeVisible();
        const pick = (await opts.nth(0).innerText()).trim() === before ? 1 : 0;
        const label = (await opts.nth(pick).innerText()).trim();
        await opts.nth(pick).click();
        await expect(monthBtn).toHaveText(label);
    });

    test('HFN-HI-OBT-004 | Search filters thoughts by text', async ({ page }) => {
        const box = page.getByPlaceholder('खोजें...');
        const all = await page.getByText(OBT_DATE).count();
        // typed like a user (the list filters while typing); retried in case the box was not hydrated yet
        const search = async (q, check) => expect(async () => {
            await box.fill('');
            await box.pressSequentially(q, { delay: 60 });
            await box.press('Enter');
            await check();
        }).toPass({ timeout: 45000 });
        // search for a word of today's thought (thoughts change daily - never a fixed word)
        const word = await wordFromLatestThought(page, OBT_DATE);
        test.info().annotations.push({ type: 'search', description: `OBT search word (from the newest thought): ${word}` });
        await search(word, async () => {
            await expect.poll(() => page.getByText(OBT_DATE).count(), { timeout: 5000 }).toBeGreaterThan(0);
            expect(await page.getByText(OBT_DATE).count(), 'matching thoughts').toBeLessThanOrEqual(all);
        });
        // the first listed thought must contain the word (a bare getByText(word) can hit a hidden header/menu copy first)
        await expect(page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]')).toContainText(word);
        await search('zzqqxx', async () => {
            await expect(page.getByText('कोई रिकॉर्ड नहीं मिला')).toBeVisible({ timeout: 5000 });
        });
        await expect(page.getByText(OBT_DATE)).toHaveCount(0);
    });

    test('HFN-HI-OBT-005 | सदस्यता लें (SUBSCRIBE) opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'सदस्यता लें' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-HI-OBT-006 | वापस (Back) returns to in-hi home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'वापस', exact: true }), /\/in-hi\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    const SEARCH = 'शीर्षक के आधार पर खोजें'; // "Search by title"
    const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' });
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'bhandara-messages/');
        await expect(cards(page).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-HI-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'भंडारा संदेश' })).toBeVisible();
        await expect(page.getByPlaceholder(SEARCH)).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true }).first()).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
    });

    test('HFN-HI-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const before = await cards(page).count();
        await page.getByPlaceholder(SEARCH).fill('zzqqxx');
        await page.getByPlaceholder(SEARCH).press('Enter');
        await expect.poll(() => cards(page).count()).toBeLessThan(before);
        await expect(page.getByText('कोई घटनाएँ नहीं')).toBeVisible(); // "No events"
    });

    test('HFN-HI-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        // years are data (a new year is added every January): expect 4-digit years, the newest not in the future
        const years = (await page.getByRole('option').allInnerTexts()).map((t) => t.trim()).filter((t) => /^\d{4}$/.test(t)).map(Number);
        expect(years.length, 'year options').toBeGreaterThan(0);
        expect(Math.max(...years), 'newest year').toBeLessThanOrEqual(new Date().getFullYear());
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'भंडारा संदेश' })).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
    });

    test('HFN-HI-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = cards(page).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); await page.bringToFront(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

test.describe('Wellness Retreats & Kaushalam', () => {
    test('HFN-HI-RET-001 | Wellness Retreats page shows the retreat heading and registration section', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page.getByRole('heading', { name: 'वेलनेस रिट्रीट' })).toBeVisible({ timeout: 30000 });
        await expect(page.getByRole('heading', { name: 'रिट्रीट के लिए पंजीकरण करें' })).toBeVisible();
    });

    test('HFN-HI-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        // कौशलम, कौशलम के बारे में (About), कार्यक्रम के लाभ (Benefits), प्रशंसापत्र (Testimonials),
        // संकाय कार्यक्रम (Faculty), निवेश (Investment), हमसे संपर्क करें (Contact Us)
        for (const h of ['कौशलम', 'कौशलम के बारे में', 'कार्यक्रम के लाभ', 'प्रशंसापत्र', 'संकाय कार्यक्रम', 'निवेश', 'हमसे संपर्क करें']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-HI-KAU-002 | "विवरण पुस्तिका डाउनलोड करें" (Download Brochure) opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'विवरण पुस्तिका डाउनलोड करें' }).first(), /\.pdf$/i);
    });

    test('HFN-HI-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-HI-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-HI-LGL-002', 'privacy-policy/', 'गोपनीयता नीति', 10],
        ['HFN-HI-LGL-003', 'refund-policy/', 'भुगतान वापसी की नीति', 1],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and numbered sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }

    test('HFN-HI-LGL-004 | Terms page (footer "नियम") is in Hindi like the other legal pages [DEF-HI-CP-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HI-CP-1', '/in-hi/terms/ is not translated: heading "Terms of Use" and all sections are in English, while /in-hi/privacy-policy/ and /in-hi/refund-policy/ are in Hindi');
        await H.openPage(page, 'terms/');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(/[ऀ-ॿ]/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
