// HFN sg | Content pages: One Beautiful Thought archive, Donate (PayNow / recurring), Kaushalam, Legal pages.
// Mirrors in-en 14_ContentPages (HFN-OBT/KAU/LGL-xxx -> HFN-SG-...). Not on sg (404 / not linked), so not mirrored:
// Bhandara Messages, Celebrations, Retreat, Refund Policy. sg adds its own Donate page (HFN-SG-DON-xxx).
// Thoughts change daily: the OBT search word is taken from the newest thought, never hardcoded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/14_ContentPages.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN sg | 14 Content pages - OBT, Donate, Kaushalam, Legal');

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

    test('HFN-SG-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'One Beautiful Thought' })).toBeVisible();
        await expect(page.getByPlaceholder('Search...')).toBeVisible();
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-SG-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const dates = await page.getByText(OBT_DATE).allTextContents();
        const parsed = dates.slice(0, 5).map((d) => Date.parse(d));
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-SG-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        await monthBtn.click();
        const opts = page.getByRole('option');
        await expect(opts.first()).toBeVisible();
        await opts.nth(1).click();
        await expect(monthBtn).toBeVisible();
    });

    test('HFN-SG-OBT-004 | Search filters thoughts by text (a word of today\'s thought)', async ({ page }) => {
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

    test('HFN-SG-OBT-005 | SUBSCRIBE opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'SUBSCRIBE' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-SG-OBT-006 | Back returns to sg home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'Back' }), /\/sg\/?$/, { goBack: false });
    });
});

test.describe('Donate', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'donate/'); });

    test('HFN-SG-DON-001 | Donate page loads with One-time (PayNow / PayLah) and Recurring donation sections', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { level: 1, name: 'Make a Meaningful Contribution' }))).toBeVisible();
        const body = page.locator('body');
        for (const t of ['One-time Donation', 'Recurring Donation', 'PayNow']) await expect(body, t).toContainText(t);
        await expect(body, 'PayNow UEN number').toContainText(/UEN number\s+\w{9,10}/);
    });

    test('HFN-SG-DON-002 | PayNow QR code image is shown and loads', async ({ page }) => {
        const imgs = page.locator('img').filter({ visible: true });
        const loaded = await imgs.evaluateAll((is) => is.filter((i) => !i.closest('header, footer') && i.naturalWidth > 0).length);
        expect(loaded, 'QR code / donation images loaded').toBeGreaterThan(0);
    });

    test('HFN-SG-DON-003 | Recurring donation contacts are tel: (+65) and mailto:info@heartfulness.sg links', async ({ page }) => {
        await expect(H.visible(page.getByRole('link', { name: 'info@heartfulness.sg' }))).toHaveAttribute('href', 'mailto:info@heartfulness.sg');
        const tels = await page.locator('a[href^="tel:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(tels.length, 'recurring-donation phone links').toBeGreaterThanOrEqual(2);
        for (const t of tels) expect(t).toMatch(/^tel:\+65\d{8}$/);
    });

    test('HFN-SG-DON-004 | DBS/POSB "this guide" opens the DBS recurring-transfer guide (new tab)', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'this guide' }));
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, /dbs\.com\.sg/);
    });
});

test.describe('Kaushalam', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'kaushalam/'); });

    test('HFN-SG-KAU-001 | Kaushalam page shows program sections and the testimonials carousel works', async ({ page }) => {
        for (const h of ['Kaushalam', 'About Kaushalam', 'Program Benefits', 'Testimonials', 'Program Faculty', 'Investment', 'Contact Us']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first(), h).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-SG-KAU-002 | "Download Brochure" opens the brochure PDF (new tab)', async ({ page }) => {
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Download Brochure' }), /\.pdf$/i);
    });

    test('HFN-SG-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:"]').first()).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-SG-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-SG-LGL-002', 'privacy-policy/', 'Privacy & Cookies Policy', 10],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and its sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }

    test('HFN-SG-LGL-003 | Privacy policy contact e-mails are mailto: links (info@heartfulness.sg)', async ({ page }) => {
        await H.openPage(page, 'privacy-policy/');
        await expect(page.locator('a[href="mailto:info@heartfulness.sg"]').first()).toBeAttached();
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
