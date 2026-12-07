// HFN ua | Content pages (Ukrainian): One Beautiful Thought archive, Bhandara Messages, Wellness Retreats, Kaushalam, Legal pages
// Mirrors tests/Heartfulness.org/in-en/14_ContentPages.spec.js (HFN-OBT/BHM/RET/KAU/LGL-xxx -> HFN-UA-...-xxx).
// Not mirrored (no ua counterpart, verified 01-Dec-2026):
//   * HFN-CEL-001..009 - /ua/celebrations/ returns 404 and no ua page links to it.
//   * HFN-RET-002 / HFN-RET-003 - /ua/retreat/ returns 404 (not linked); the ua equivalent
//     /ua/wellness-retreats/ has no AGENDA / FAQ accordions and no helpline numbers. HFN-UA-RET-001 covers it.
//   * Refund policy - /ua/refund-policy/ returns 404 and the ua footer has no refund link.
// The daily thoughts change every day: dates, search words and thought texts are always read from the page.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN ua | 14 Content pages - OBT, Bhandara, Wellness Retreats, Kaushalam, Legal');

// --- One Beautiful Thought: dates render as "Вт, грудень 1, 2026" (weekday abbreviation + Ukrainian month, nominative) ---------
const UA_MONTHS = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
const OBT_DATE = new RegExp(`^[\\u0400-\\u04FF]{2,14}\\.?, (${UA_MONTHS.join('|')}) \\d{1,2}, \\d{4}$`, 'iu');
/** "Вт, грудень 1, 2026" -> timestamp. */
function parseUaDate(s) {
    const m = s.trim().match(/^\S+, (\S+) (\d{1,2}), (\d{4})$/u);
    expect(m, `Ukrainian OBT date "${s}"`).not.toBeNull();
    return Date.UTC(+m[3], UA_MONTHS.indexOf(m[1].toLowerCase()), +m[2]);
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

    test('HFN-UA-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Одна прекрасна думка' })).toBeVisible(); // One Beautiful Thought
        await expect(page.getByPlaceholder('Пошук...')).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(3);
        await expect(page.getByText(OBT_DATE).first()).toBeVisible();
    });

    test('HFN-UA-OBT-001b | Month / year filters default to the current month and year', async ({ page }) => {
        const [month, year] = [page.getByRole('combobox').filter({ visible: true }).nth(0), page.getByRole('combobox').filter({ visible: true }).nth(1)];
        const now = new Date();
        await expect(year).toHaveText(String(now.getFullYear()));
        await expect(month).toHaveText(now.toLocaleString('en-US', { month: 'long' }));
    });

    test('HFN-UA-OBT-001c | Language filter offers Ukrainian thoughts [DEF-UA-OBT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-OBT-1', 'One Beautiful Thought archive (Одна прекрасна думка) on ua opens in English and its language filter has no Ukrainian (English, Hindi, Telugu, Malyalam, Kannada, Tamil, Marathi, Bengali) - Ukrainian visitors get no thought in their language; the month filter is English too ("December")');
        const lang = page.getByRole('combobox').filter({ visible: true }).nth(2);
        await expect(async () => {
            if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await lang.click();
            await expect(page.getByRole('option').first()).toBeVisible({ timeout: 5000 });
        }).toPass({ timeout: 30000 });
        const langs = (await page.getByRole('option').allInnerTexts()).map((t) => t.trim());
        test.info().annotations.push({ type: 'link', description: `OBT languages: ${langs.join(', ')}` });
        await page.keyboard.press('Escape');
        expect(langs.some((l) => /Ukrainian|Українська/i.test(l)), 'Ukrainian in the OBT language filter').toBe(true);
    });

    test('HFN-UA-OBT-001d | Thought dates show proper Ukrainian weekday abbreviations (Пн, Вт, Ср, Чт, Пт, Сб, Нд)', async ({ page }) => {
        const words = [...new Set((await page.getByText(OBT_DATE).allTextContents()).map((d) => d.trim().split(',')[0]))];
        test.info().annotations.push({ type: 'note', description: `OBT weekday words on the page: ${words.join(', ')}` });
        const bad = words.filter((w) => !/^(Пн|Вт|Ср|Чт|Пт|Сб|Нд)\.?$/u.test(w));
        expect(bad, 'weekday words that are not Ukrainian weekday abbreviations').toEqual([]);
    });

    test('HFN-UA-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map(parseUaDate);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-UA-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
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

    test('HFN-UA-OBT-004 | Search filters thoughts by text', async ({ page }) => {
        const box = page.getByPlaceholder('Пошук...');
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
            await expect(page.getByText('Записів не знайдено')).toBeVisible({ timeout: 5000 }); // "no records found"
        });
        await expect(page.getByText(OBT_DATE)).toHaveCount(0);
    });

    test('HFN-UA-OBT-005 | ПІДПИШІТЬСЯ (SUBSCRIBE) opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: /підпишіться/i }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-UA-OBT-006 | Назад (Back) returns to ua home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: /^назад$/i }), /\/ua\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    const SEARCH = 'Пошук за назвою'; // "Search by title"
    const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' });
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'bhandara-messages/');
        await expect(cards(page).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-UA-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Повідомлення з нагоди святкувань', exact: true })).toBeVisible();
        await expect(page.getByPlaceholder(SEARCH)).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true }).first()).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
    });


    test('HFN-UA-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const before = await cards(page).count();
        await page.getByPlaceholder(SEARCH).fill('zzqqxx');
        await page.getByPlaceholder(SEARCH).press('Enter');
        await expect.poll(() => cards(page).count()).toBeLessThan(before);
        await expect(page.getByText(/Записів не знайдено|Немає подій|No (records|events)/i).first()).toBeVisible(); // "no records" / "no events"
    });

    test('HFN-UA-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        // years are data (a new year is added every January): expect 4-digit years, the newest not in the future
        const years = (await page.getByRole('option').allInnerTexts()).map((t) => t.trim()).filter((t) => /^\d{4}$/.test(t)).map(Number);
        expect(years.length, 'year options').toBeGreaterThan(0);
        expect(Math.max(...years), 'newest year').toBeLessThanOrEqual(new Date().getFullYear());
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'Повідомлення з нагоди святкувань', exact: true })).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
    });

    test('HFN-UA-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = cards(page).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); await page.bringToFront(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

test.describe('Wellness Retreats & Kaushalam', () => {
    test('HFN-UA-RET-001 | Wellness Retreats page shows the retreat heading and registration section', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page.getByRole('heading', { name: 'Wellness Retreats' })).toBeVisible({ timeout: 30000 }); // heading is English on ua
        await expect(page.getByRole('heading', { name: 'Зареєструйтесь на Retreat' })).toBeVisible(); // "register for the retreat"
        await expect(page.locator('main a[href^="mailto:welcome@heartfulness.org"]')).toBeAttached();
    });

    test('HFN-UA-RET-002 | Wellness Retreats registration offers at least one upcoming retreat date [DEF-UA-RET-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-RET-1', '"Зареєструйтесь на Retreat" (register for the retreat) lists only expired retreats - 12-14 April 2024 and 19-21 April 2024 - nothing a visitor can still register for');
        await H.openPage(page, 'wellness-retreats/');
        // retreat dates are data: read every registration link and take the latest year mentioned
        const texts = await page.locator('main a[href*="uepreg.heartfulness.org"]').allInnerTexts();
        const years = texts.flatMap((t) => [...t.matchAll(/20\d\d/g)].map((m) => Number(m[0])));
        test.info().annotations.push({ type: 'note', description: `Retreat registration links: ${texts.map((x) => x.trim()).join(' | ')}` });
        expect(years.length, 'retreat registration links with a date').toBeGreaterThan(0);
        expect(Math.max(...years), 'latest retreat year should not be in the past').toBeGreaterThanOrEqual(new Date().getFullYear());
    });

    test('HFN-UA-KAU-001 | Kaushalam page shows program sections and a testimonial (carousel)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        // Kaushalam, About, Program benefits, Testimonials, Faculty, Investment, Contact us
        for (const h of ['Каушалам', 'Про Каушалам', 'Переваги програми', 'Відгуки', 'Викладачі програми', 'Інвестиції', 'Зв\'яжіться з нами']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        await H.loadLazyContent(page);
        // the testimonials carousel holds one slide per testimonial (14 on 25-Nov-2026 - data, not hard-coded)
        expect(await page.locator('button[aria-label^="Go to slide"]').count(), 'testimonial slides').toBeGreaterThan(1);
    });

    test('HFN-UA-KAU-001b | Kaushalam Відгуки (testimonials) carousel has visible navigation controls (arrows / dots) [DEF-UA-KAU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-KAU-1', 'Kaushalam "Відгуки" (testimonials) carousel has 14 slides but no usable navigation: its "Go to slide n" dot buttons are 0 x 0 px (invisible) and it has no Next / Previous arrows (in-en has them) - visitors can only wait for the auto-rotation');
        await H.openPage(page, 'kaushalam/');
        await H.loadLazyContent(page);
        // only the testimonials block (#row_testimonials) - the "Деякі бенефіціари" logo carousel below it has its own arrows
        const controls = page.locator('#row_testimonials').locator('button[aria-label^="Go to slide"], button[aria-label="Next slide"], button[aria-label="Previous slide"], button:has-text("slide")').filter({ visible: true });
        await expect(controls.first()).toBeVisible({ timeout: 5000 });
    });

    test('HFN-UA-KAU-002 | "Завантажити брошуру" (Download Brochure) opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Завантажити брошуру' }).first(), /\.pdf$/i);
    });

    test('HFN-UA-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-UA-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-UA-LGL-002', 'privacy-policy/', 'Privacy & Cookie Policy', 10],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and numbered sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }

    test('HFN-UA-LGL-004 | Terms and Privacy pages (footer "Терміни" / "Конфіденційність") are in Ukrainian [DEF-UA-CP-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CP-1', '/ua/terms/ and /ua/privacy-policy/ (footer "Терміни" / "Конфіденційність") are English only - headings "Terms of Use" / "Privacy & Cookie Policy" and all sections; only the browser title says "(англ)", the footer links do not');
        await H.openPage(page, 'terms/');
        await expect(page.getByRole('heading', { name: /Terms of Use/i })).toHaveCount(0, { timeout: 3000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
