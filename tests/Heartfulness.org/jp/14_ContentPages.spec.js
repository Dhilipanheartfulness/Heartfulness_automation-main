// HFN jp | Content pages (Japanese): One Beautiful Thought archive, Bhandara Messages, Wellness Retreats, Kaushalam, Legal pages
// Mirrors tests/Heartfulness.org/in-en/14_ContentPages.spec.js (HFN-OBT/BHM/RET/KAU/LGL-xxx -> HFN-JP-...-xxx).
// Not mirrored (no jp counterpart, verified 20-Nov-2026):
//   * HFN-CEL-001..009 - /jp/celebrations/ returns 404 and no jp page links to it.
//   * HFN-RET-002 / HFN-RET-003 - /jp/retreat/ returns 404 (not linked); the jp equivalent
//     /jp/wellness-retreats/ has no AGENDA / FAQ accordions and no helpline numbers. HFN-JP-RET-001 covers it.
//   * Refund policy - /jp/refund-policy/ returns 404 and the jp footer has no refund link.
// The daily thoughts change every day: dates, search words and thought texts are always read from the page.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN jp | 14 Content pages - OBT, Bhandara, Wellness Retreats, Kaushalam, Legal');

// --- One Beautiful Thought: dates render as "金, 11月 20, 2026" -------------------------------------------
const JA_DAYS = '日|月|火|水|木|金|土'; // Japanese weekday abbreviations
const OBT_DATE = new RegExp(`^(${JA_DAYS}), (1[0-2]|[1-9])月 \\d{1,2}, \\d{4}$`);
/** "金, 11月 20, 2026" -> timestamp. */
function parseJaDate(s) {
    const m = s.trim().match(/^\S+, (\d{1,2})月 (\d{1,2}), (\d{4})$/);
    expect(m, `Japanese OBT date "${s}"`).not.toBeNull();
    return Date.UTC(+m[3], +m[1] - 1, +m[2]);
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

    test('HFN-JP-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: '美しいひとこと' })).toBeVisible();
        await expect(page.getByPlaceholder('検索...')).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true })).toHaveCount(3);
        await expect(page.getByText(OBT_DATE).first()).toBeVisible();
    });

    test('HFN-JP-OBT-001b | Month / year filters default to the current month and year', async ({ page }) => {
        const [month, year] = [page.getByRole('combobox').filter({ visible: true }).nth(0), page.getByRole('combobox').filter({ visible: true }).nth(1)];
        const now = new Date();
        await expect(year).toHaveText(String(now.getFullYear()));
        await expect(month).toHaveText(now.toLocaleString('en-US', { month: 'long' }));
    });

    test('HFN-JP-OBT-001c | Language filter offers Japanese thoughts [DEF-JP-OBT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-OBT-1', 'One Beautiful Thought archive on jp opens in English and its language filter has no Japanese (English, Hindi, Telugu, Malyalam, Kannada, Tamil, Marathi, Bengali) - Japanese visitors get no thought in their language');
        const lang = page.getByRole('combobox').filter({ visible: true }).nth(2);
        await expect(async () => {
            if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await lang.click();
            await expect(page.getByRole('option').first()).toBeVisible({ timeout: 5000 });
        }).toPass({ timeout: 30000 });
        const langs = (await page.getByRole('option').allInnerTexts()).map((t) => t.trim());
        test.info().annotations.push({ type: 'link', description: `OBT languages: ${langs.join(', ')}` });
        await page.keyboard.press('Escape');
        expect(langs.some((l) => /Japanese|日本語/i.test(l)), 'Japanese in the OBT language filter').toBe(true);
    });

    test('HFN-JP-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map(parseJaDate);
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-JP-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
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

    test('HFN-JP-OBT-004 | Search filters thoughts by text', async ({ page }) => {
        const box = page.getByPlaceholder('検索...');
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
            await expect(page.getByText('該当する記録が見つかりません')).toBeVisible({ timeout: 5000 }); // "no records found"
        });
        await expect(page.getByText(OBT_DATE)).toHaveCount(0);
    });

    test('HFN-JP-OBT-005 | 購読する (SUBSCRIBE) opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: '購読する' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-JP-OBT-006 | 戻る (Back) returns to jp home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: '戻る', exact: true }), /\/jp\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    const SEARCH = 'タイトルで検索'; // "Search by title"
    const cards = (page) => page.getByRole('button', { name: 'VIEW DETAILS' });
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'bhandara-messages/');
        await expect(cards(page).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-JP-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'バンダラメッセージ' })).toBeVisible();
        await expect(page.getByPlaceholder(SEARCH)).toBeVisible();
        await expect(page.getByRole('combobox').filter({ visible: true }).first()).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
    });

    test('HFN-JP-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const before = await cards(page).count();
        await page.getByPlaceholder(SEARCH).fill('zzqqxx');
        await page.getByPlaceholder(SEARCH).press('Enter');
        await expect.poll(() => cards(page).count()).toBeLessThan(before);
        await expect(page.getByText(/該当する記録が見つかりません|イベントがありません/).first()).toBeVisible(); // "no records" / "no events"
    });

    test('HFN-JP-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        // years are data (a new year is added every January): expect 4-digit years, the newest not in the future
        const years = (await page.getByRole('option').allInnerTexts()).map((t) => t.trim()).filter((t) => /^\d{4}$/.test(t)).map(Number);
        expect(years.length, 'year options').toBeGreaterThan(0);
        expect(Math.max(...years), 'newest year').toBeLessThanOrEqual(new Date().getFullYear());
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'バンダラメッセージ' })).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
    });

    test('HFN-JP-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = cards(page).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); await page.bringToFront(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

test.describe('Wellness Retreats & Kaushalam', () => {
    test('HFN-JP-RET-001 | Wellness Retreats page shows the retreat heading and registration section', async ({ page }) => {
        await H.openPage(page, 'wellness-retreats/');
        await expect(page.getByRole('heading', { name: 'ウェルネスリトリート' })).toBeVisible({ timeout: 30000 });
        await expect(page.getByRole('heading', { name: 'リトリートに登録する' })).toBeVisible(); // "register for the retreat"
    });

    test('HFN-JP-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        // Kaushalam, About, Program benefits, Testimonials, Faculty, Investment, Contact us
        for (const h of ['カウシャラム', 'カウシャラムについて', 'Program 利点', 'お客様の声', 'プログラムの講師', '投資', 'お問い合わせ']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-JP-KAU-002 | "パンフレットをダウンロード" (Download Brochure) opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'パンフレットをダウンロード' }).first(), /\.pdf$/i);
    });

    test('HFN-JP-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-JP-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-JP-LGL-002', 'privacy-cookie-policy-het/', 'プライバシーとCookieポリシー', 10],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and numbered sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }

    test('HFN-JP-LGL-004 | Terms page (footer "利用規約") is in Japanese like the privacy policy [DEF-JP-CP-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-CP-1', '/jp/terms/ (footer "利用規約") is not translated: heading "Terms of Use" and all sections are in English, while /jp/privacy-cookie-policy-het/ is in Japanese');
        await H.openPage(page, 'terms/');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(/[\u3040-\u30FF\u4E00-\u9FFF]/, { timeout: 3000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
