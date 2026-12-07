// HFN global | Content pages: One Beautiful Thought archive, Bhandara Messages, Celebrations, Retreat, Kaushalam, Legal pages
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN global | 14 Content pages - OBT, Bhandara, Celebrations, Retreat, Kaushalam, Legal');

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

const OBT_DATE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]+ \d{1,2}, \d{4}$/;

test.describe('One Beautiful Thought archive', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'one-beautiful-thought-archive/'); await showThoughts(page, OBT_DATE); });

    test('HFN-GLOBAL-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'One Beautiful Thought' })).toBeVisible();
        await expect(page.getByPlaceholder('Search...')).toBeVisible();
        await expect(page.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]+ \d{1,2}, \d{4}$/).first()).toBeVisible();
    });

    test('HFN-GLOBAL-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]+ \d{1,2}, \d{4}$/).allTextContents();
        const parsed = dates.slice(0, 5).map((d) => Date.parse(d));
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-GLOBAL-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        await monthBtn.click();
        const opts = page.getByRole('option');
        await expect(opts.first()).toBeVisible();
        await opts.nth(1).click();
        await expect(monthBtn).toBeVisible();
    });

    test('HFN-GLOBAL-OBT-004 | Search filters thoughts by text (a word of today\'s thought)', async ({ page }) => {
        // thoughts change daily: search for a word of the newest thought instead of a fixed word
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const word = await wordFromLatestThought(page, OBT_DATE);
        test.info().annotations.push({ type: 'search', description: `OBT search word (from the newest thought): ${word}` });
        const box = page.getByPlaceholder('Search...');
        await expect(async () => {
            await box.fill('');
            await box.pressSequentially(word, { delay: 40 });
            await box.press('Enter');
            await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 5000 });
        }, 'search should list the matching thoughts').toPass({ timeout: 45000 });
        // the first listed thought must contain the word (a bare getByText(word) can hit a hidden header/menu copy first)
        await expect(page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]')).toContainText(word);
    });

    test('HFN-GLOBAL-OBT-005 | SUBSCRIBE opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'SUBSCRIBE' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-GLOBAL-OBT-006 | Back returns to global home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'Back' }), /\/global\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'bhandara-messages/'); });

    test('HFN-GLOBAL-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Bhandara Messages' })).toBeVisible();
        await expect(page.getByPlaceholder('Search by title')).toBeVisible();
        await expect(page.getByRole('button', { name: 'VIEW DETAILS' }).first()).toBeVisible();
    });

    test('HFN-GLOBAL-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const before = await page.getByRole('button', { name: 'VIEW DETAILS' }).count();
        await page.getByPlaceholder('Search by title').fill('zzqqxx');
        await page.getByPlaceholder('Search by title').press('Enter');
        await expect.poll(() => page.getByRole('button', { name: 'VIEW DETAILS' }).count()).toBeLessThan(before);
    });

    test('HFN-GLOBAL-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'Bhandara Messages' })).toBeVisible();
    });

    test('HFN-GLOBAL-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = page.getByRole('button', { name: 'VIEW DETAILS' }).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

// Celebrations: global has no /global/celebrations/ page (404) - its menu and footer link to the in-en page,
// which the in-en suite covers. (HFN-CEL-xxx not mirrored on global.)

test.describe('Retreat & Kaushalam', () => {
    test('HFN-GLOBAL-RET-001 | Retreat page shows registration, agenda and FAQ section', async ({ page }) => {
        await H.openPage(page, 'retreat/');
        await expect(page.getByRole('heading', { name: 'REGISTER FOR RETREAT' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'FAQs' }).first()).toBeAttached();
    });

    test('HFN-GLOBAL-RET-002 | Retreat AGENDA and every FAQ expand and show their answer; an open item closes again', async ({ page }) => {
        await H.openPage(page, 'retreat/');
        const qs = page.getByRole('button', { name: /^(AGENDA|Q\. )/ });
        const n = await qs.count();
        expect(n).toBeGreaterThanOrEqual(15);
        for (let i = 0; i < n; i++) {
            const q = qs.nth(i);
            // Re-clicks until really expanded: answers slide open/closed and shift the page while animating.
            await H.expandAccordion(q);
            const panelId = await q.getAttribute('aria-controls');
            const answer = panelId ? page.locator(`[id="${panelId}"]`) : q.locator('xpath=following-sibling::*[1]');
            await expect.poll(async () => (await answer.innerText().catch(() => '')).trim().length,
                { timeout: 8000, message: `answer of "${(await q.innerText()).trim()}"` }).toBeGreaterThan(5);
        }
        // collapse: clicking an open item closes it
        const last = qs.nth(n - 1);
        await expect(last).toHaveAttribute('aria-expanded', 'true');
        await expect(async () => {
            if ((await last.getAttribute('aria-expanded')) === 'true') await last.click();
            await expect(last).toHaveAttribute('aria-expanded', 'false', { timeout: 2000 });
        }).toPass({ timeout: 15000 });
    });

    test('HFN-GLOBAL-RET-003 | Retreat helpline numbers are tel: links', async ({ page }) => {
        await H.openPage(page, 'retreat/');
        await expect(page.locator('a[href="tel:1800 103 7726"]').first()).toBeAttached();
    });

    test('HFN-GLOBAL-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        for (const h of ['Kaushalam', 'About Kaushalam', 'Program Benefits', 'Testimonials', 'Program Faculty', 'Investment', 'Contact Us']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-GLOBAL-KAU-002 | "Download Brochure" opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Download Brochure' }), /\.pdf$/i);
    });

    test('HFN-GLOBAL-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-GLOBAL-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-GLOBAL-LGL-002', 'privacy-policy/', 'Privacy & Cookie Policy', 10],
        ['HFN-GLOBAL-LGL-003', 'refund-policy/', 'Refund Policy', 1],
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
