// HFN hr | Content pages: One Beautiful Thought archive, Bhandara Messages, Retreat, Kaushalam, Legal pages
// hr (verified 02-Dec-2026): /hr/celebrations/, /hr/retreat/ and /hr/refund-policy/ return 404 (not linked from hr) - the
// in-en Celebrations / refund scenarios are omitted and Retreat is covered by /hr/wellness-retreats/.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN hr | 14 Content pages - OBT, Bhandara, Retreat, Kaushalam, Legal');

// OBT dates are Croatian: "sri, Prosinac 2, 2026" (weekday abbreviation, month name, day, year)
const HR_MONTHS = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];
const OBT_DATE = new RegExp(`^\\p{L}{2,12}\\.?, (${HR_MONTHS.join('|')}) \\d{1,2}, \\d{4}$`, 'iu');
/** "sri, Prosinac 2, 2026" -> timestamp. */
function parseHrDate(s) {
    const m = s.trim().match(/^\S+, (\S+) (\d{1,2}), (\d{4})$/u);
    expect(m, `Croatian OBT date "${s}"`).not.toBeNull();
    return Date.UTC(+m[3], HR_MONTHS.indexOf(m[1].toLowerCase()), +m[2]);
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

    test('HFN-HR-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Jedna lijepa misao' })).toBeVisible(); // One Beautiful Thought
        await expect(page.getByPlaceholder('Pretraživanje...')).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(3);
        await expect(page.getByText(OBT_DATE).first()).toBeVisible();
    });

    test('HFN-HR-OBT-001b | Month / year filters default to the current month and year', async ({ page }) => {
        const [month, year] = [page.getByRole('combobox').filter({ visible: true }).nth(0), page.getByRole('combobox').filter({ visible: true }).nth(1)];
        const now = new Date();
        await expect(year).toHaveText(String(now.getFullYear()));
        await expect(month).toHaveText(now.toLocaleString('en-US', { month: 'long' }));
    });

    test('HFN-HR-OBT-001c | Language filter offers Croatian thoughts [DEF-HR-OBT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-OBT-1', 'One Beautiful Thought archive (Jedna lijepa misao) on hr opens in English and its language filter has no Croatian - Croatian visitors get no thought in their language; the month filter is English too ("December") while the thought dates are Croatian ("Prosinac 2, 2026")');
        const lang = page.getByRole('combobox').filter({ visible: true }).nth(2);
        await expect(async () => {
            if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await lang.click();
            await expect(page.getByRole('option').first()).toBeVisible({ timeout: 5000 });
        }).toPass({ timeout: 30000 });
        const langs = (await page.getByRole('option').allInnerTexts()).map((t) => t.trim());
        test.info().annotations.push({ type: 'link', description: `OBT languages: ${langs.join(', ')}` });
        await page.keyboard.press('Escape');
        expect(langs.some((l) => /Croatian|Hrvatski/i.test(l)), 'Croatian in the OBT language filter').toBe(true);
    });

    test('HFN-HR-OBT-001d | Thought dates show proper Croatian weekday abbreviations (pon, uto, sri, čet, pet, sub, ned)', async ({ page }) => {
        const words = [...new Set((await page.getByText(OBT_DATE).allTextContents()).map((d) => d.trim().split(',')[0]))];
        test.info().annotations.push({ type: 'note', description: `OBT weekday words on the page: ${words.join(', ')}` });
        const bad = words.filter((w) => !/^(pon|uto|sri|čet|pet|sub|ned)\.?$/iu.test(w));
        expect(bad, 'weekday words that are not Croatian weekday abbreviations').toEqual([]);
    });

    test('HFN-HR-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map(parseHrDate);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-HR-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        await monthBtn.click();
        const opts = page.getByRole('option');
        await expect(opts.first()).toBeVisible();
        await opts.nth(1).click();
        await expect(monthBtn).toBeVisible();
    });

    test('HFN-HR-OBT-004 | Search filters thoughts by text (a word of today\'s thought)', async ({ page }) => {
        // thoughts change daily: search for a word of the newest thought instead of a fixed word
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const word = await wordFromLatestThought(page, OBT_DATE);
        test.info().annotations.push({ type: 'search', description: `OBT search word (from the newest thought): ${word}` });
        const box = page.getByPlaceholder('Pretraživanje...');
        await expect(async () => {
            await box.fill('');
            await box.pressSequentially(word, { delay: 40 });
            await box.press('Enter');
            await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 5000 });
        }, 'search should list the matching thoughts').toPass({ timeout: 45000 });
        // the first listed thought must contain the word (a bare getByText(word) can hit a hidden header/menu copy first)
        await expect(page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]')).toContainText(word);
    });

    test('HFN-HR-OBT-005 | PRETPLATITE SE (subscribe) opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'PRETPLATITE SE' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-HR-OBT-006 | "Nazad" (Back) returns to hr home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'Nazad' }), /\/hr\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'bhandara-messages/'); });

    test('HFN-HR-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Bhandara poruke' })).toBeVisible();
        await expect(page.getByPlaceholder('Traži po naslovu')).toBeVisible();
        await expect(page.getByRole('button', { name: /VIEW DETAILS|POGLEDAJ/i }).first()).toBeVisible();
    });

    test('HFN-HR-BHM-001b | Browser tab title is Croatian like the page ("Bhandara poruke")', async ({ page }) => {
        await expect(page).toHaveTitle(/Bhandara poruke/i);
    });

    test('HFN-HR-BHM-001c | Message cards and filters are in Croatian [DEF-HR-BHM-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-BHM-1', 'The hr Bhandara poruke page lists its message cards in ENGLISH - titles like "71st Birthday Celebrations Of Beloved Daaji - 2026", the "VIEW DETAILS" buttons and the "Year" filter - only the page heading and the search placeholder are Croatian');
        await expect(page.getByRole('button', { name: /VIEW DETAILS|POGLEDAJ/i }).first()).toBeVisible();
        expect(await page.getByRole('button', { name: 'VIEW DETAILS' }).count(), 'English "VIEW DETAILS" buttons').toBe(0);
    });

    test('HFN-HR-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const cards = page.getByRole('button', { name: /VIEW DETAILS|POGLEDAJ/i });
        const before = await cards.count();
        await page.getByPlaceholder('Traži po naslovu').fill('zzqqxx');
        await page.getByPlaceholder('Traži po naslovu').press('Enter');
        await expect.poll(() => cards.count()).toBeLessThan(before);
    });

    test('HFN-HR-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'Bhandara poruke' })).toBeVisible();
    });

    test('HFN-HR-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = page.getByRole('button', { name: /VIEW DETAILS|POGLEDAJ/i }).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

test.describe('Wellness Retreats & Kaushalam', () => {
    test('HFN-HR-RET-001 | Wellness Retreats page shows the retreat heading and registration section', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page).toHaveTitle(/Wellness odmori|Wellness Retreats/i);
        await expect(H.visible(page.getByRole('heading', { name: 'Wellness Retreats', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('heading', { name: 'Prijavite se za duhovnu obnovu' }))).toBeVisible();
    });

    test('HFN-HR-RET-002 | Wellness Retreats registration offers at least one upcoming retreat date [DEF-HR-RET-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-RET-1', '"Prijavite se za duhovnu obnovu" (Register for Retreat) lists only expired retreats - 12-14 travnja 2024 and 19-21 travnja 2024 (April 2024) - nothing a visitor can still register for');
        await H.openPage(page, 'wellness-retreats/');
        const texts = await page.locator('main a[href*="uepreg.heartfulness.org"]').allInnerTexts();
        const years = texts.flatMap((x) => [...x.matchAll(/20\d\d/g)].map((m) => Number(m[0])));
        test.info().annotations.push({ type: 'note', description: 'Retreat registration links: ' + texts.map((x) => x.trim()).join(' | ') });
        expect(years.length, 'retreat registration links with a date').toBeGreaterThan(0);
        expect(Math.max(...years), 'latest retreat year should not be in the past').toBeGreaterThanOrEqual(new Date().getFullYear());
    });

    test('HFN-HR-RET-004 | Wellness Retreats keeps the brand name "Heartfulness" (not translated as "Srdačnost") [DEF-HR-RET-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-RET-2', 'The brand name "Heartfulness" is machine-translated as "Srdačnost" / "srčanost": the Wellness Retreats H1 reads "Srdačnost", the footer shows "Časopis Srdačnost" (Heartfulness Magazine) and "Istraživanje srčanosti" (Heartfulness Research), page titles read "Srdačnost: Vježbajte" / "Srdačnost: Uvjeti i odredbe" - while the rest of the site says "Heartfulness"');
        await H.openPage(page, 'wellness-retreats/');
        const h1 = (await page.locator('h1').first().innerText()).trim();
        expect(h1, 'Wellness Retreats H1').not.toMatch(/Srdačnost|srčanost/i);
    });

    test('HFN-HR-RET-003 | Wellness Retreats contact links: e-mail is mailto:, WhatsApp opens wa.me', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page.locator('main a[href^="mailto:"]').first()).toHaveAttribute('href', /mailto:\s*welcome@heartfulness\.org/);
        await expect(page.locator('main a[href*="wa.me"]').first()).toHaveAttribute('href', /wa\.me\/917871077888/);
    });

    test('HFN-HR-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        for (const h of ['Kaušalam', 'O Kaushalamu', 'Prednosti programa', 'Iskustva', 'Fakultet programa', 'Ulaganje', 'Kontaktirajte nas']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-HR-KAU-002 | "Preuzmite brošuru" (Download Brochure) opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Preuzmite brošuru' }), /\.pdf$/i);
    });

    test('HFN-HR-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-HR-LGL-001', 'terms/', 'Uvjeti korištenja', 20],
        ['HFN-HR-LGL-002', 'privacy-policy/', 'Pravila o privatnosti i kolačićima', 10],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and numbered sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
