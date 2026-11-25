// HFN lv | Global footer: Social, Insights, Useful Links, app badges, legal links (Noteikumi, Privātums)
// lv footer (verified 24-Nov-2026): no Subscriptions column; Donate -> donations.heartfulness.org; Privātums -> /en/privacy-policy/.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 03 Footer - all links');

// [id, link text, expected URL regex, opens new tab?]
// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-LV-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-LV-FTR-002', 'Facebook (Heartfulness Latvija)', 'facebook.com/HeartfulnessLatvija', /facebook\.com/],
    ['HFN-LV-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-LV-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-LV-FTR-005', 'Whatsapp (group chat)', 'whatsapp.com', /whatsapp\.com/],
];

const FOOTER_LINKS = [
    ['HFN-LV-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-LV-FTR-007', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-LV-FTR-008', 'Trainers', /\/lv\/heartspots\/?$/, true],
    ['HFN-LV-FTR-015', 'Daily Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-LV-FTR-009', 'Donate', /donations\.heartfulness\.org|heartfulness\.org/, true],
    ['HFN-LV-FTR-010', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-LV-FTR-011', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-LV-FTR-018', 'Noteikumi', /\/lv\/terms\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-LV-FTR-000 | Footer shows Social, Insights and Useful Links sections', async ({ page }) => {
        for (const h of ['Social', 'Insights', 'Useful Links']) {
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

    test('HFN-LV-FTR-019 | Footer "Privātums" opens a privacy policy page for lv [DEF-LV-FTR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-FTR-1', 'Footer "Privātums" (Privacy) links to the English /en/privacy-policy/ - lv has no privacy page (/lv/privacy-policy/ is 404)');
        const link = page.locator('footer').getByRole('link', { name: 'Privātums', exact: true }).first();
        const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
        expect(href, 'privacy link should stay on the lv site').toMatch(/\/lv\/privacy-policy\/?$/);
    });

    test('HFN-LV-FTR-021 | Footer app badges (Google Play / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('footer a[href*="heartfulness.app.link"]');
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await H.scrollTo(badges.nth(i));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/, { force: true });
        }
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
