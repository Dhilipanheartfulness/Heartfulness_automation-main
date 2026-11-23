// HFN in-hi | Global footer: सोशल मीडिया (Social), उपयोगी लिंक (Useful Links), परिज्ञान (Insights), legal links
// Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (IDs: HFN-FTR-xxx -> HFN-HI-FTR-xxx).
// Differences vs in-en (verified on the live in-hi DOM): the in-hi footer has no "Subscriptions" section and no
// Vraj Vaibhav Abhiyan / Heartfulness Celebrations / Abhyasi Bulletin / Daily Reflection / Whispers links, so
// HFN-FTR-012/013/014/016/017 are omitted. "One Beautiful Thought" is labelled दैनिक विचार and sits in उपयोगी लिंक.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-hi | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-HI-FTR-001', 'लिंकडिन (LinkedIn)', 'linkedin.com', /linkedin\.com/],
    ['HFN-HI-FTR-002', 'फेसबुक (Facebook)', 'facebook.com', /facebook\.com/],
    ['HFN-HI-FTR-003', 'ट्विटर (Twitter / X)', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-HI-FTR-004', 'इंस्टाग्राम (Instagram)', 'instagram.com', /instagram\.com/],
    ['HFN-HI-FTR-005', 'व्हाट्सएप (Whatsapp)', 'whatsapp.com/channel', /whatsapp\.com/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-HI-FTR-006', 'दाजी', 'Daaji', /daaji\.org/, true],
    ['HFN-HI-FTR-007', 'कान्हा', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-HI-FTR-008', 'प्रशिक्षक', 'Trainers', /\/in-hi\/heartspots/, true],
    ['HFN-HI-FTR-009', 'अनुदान', 'Donate', /contributions\.heartfulness\.org\/in-en/, true],
    ['HFN-HI-FTR-010', 'हार्टफुलनेस शोध', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-HI-FTR-011', 'हार्टफुलनेस पत्रिका', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-HI-FTR-015', 'दैनिक विचार', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-HI-FTR-018', 'नियम', 'Terms', /\/in-hi\/terms\/?$/, false],
    ['HFN-HI-FTR-019', 'गोपनीयता', 'Privacy', /\/in-hi\/privacy-policy\/?$/, false],
    ['HFN-HI-FTR-020', 'भुगतान वापसी की नीति', 'Refund Policy', /\/in-hi\/refund-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-HI-FTR-000 | Footer shows सोशल मीडिया, उपयोगी लिंक and परिज्ञान sections', async ({ page }) => {
        for (const h of ['सोशल मीडिया', 'उपयोगी लिंक', 'परिज्ञान']) {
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
