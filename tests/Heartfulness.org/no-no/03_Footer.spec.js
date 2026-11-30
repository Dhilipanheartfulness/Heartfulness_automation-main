// HFN no-no | Global footer: Social, Useful Links, Insights, Subscriptions, legal links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 03 Footer - all links');

// [id, link text, expected URL regex, opens new tab?]
// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-NONO-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-NONO-FTR-002', 'Facebook', 'facebook.com', /facebook\.com/],
    ['HFN-NONO-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-NONO-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-NONO-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

const FOOTER_LINKS = [
    ['HFN-NONO-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-NONO-FTR-007', 'Kanha', /heartfulness\.org\/kanha/, true],
    // [.., known defect] - the link must stay on the no-no site
    ['HFN-NONO-FTR-008', 'Trenere', /heartfulness\.org\/no-no\/heartspots\/?$/, true],
    ['HFN-NONO-FTR-009', 'Donere', /contributions\.heartfulness\.org\/(?!in-en)/, true, ['DEF-NONO-HDR-1', 'Donate links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Norwegian visitors get the India donation page']],
    ['HFN-NONO-FTR-010', 'Hjertefullhetsforskning', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-NONO-FTR-011', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-NONO-FTR-014', 'Abhyasi Bulletin', /subscriptions\/abhyasi-bulletin/, true],
    ['HFN-NONO-FTR-015', 'En vakker tanke', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-NONO-FTR-016', 'Daglig refleksjon', /subscriptions\/daily-reflections/, true],
    ['HFN-NONO-FTR-017', 'Hvisk', /subscriptions\/whispers/, true],
    ['HFN-NONO-FTR-018', 'Vilkår', /\/no-no\/terms\/?$/, false],
    ['HFN-NONO-FTR-019', 'Privatliv', /\/no-no\/privacy-policy\/?$/, false],
    ['HFN-NONO-FTR-020', 'Refusjonspolicy', /\/no-no\/refund-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-NONO-FTR-000 | Footer shows Social, Useful Links, Insights and Subscriptions sections', async ({ page }) => {
        for (const h of ['Social', 'Nyttige lenker', 'Innsikt', 'Abonnementer']) {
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
