// HFN in-tl | Content pages (Telugu): One Beautiful Thought archive, Wellness Retreats, Kaushalam, Legal pages
// Mirrors tests/Heartfulness.org/in-en/14_ContentPages.spec.js (HFN-OBT/BHM/RET/KAU/LGL-xxx -> HFN-TL-...-xxx).
// Not mirrored (no in-tl counterpart):
//   * HFN-BHM-001..004 - there is no Bhandara Messages page on in-tl (/in-tl/bhandara-messages/ is not linked / not crawled).
//   * HFN-CEL-001..009 - /in-tl/celebrations/ returns 404 and no in-tl page links to it.
//   * HFN-RET-002 / HFN-RET-003 - /in-tl/retreat/ returns 404 (not linked); the in-tl equivalent
//     /in-tl/wellness-retreats/ has no AGENDA / FAQ accordions and no helpline numbers. HFN-TL-RET-001 covers it.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN in-tl | 14 Content pages - OBT, Wellness Retreats, Kaushalam, Legal');

// --- One Beautiful Thought: dates render as "శుక్ర, నవంబర్ 20, 2026" ----------------------------------------
const TE_DAYS = 'ఆది|సోమ|మంగళ|బుధ|గురు|శుక్ర|శని'; // Telugu weekday abbreviations
// Telugu months (both spellings of July are in use on the site: జులై / జూలై)
const TE_MONTHS = [['జనవరి'], ['ఫిబ్రవరి'], ['మార్చి', 'మార్చ్'], ['ఏప్రిల్'], ['మే'], ['జూన్'], ['జులై', 'జూలై'], ['ఆగస్టు', 'ఆగస్ట్'],
    ['సెప్టెంబర్', 'సెప్టెంబరు'], ['అక్టోబర్', 'అక్టోబరు'], ['నవంబర్', 'నవంబరు'], ['డిసెంబర్', 'డిసెంబరు']];
const OBT_DATE = new RegExp(`^(${TE_DAYS}), \\S+ \\d{1,2}, \\d{4}$`);
/** "శుక్ర, నవంబర్ 20, 2026" -> timestamp. */
function parseTeDate(s) {
    const m = s.trim().match(/^\S+, (\S+) (\d{1,2}), (\d{4})$/);
    const month = TE_MONTHS.findIndex((names) => names.includes(m[1]));
    expect(month, `Telugu month "${m[1]}"`).toBeGreaterThanOrEqual(0);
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

    test('HFN-TL-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'ఒక అందమైన ఆలోచన' })).toBeVisible();
        await expect(page.getByPlaceholder('వెతకండి...')).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(3);
        await expect(page.getByText(OBT_DATE).first()).toBeVisible();
    });

    test('HFN-TL-OBT-001b | Archive opens with the Telugu thoughts (language filter defaults to తెలుగు) [DEF-TL-OBT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-OBT-1', 'One Beautiful Thought archive on in-tl opens with language "ఆంగ్లం" (English) and English thoughts - Telugu thoughts exist (తెలుగు in the filter) but are not the default; in-hi / in-mr open in their own language');
        await expect(page.getByRole('combobox').filter({ visible: true }).nth(2)).toHaveText('తెలుగు');
    });

    test('HFN-TL-OBT-001c | Language filter offers తెలుగు and shows Telugu thoughts', async ({ page }) => {
        const lang = page.getByRole('combobox').filter({ visible: true }).nth(2);
        await expect(async () => {
            if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await lang.click();
            await expect(page.getByRole('option', { name: 'తెలుగు', exact: true })).toBeVisible({ timeout: 3000 });
        }).toPass({ timeout: 30000 });
        await page.getByRole('option', { name: 'తెలుగు', exact: true }).click();
        await expect(lang).toHaveText('తెలుగు');
        // the newest thought is now Telugu text (content changes daily - only its script is checked)
        const card = page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]');
        await expect.poll(() => card.innerText(), { timeout: 15000 }).toMatch(/[\u0C00-\u0C7F]{4}/);
    });

    test('HFN-TL-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map(parseTeDate);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-TL-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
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

    test('HFN-TL-OBT-004 | Search filters thoughts by text', async ({ page }) => {
        const box = page.getByPlaceholder('వెతకండి...');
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
            await expect(page.getByText('రికార్డులు కనబడలేదు')).toBeVisible({ timeout: 5000 }); // "No records found"
        });
        await expect(page.getByText(OBT_DATE)).toHaveCount(0);
    });

    test('HFN-TL-OBT-005 | చందా పొందండి (SUBSCRIBE) opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'చందా పొందండి' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-TL-OBT-006 | వెనుకకు (Back) returns to in-tl home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'వెనుకకు', exact: true }), /\/in-tl\/?$/, { goBack: false });
    });
});

test.describe('Wellness Retreats & Kaushalam', () => {
    test('HFN-TL-RET-001 | Wellness Retreats page shows the retreat heading and registration section', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page.getByRole('heading', { name: 'హృదయపూర్వకత' })).toBeVisible({ timeout: 30000 });
        await expect(page.getByRole('heading', { name: 'రిట్రీట్ కోసం నమోదు చేసుకోండి' })).toBeVisible(); // Register for the retreat
    });

    test('HFN-TL-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        // Kaushalam, About, Program Benefits, Testimonials, Program Faculty, Investment, Contact Us
        for (const h of ['కౌశలం', 'కౌశలం గురించి', 'కార్యక్రమం ప్రయోజనాలు', 'టెస్టిమోనియల్‌లు', 'ప్రోగ్రామ్ ఫ్యాకల్టీ', 'పెట్టుబడి', 'మమ్మల్ని సంప్రదించండి']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-TL-KAU-002 | "Download Brochure" (Download Brochure) opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Download Brochure' }).first(), /\.pdf$/i);
    });

    test('HFN-TL-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-TL-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-TL-LGL-002', 'privacy-policy/', 'గోప్యత & కుకీ పాలసీ', 10],
        ['HFN-TL-LGL-003', 'refund-policy/', 'రీఫండ్ పాలసీ', 1],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and numbered sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }

    test('HFN-TL-LGL-004 | Terms page (footer "నిబంధనలు") is in Telugu like the other legal pages [DEF-TL-CP-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CP-1', '/in-tl/terms/ is not translated: heading "Terms of Use" and all sections are in English, while /in-tl/privacy-policy/ and /in-tl/refund-policy/ are in Telugu');
        await H.openPage(page, 'terms/');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(/[\u0C00-\u0C7F]/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
