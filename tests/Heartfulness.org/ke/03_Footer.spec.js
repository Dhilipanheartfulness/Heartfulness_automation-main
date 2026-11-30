// HFN ke | Global footer: Social, Useful Links, Insights, Subscriptions, legal links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ke | 03 Footer - all links');

// [id, link text, expected URL regex, opens new tab?]
// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-KE-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-KE-FTR-002', 'Facebook (Heartfulness Kenya page)', 'facebook.com/HFNKenya', /facebook\.com/], // href pins the Kenya page; Facebook may redirect to its login wall
    ['HFN-KE-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-KE-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-KE-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

const FOOTER_LINKS = [
    ['HFN-KE-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-KE-FTR-007', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-KE-FTR-008', 'Trainers', /heartfulness\.org\/ke\/heartspots\/?$/, true],
    ['HFN-KE-FTR-009', 'Donate', /contributions\.heartfulness\.org\/(?!in-en)/, true, ['DEF-KE-HDR-1', 'Donate (header + footer) links to the Indian English contributions portal contributions.heartfulness.org/in-en?...&utm_region=IN - Kenyan visitors get the India donation page']],
    ['HFN-KE-FTR-021', 'Daily Thought', /subscriptions\/one-beautiful-thought/, true], // ke-only Useful Links entry
    ['HFN-KE-FTR-010', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-KE-FTR-011', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-KE-FTR-014', 'Abhyasi Bulletin', /subscriptions\/abhyasi-bulletin/, true],
    ['HFN-KE-FTR-015', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-KE-FTR-016', 'Daily Reflection', /subscriptions\/daily-reflections/, true],
    ['HFN-KE-FTR-017', 'Whispers', /subscriptions\/whispers/, true],
    ['HFN-KE-FTR-018', 'Terms', /\/ke\/terms\/?$/, false],
    ['HFN-KE-FTR-019', 'Privacy', /\/ke\/privacy-policy\/?$/, false],
    ['HFN-KE-FTR-020', 'Refund Policy', /\/ke\/refund-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-KE-FTR-000 | Footer shows Social, Useful Links, Insights and Subscriptions sections', async ({ page }) => {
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

    for (const [id, name, url, newTab, defect] of FOOTER_LINKS) {
        test(`${id} | Footer "${name}" -> ${newTab ? 'new tab' : 'same tab'}${defect ? ' [' + defect[0] + ']' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect[0], defect[1]);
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
