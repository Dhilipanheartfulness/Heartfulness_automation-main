// HFN ro | Global footer: Social (LinkedIn, Facebook, Twitter, Instagram, WhatsApp), Linkuri utile (Useful Links), Informații
// (Insights), legal links (verified 27-Nov-2026). Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (HFN-FTR-xxx -> HFN-RO-FTR-xxx).
// Differences vs in-en (verified on the live ro DOM): no YouTube link (HFN-FTR-021 omitted), no "Subscriptions" section and no
// Vraj Vaibhav Abhiyan / Heartfulness Celebrations / Abhyasi Bulletin / Daily Reflection / Whispers links (HFN-FTR-012/013/014/
// 016/017 omitted). "One Beautiful Thought" is labelled Gândul zilei. "Research" is left in English (DEF-RO-HDR-2).
// No Refund Policy link (no /ro/refund-policy/ page).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-RO-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-RO-FTR-002', 'Facebook (heartfulness.ro)', 'facebook.com', /facebook\.com\/heartfulness\.ro/],
    ['HFN-RO-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-RO-FTR-004', 'Instagram (heartfulness.ro)', 'instagram.com', /instagram\.com/],
    ['HFN-RO-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-RO-FTR-006', 'Daaji', 'Daaji', /daaji\.org/, true],
    ['HFN-RO-FTR-007', 'Kanha', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-RO-FTR-008', 'Heartspots', 'Trainers / Heartspots', /\/ro\/heartspots/, true],
    ['HFN-RO-FTR-009', 'Donații', 'Donate', /donations\.heartfulness\.org|contributions\.heartfulness\.org/, true], // lands on the India in-en portal: DEF-RO-HDR-1
    ['HFN-RO-FTR-010', 'Research', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-RO-FTR-011', 'Revista Heartfulness', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-RO-FTR-015', 'Gândul zilei', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-RO-FTR-018', 'Termeni', 'Terms', /\/ro\/terms\/?$/, false],
    ['HFN-RO-FTR-019', 'Confidențialitate', 'Privacy', /\/ro\/privacy-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-RO-FTR-000 | Footer shows Social, Linkuri utile (Useful Links) and Informații (Insights) sections', async ({ page }) => {
        for (const h of ['Social', 'Linkuri utile', 'Informații']) {
            await expect(H.visible(page.locator('footer').getByRole('heading', { name: h, exact: true }))).toBeVisible();
        }
    });

    for (const [id, name, hrefPart, url] of SOCIAL) {
        test(`${id} | Footer social "${name}" opens in a new tab`, async ({ page }) => {
            const link = page.locator(`footer a[href*="${hrefPart}"]`).first();
            await H.scrollTo(link);
            await expect(link).toHaveAttribute('target', '_blank');
            // Icons animate on hover, so force the click (skips the stability wait).
            await H.verifyNewTab(page, link, url, { force: true });
        });
    }

    for (const [id, name, en, url, newTab] of FOOTER_LINKS) {
        test(`${id} | Footer "${name}" (${en}) -> ${newTab ? 'new tab' : 'same tab'}`, async ({ page }) => {
            const link = page.locator('footer').getByRole('link', { name, exact: true }).first();
            await H.scrollTo(link);
            if (newTab) {
                await expect(link).toHaveAttribute('target', '_blank');
                await H.verifyNewTab(page, link, url, { force: true });
            } else {
                await H.verifySameTab(page, link, url, { goBack: false });
                expect(await H.loadStatus(page.request, page.url()), `${en} page should load`).toBeLessThan(400);
            }
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
