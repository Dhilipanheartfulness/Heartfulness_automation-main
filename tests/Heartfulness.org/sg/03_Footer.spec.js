// HFN sg | Global footer: app badges, Social, Useful Links, Insights, Subscriptions, legal links.
// Mirrors in-en 03_Footer (HFN-FTR-xxx -> HFN-SG-FTR-xxx) with the sg link set (verified 23-Nov-2026).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/03_Footer.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-SG-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-SG-FTR-002', 'Facebook', 'facebook.com', /facebook\.com/],
    ['HFN-SG-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-SG-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-SG-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

// [id, link text, expected URL, opens in a new tab?]
const FOOTER_LINKS = [
    ['HFN-SG-FTR-021', 'Talk to Us', /\/sg\/contact-us\/?$/, true],
    ['HFN-SG-FTR-008', 'Find a Trainer', /\/sg\/heartspots\/?$/, true],
    ['HFN-SG-FTR-022', 'Centers & Timings', /\/sg\/heartspots\/?$/, true],
    ['HFN-SG-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-SG-FTR-009', 'Donate', /\/sg\/donate\/?$/, true],
    ['HFN-SG-FTR-023', 'Upcoming Events', /\/sg\/events\/?$/, true],
    ['HFN-SG-FTR-010', 'Research', /heartfulness\.org\/research/, true],
    ['HFN-SG-FTR-024', 'Initiatives', /\/sg\/heartfulness-initiatives\/?$/, true],
    ['HFN-SG-FTR-011', 'Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-SG-FTR-012', "Daaji's Messages", /daaji\.org/, true], // daaji.org/daaji-messages redirects within daaji.org
    ['HFN-SG-FTR-014', 'Abhyasi Bulletin', /subscriptions\/abhyasi-bulletin/, true],
    ['HFN-SG-FTR-015', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-SG-FTR-016', 'Daily Reflection', /subscriptions\/daily-reflections/, true],
    ['HFN-SG-FTR-017', 'Whispers', /subscriptions\/whispers/, true],
    ['HFN-SG-FTR-018', 'Terms', /\/sg\/terms\/?$/, false],
    ['HFN-SG-FTR-019', 'Privacy', /\/sg\/privacy-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-SG-FTR-000 | Footer shows Social, Useful Links, Insights and Subscriptions sections and the copyright', async ({ page }) => {
        for (const h of ['Social', 'Useful Links', 'Insights', 'Subscriptions']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true }))).toBeVisible();
        }
        await expect(page.locator('footer').first()).toContainText(new RegExp(`© ${new Date().getFullYear()} Heartfulness`));
    });

    test('HFN-SG-FTR-025 | Both app store badges (Play Store / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('footer a[href*="heartfulness.app.link"]');
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await H.scrollTo(badges.nth(i));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/, { force: true });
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
