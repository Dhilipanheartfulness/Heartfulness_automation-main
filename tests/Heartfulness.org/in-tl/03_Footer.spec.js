// HFN in-tl | Global footer: సామాజిక మాధ్యమాలు (Social), ఉపయోగకర లింకులు (Useful Links), లోతుగా శోధించండి (Insights), legal links
// Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (IDs: HFN-FTR-xxx -> HFN-TL-FTR-xxx).
// Differences vs in-en (verified on the live in-tl DOM): the in-tl footer has no "Subscriptions" section and no
// Vraj Vaibhav Abhiyan / Heartfulness Celebrations / Abhyasi Bulletin / Daily Reflection / Whispers links, so
// HFN-FTR-012/013/014/016/017 are omitted. "One Beautiful Thought" is labelled రోజువారీ ఆలోచన and sits in ఉపయోగకర లింకులు.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-tl | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-TL-FTR-001', 'లింక్డ్ఇన్ (LinkedIn)', 'linkedin.com', /linkedin\.com/],
    ['HFN-TL-FTR-002', 'ఫేస్బుక్ (Facebook)', 'facebook.com', /facebook\.com/],
    ['HFN-TL-FTR-003', 'ట్విట్టర్ (Twitter / X)', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-TL-FTR-004', 'ఇన్స్టాగ్రామ్ (Instagram)', 'instagram.com', /instagram\.com/],
    ['HFN-TL-FTR-005', 'వాట్సాప్ (Whatsapp)', 'whatsapp.com/channel', /whatsapp\.com/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-TL-FTR-006', 'దాజీ', 'Daaji', /daaji\.org/, true],
    ['HFN-TL-FTR-007', 'కన్హా', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-TL-FTR-008', 'శిక్షకులు', 'Trainers', /\/in-tl\/heartspots/, true],
    ['HFN-TL-FTR-009', 'ఆర్ధిక సహకారం', 'Donate', /contributions\.heartfulness\.org\/in-en/, true],
    ['HFN-TL-FTR-010', 'హార్ట్‌ఫుల్‌నెస్ రీసెర్చ్', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-TL-FTR-011', 'హార్ట్‌ఫుల్‌నెస్ మ్యాగజైన్', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-TL-FTR-015', 'రోజువారీ ఆలోచన', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-TL-FTR-018', 'నిబంధనలు', 'Terms', /\/in-tl\/terms\/?$/, false],
    ['HFN-TL-FTR-019', 'గోప్యత', 'Privacy', /\/in-tl\/privacy-policy\/?$/, false],
    ['HFN-TL-FTR-020', 'వాపసు విధానం', 'Refund Policy', /\/in-tl\/refund-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-TL-FTR-000 | Footer shows సామాజిక మాధ్యమాలు, ఉపయోగకర లింకులు and లోతుగా శోధించండి sections', async ({ page }) => {
        for (const h of ['సామాజిక మాధ్యమాలు', 'ఉపయోగకర లింకులు', 'లోతుగా శోధించండి']) {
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
