// HFN in-en | Global footer: Social, Useful Links, Insights, Subscriptions, legal links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 03 Footer - all links');

// [id, link text, expected URL regex, opens new tab?]
// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-FTR-002', 'Facebook', 'facebook.com', /facebook\.com/],
    ['HFN-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

const FOOTER_LINKS = [
    ['HFN-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-FTR-007', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-FTR-008', 'Trainers', /heartspots/, true],
    ['HFN-FTR-009', 'Donate', /contributions\.heartfulness\.org\/in-en/, true],
    ['HFN-FTR-010', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-FTR-011', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-FTR-012', 'Vraj Vaibhav Abhiyan', /vrajvaibhav\.org/, true],
    ['HFN-FTR-013', 'Heartfulness Celebrations', /\/in-en\/celebrations\/?$/, true],
    ['HFN-FTR-014', 'Abhyasi Bulletin', /subscriptions\/abhyasi-bulletin/, true],
    ['HFN-FTR-015', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-FTR-016', 'Daily Reflection', /subscriptions\/daily-reflections/, true],
    ['HFN-FTR-017', 'Whispers', /subscriptions\/whispers/, true],
    ['HFN-FTR-018', 'Terms', /\/in-en\/terms\/?$/, false],
    ['HFN-FTR-019', 'Privacy', /\/in-en\/privacy-policy\/?$/, false],
    ['HFN-FTR-020', 'Refund Policy', /\/in-en\/refund-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-FTR-000 | Footer shows Social, Useful Links, Insights and Subscriptions sections', async ({ page }) => {
        for (const h of ['Social', 'Useful Links', 'Insights', 'Subscriptions']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true }))).toBeVisible();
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

    for (const [id, name, url, newTab] of FOOTER_LINKS) {
        test(`${id} | Footer "${name}" -> ${newTab ? 'new tab' : 'same tab'}`, async ({ page }) => {
            const link = page.locator('footer').getByRole('link', { name, exact: true }).first();
            await H.scrollTo(link);
            if (newTab) {
                await expect(link).toHaveAttribute('target', '_blank');
                await H.verifyNewTab(page, link, url, { force: true });
            } else {
                await H.verifySameTab(page, link, url, { goBack: false });
            }
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
