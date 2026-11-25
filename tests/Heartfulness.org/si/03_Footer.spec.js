// HFN si | Global footer: Omrežja (Social, incl. YouTube), Povezave (Useful Links), Spoznaj (Insights), legal links (verified 24-Nov-2026)
// Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (IDs: HFN-FTR-xxx -> HFN-SI-FTR-xxx).
// Differences vs in-en (verified on the live si DOM): the si footer has no "Subscriptions" section and no
// Vraj Vaibhav Abhiyan / Heartfulness Celebrations / Abhyasi Bulletin / Daily Reflection / Whispers links, so
// HFN-FTR-012/013/014/016/017 are omitted. "One Beautiful Thought" is labelled Misel dneva and sits in Povezave. No Refund Policy link (no /si/refund-policy/ page).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-SI-FTR-021', 'Youtube (Heartfulness Slovenija)', 'youtube.com', /youtube\.com/],
    ['HFN-SI-FTR-002', 'Facebook (Heartfulness.Slovenija)', 'facebook.com', /facebook\.com/],
    ['HFN-SI-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-SI-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-SI-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-SI-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-SI-FTR-006', 'Daaji', 'Daaji', /daaji\.org/, true],
    ['HFN-SI-FTR-007', 'Kanha', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-SI-FTR-008', 'Trenerji', 'Trainers', /\/si\/heartspots/, true],
    ['HFN-SI-FTR-009', 'Donacije', 'Donate', /donations\.heartfulness\.org|contributions\.heartfulness\.org/, true], // lands on the India in-en portal: DEF-SI-HDR-1
    ['HFN-SI-FTR-010', 'Heartfulness raziskave', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-SI-FTR-011', 'Heartfulness revija', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-SI-FTR-015', 'Misel dneva', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-SI-FTR-018', 'Pogoji', 'Terms', /\/si\/terms\/?$/, false],
    ['HFN-SI-FTR-019', 'Zasebnost', 'Privacy', /\/si\/privacy-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-SI-FTR-000 | Footer shows Omrežja (Social), Povezave (Useful Links) and Spoznaj (Insights) sections', async ({ page }) => {
        for (const h of ['Omrežja', 'Povezave', 'Spoznaj']) {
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
