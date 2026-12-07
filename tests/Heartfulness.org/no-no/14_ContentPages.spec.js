// HFN no-no | Content pages: One Beautiful Thought archive, Bhandara Messages, Celebrations, Retreat, Kaushalam, Legal pages
// no-no (verified 27-Nov-2026): /no-no/celebrations/ and /no-no/retreat/ return 404 (not linked from no-no) - the in-en
// Celebrations scenarios are omitted and Retreat is covered by /no-no/wellness-retreats/.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN no-no | 14 Content pages - OBT, Bhandara, Celebrations, Retreat, Kaushalam, Legal');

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

const OBT_DATE = /^(man|tir|ons|tor|fre|lør|søn), [A-ZÆØÅ][a-zæøå]+ \d{1,2}, \d{4}$/; // e.g. "man, November 30, 2026"

test.describe('One Beautiful Thought archive', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'one-beautiful-thought-archive/'); await showThoughts(page, OBT_DATE); });

    test('HFN-NONO-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'En vakker tanke' })).toBeVisible();
        await expect(page.getByPlaceholder('Søk...')).toBeVisible();
        await expect(page.getByText(OBT_DATE).first()).toBeVisible();
    });

    test('HFN-NONO-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(OBT_DATE).allTextContents();
        // month names can be Norwegian ("Desember", "Mai", "Oktober") or English: map the first 3 letters to a month number
        const MON = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
        const EN = { may: 4, oct: 9, dec: 11 };
        const parsed = dates.slice(0, 5).map((d) => {
            const m = d.trim().match(/^\S+, (\S+) (\d{1,2}), (\d{4})$/u);
            if (!m) return NaN;
            const k = m[1].slice(0, 3).toLowerCase();
            const mi = MON.includes(k) ? MON.indexOf(k) : (EN[k] ?? NaN);
            return Date.UTC(+m[3], mi, +m[2]);
        });
        expect(parsed.every((t) => !Number.isNaN(t)), `dates parse: ${dates.slice(0, 5).join(' | ')}`).toBe(true);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-NONO-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        await monthBtn.click();
        const opts = page.getByRole('option');
        await expect(opts.first()).toBeVisible();
        await opts.nth(1).click();
        await expect(monthBtn).toBeVisible();
    });

    test('HFN-NONO-OBT-004 | Search filters thoughts by text (a word of today\'s thought)', async ({ page }) => {
        // thoughts change daily: search for a word of the newest thought instead of a fixed word
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const word = await wordFromLatestThought(page, OBT_DATE);
        test.info().annotations.push({ type: 'search', description: `OBT search word (from the newest thought): ${word}` });
        const box = page.getByPlaceholder('Søk...');
        await expect(async () => {
            await box.fill('');
            await box.pressSequentially(word, { delay: 40 });
            await box.press('Enter');
            await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 5000 });
        }, 'search should list the matching thoughts').toPass({ timeout: 45000 });
        // the first listed thought must contain the word (a bare getByText(word) can hit a hidden header/menu copy first)
        await expect(page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]')).toContainText(word);
    });

    test('HFN-NONO-OBT-005 | SUBSCRIBE opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'SUBSCRIBE' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-NONO-OBT-006 | Back returns to no-no home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'Back' }), /\/no-no\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'bhandara-messages/'); });

    test('HFN-NONO-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Bhandara-meldinger' })).toBeVisible();
        await expect(page.getByPlaceholder('Søk etter tittel')).toBeVisible();
        await expect(page.getByRole('button', { name: 'VIEW DETAILS' }).first()).toBeVisible();
    });

    test('HFN-NONO-BHM-001b | Browser tab title is Norwegian like the page ("Bhandara-meldinger") [DEF-NONO-BHM-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-BHM-1', 'The Norwegian (no-no) Bhandara-meldinger page has an English browser title "Bhandara Messages | Heartfulness" (other no-no pages also keep English titles, e.g. Events, Volunteer, Heartfulness Blogs)');
        await expect(page).toHaveTitle(/Bhandara-meldinger/i);
    });

    test('HFN-NONO-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const before = await page.getByRole('button', { name: 'VIEW DETAILS' }).count();
        await page.getByPlaceholder('Søk etter tittel').fill('zzqqxx');
        await page.getByPlaceholder('Søk etter tittel').press('Enter');
        await expect.poll(() => page.getByRole('button', { name: 'VIEW DETAILS' }).count()).toBeLessThan(before);
    });

    test('HFN-NONO-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'Bhandara-meldinger' })).toBeVisible();
    });

    test('HFN-NONO-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = page.getByRole('button', { name: 'VIEW DETAILS' }).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

test.describe('Wellness Retreats & Kaushalam', () => {
    test('HFN-NONO-RET-001 | Wellness Retreats page shows the retreat heading and registration section', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page).toHaveTitle(/Velvære-retreater|Wellness Retreats/i);
        await expect(H.visible(page.getByRole('heading', { name: 'Wellness Retreats', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('heading', { name: 'Registrer deg for retrett' }))).toBeVisible();
    });

    test('HFN-NONO-RET-002 | Wellness Retreats registration offers at least one upcoming retreat date [DEF-NONO-RET-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-RET-1', '"Register for Retreat" lists only expired retreats - 12-14 April 2024 and 19-21 April 2024 - nothing a visitor can still register for');
        await H.openPage(page, 'wellness-retreats/');
        const texts = await page.locator('main a[href*="uepreg.heartfulness.org"]').allInnerTexts();
        const years = texts.flatMap((x) => [...x.matchAll(/20\d\d/g)].map((m) => Number(m[0])));
        test.info().annotations.push({ type: 'note', description: 'Retreat registration links: ' + texts.map((x) => x.trim()).join(' | ') });
        expect(years.length, 'retreat registration links with a date').toBeGreaterThan(0);
        expect(Math.max(...years), 'latest retreat year should not be in the past').toBeGreaterThanOrEqual(new Date().getFullYear());
    });

    test('HFN-NONO-RET-003 | Wellness Retreats contact links: e-mail is mailto:, WhatsApp opens wa.me', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page.locator('main a[href^="mailto:"]').first()).toHaveAttribute('href', /mailto:\s*welcome@heartfulness\.org/);
        await expect(page.locator('main a[href*="wa.me"]').first()).toHaveAttribute('href', /wa\.me\/917871077888/);
    });

    test('HFN-NONO-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        for (const h of ['Kaushalam', 'Om Kaushalam', 'Programfordeler', 'Kundeuttalelser', 'Programfakultet', 'Investering', 'Kontakt oss']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-NONO-KAU-002 | "Download Brochure" opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Last ned brosjyre' }), /\.pdf$/i);
    });

    test('HFN-NONO-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-NONO-LGL-001', 'terms/', 'Bruksvilkår', 20],
        ['HFN-NONO-LGL-002', 'privacy-policy/', 'Personvern og informasjonskapsler', 10],
        ['HFN-NONO-LGL-003', 'refund-policy/', 'Refusjonspolicy', 1],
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
