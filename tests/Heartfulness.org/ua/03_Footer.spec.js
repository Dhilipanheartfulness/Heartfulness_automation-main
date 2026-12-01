// HFN ua | Global footer: Соцмережі (Social - Ukrainian + English channels + app), Корисні посилання (Useful Links), legal links
// Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (IDs: HFN-FTR-xxx -> HFN-UA-FTR-xxx). Verified on the live ua DOM, 01-Dec-2026.
// Differences vs in-en: the social block has Ukrainian channels (YouTube / Facebook / Instagram "(укр)") and the global
// English ones (LinkedIn / Twitter / WhatsApp / YouTube "(англ)"). Useful Links = Дааджі (англ), Канха (англ), Тренери,
// Думка на кожен день (англ) (One Beautiful Thought subscription), Пожертви (Donate). No Insights / Subscriptions sections,
// no Research / Magazine / Vraj Vaibhav / Celebrations / Abhyasi Bulletin / Daily Reflection / Whispers links
// (HFN-FTR-010..014, 016, 017 omitted) and no Refund Policy link (no /ua/refund-policy/ page).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 03 Footer - all links');

// [id, accessible name, href fragment, expected new-tab URL]
const SOCIAL = [
    ['HFN-UA-FTR-021', 'YouTube (укр)', 'youtube.com/@HeartfulnessUkraine1', /youtube\.com\/@HeartfulnessUkraine1/],
    ['HFN-UA-FTR-002', 'Facebook (укр)', 'facebook.com/heartfulnessukraine', /facebook\.com/],
    ['HFN-UA-FTR-004', 'Instagram (укр)', 'instagram.com/heartfulnessmeditation_ukraine', /instagram\.com/],
    ['HFN-UA-FTR-001', 'LinkedIn (англ)', 'linkedin.com/company/heartfulness', /linkedin\.com/],
    ['HFN-UA-FTR-003', 'Twitter (англ)', 'twitter.com/heartfulness', /twitter\.com|x\.com/],
    ['HFN-UA-FTR-005', 'WhatsApp (англ)', 'whatsapp.com/channel', /whatsapp\.com/],
    ['HFN-UA-FTR-022', 'YouTube (англ)', 'youtube.com/@heartfulness', /youtube\.com\/@heartfulness/i],
    ['HFN-UA-FTR-020', 'Heartfulness app (download)', 'heartfulness.app.link', /heartfulness\.app\.link|apps\.apple\.com|play\.google\.com|heartfulness\.org/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-UA-FTR-006', 'Дааджі (англ)', 'Daaji', /daaji\.org/, true],
    ['HFN-UA-FTR-007', 'Канха (англ)', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-UA-FTR-008', 'Тренери', 'Trainers', /\/ua\/heartspots/, true],
    ['HFN-UA-FTR-015', 'Думка на кожен день (англ)', 'One Beautiful Thought subscription', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-UA-FTR-018', 'Терміни', 'Terms', /\/ua\/terms\/?$/, false],
    ['HFN-UA-FTR-019', 'Конфіденційність', 'Privacy', /\/ua\/privacy-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-UA-FTR-000 | Footer shows Соцмережі (Social) and Корисні посилання (Useful Links) sections', async ({ page }) => {
        for (const h of ['Соцмережі', 'Корисні посилання']) {
            await expect(H.visible(page.locator('footer').getByText(h, { exact: true }))).toBeVisible();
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

    test('HFN-UA-FTR-009 | Footer "Пожертви" (Donate) opens a donation page for Ukraine (not the Indian in-en portal) [DEF-UA-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-HDR-1', 'Footer "Пожертви" (Donate) links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Ukrainian visitors get the India donation page in English');
        const link = page.locator('footer').getByRole('link', { name: 'Пожертви', exact: true }).first();
        await H.scrollTo(link);
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, /contributions\.heartfulness\.org\/(?!in-en)|donations\.heartfulness\.org\/(?!$)/, { force: true });
    });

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
