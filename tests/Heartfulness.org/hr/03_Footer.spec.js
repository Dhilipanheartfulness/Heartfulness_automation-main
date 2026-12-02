// HFN hr | Global footer: Social, Useful Links, Insights, Subscriptions, legal links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 03 Footer - all links');

// [id, link text, expected URL regex, opens new tab?]
// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-HR-FTR-001', 'LinkedIn', 'linkedin.com', /linkedin\.com/],
    ['HFN-HR-FTR-002', 'Facebook', 'facebook.com', /facebook\.com/],
    ['HFN-HR-FTR-003', 'Twitter / X', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-HR-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-HR-FTR-005', 'Whatsapp', 'whatsapp.com/channel', /whatsapp\.com/],
];

const FOOTER_LINKS = [
    ['HFN-HR-FTR-006', 'Daaji', /daaji\.org/, true],
    ['HFN-HR-FTR-007', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-HR-FTR-021', 'Dnevna misao', /subscriptions\/one-beautiful-thought/, true], // "Daily thought" - hr only
    // [.., known defect] - the link must stay on the hr site
    ['HFN-HR-FTR-008', 'Trenerice', /heartfulness\.org\/hr\/heartspots\/?$/, true],
    ['HFN-HR-FTR-009', 'Donirajte', /contributions\.heartfulness\.org\/(?!in-en)/, true, ['DEF-HR-HDR-1', 'Donate links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Croatian visitors get the India donation page']],
    ['HFN-HR-FTR-010', 'Istraživanje srčanosti', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-HR-FTR-011', 'Časopis Srdačnost', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-HR-FTR-014', 'Abhyasi bilten', /subscriptions\/abhyasi-bulletin/, true],
    ['HFN-HR-FTR-015', 'Jedna lijepa misao', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-HR-FTR-016', 'Dnevno promišljanje', /subscriptions\/daily-reflections/, true],
    ['HFN-HR-FTR-017', 'Šaptaji', /subscriptions\/whispers/, true],
    ['HFN-HR-FTR-018', 'Uvjeti', /\/hr\/terms\/?$/, false],
    ['HFN-HR-FTR-019', 'Privatnost', /\/hr\/privacy-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-HR-FTR-000 | Footer shows Social, Useful Links, Insights and Subscriptions sections', async ({ page }) => {
        for (const h of ['Društvene mreže', 'Korisni linkovi', 'Uvidi', 'Pretplate']) {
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
