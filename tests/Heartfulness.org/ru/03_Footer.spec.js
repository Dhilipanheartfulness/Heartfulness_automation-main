// HFN ru | Global footer: Подписаться (Social: Telegram, ВКонтакте + app), Полезные ссылки (Useful Links), Материалы (Insights),
// legal links (verified 25-Nov-2026). Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (IDs: HFN-FTR-xxx -> HFN-RU-FTR-xxx).
// Differences vs in-en (verified on the live ru DOM): the social block has only Telegram (Heartfulness Institute Moscow) and
// ВКонтакте (no LinkedIn / Facebook / Twitter / Instagram / WhatsApp / YouTube), so HFN-FTR-001..005 are replaced by
// HFN-RU-FTR-022/023. No "Subscriptions" section and no Vraj Vaibhav Abhiyan / Heartfulness Celebrations / Abhyasi Bulletin /
// Daily Reflection / Whispers links (HFN-FTR-012/013/014/016/017 omitted). "One Beautiful Thought" is labelled
// Ежедневное Послание and sits in Полезные ссылки. No Refund Policy link (no /ru/refund-policy/ page).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-RU-FTR-022', 'Telegram (Heartfulness Institute Moscow)', 't.me/', /t\.me\/HeartfulnessInstituteMoscow/],
    ['HFN-RU-FTR-023', 'ВКонтакте (heartfulnessinstitute)', 'vk.com/', /vk\.(com|ru)\/heartfulnessinstitute/],
    ['HFN-RU-FTR-020', 'Heartfulness app (download)', 'heartfulness.app.link', /heartfulness\.app\.link|apps\.apple\.com|play\.google\.com|heartfulness\.org/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-RU-FTR-006', 'Дааджи', 'Daaji', /daaji\.org/, true],
    ['HFN-RU-FTR-007', 'Канха', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-RU-FTR-008', 'Тренеры', 'Trainers', /\/ru\/heartspots/, true],
    ['HFN-RU-FTR-009', 'Поддержать', 'Donate', /donations\.heartfulness\.org|contributions\.heartfulness\.org/, true], // lands on the India in-en portal: DEF-RU-HDR-1
    ['HFN-RU-FTR-010', 'Исследования Heartfulness', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-RU-FTR-011', 'Журнал Heartfulness', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-RU-FTR-015', 'Ежедневное Послание', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-RU-FTR-018', 'Условия', 'Terms', /\/ru\/terms\/?$/, false],
    ['HFN-RU-FTR-019', 'Конфиденциальность', 'Privacy', /\/ru\/privacy-policy\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-RU-FTR-000 | Footer shows Подписаться (Social), Полезные ссылки (Useful Links) and Материалы (Insights) sections', async ({ page }) => {
        for (const h of ['Подписаться', 'Полезные ссылки', 'Материалы']) {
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
