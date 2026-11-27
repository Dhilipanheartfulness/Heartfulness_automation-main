// HFN no-en | Global footer: Social, Useful Links, Insights, Subscriptions, legal links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-en | 03 Footer - all links');

// [id, link text, expected URL regex, opens new tab?]
// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-NOEN-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-NOEN-FTR-002', 'Facebook', 'facebook.com', /facebook\.com/],
    ['HFN-NOEN-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-NOEN-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-NOEN-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

const FOOTER_LINKS = [
    ['HFN-NOEN-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-NOEN-FTR-007', 'Kanha', /heartfulness\.org\/kanha/, true],
    // [.., known defect] - the link must stay on the no-en site
    ['HFN-NOEN-FTR-008', 'Trainers', /heartfulness\.org\/no-en\/heartspots\/?$/, true, ['DEF-NOEN-FTR-1', 'Footer > Useful Links > Trainers opens the US page heartfulness.org/us/heartspots/ instead of the no-en Heartspots page /no-en/heartspots/']],
    ['HFN-NOEN-FTR-009', 'Donate', /contributions\.heartfulness\.org\/(?!in-en)/, true, ['DEF-NOEN-HDR-1', 'Donate links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Norwegian visitors get the India donation page']],
    ['HFN-NOEN-FTR-010', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-NOEN-FTR-011', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-NOEN-FTR-014', 'Abhyasi Bulletin', /subscriptions\/abhyasi-bulletin/, true],
    ['HFN-NOEN-FTR-015', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-NOEN-FTR-016', 'Daily Reflection', /subscriptions\/daily-reflections/, true],
    ['HFN-NOEN-FTR-017', 'Whispers', /subscriptions\/whispers/, true],
    ['HFN-NOEN-FTR-018', 'Terms', /\/no-en\/terms\/?$/, false],
    ['HFN-NOEN-FTR-019', 'Privacy', /\/no-en\/privacy-policy\/?$/, false],
    ['HFN-NOEN-FTR-020', 'Refund Policy', /\/no-en\/refund-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-NOEN-FTR-000 | Footer shows Social, Useful Links, Insights and Subscriptions sections', async ({ page }) => {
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
