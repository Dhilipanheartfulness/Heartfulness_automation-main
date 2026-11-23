// HFN jp | Global footer: 社交 (Social), 役立つリンク (Useful Links), その他活動 (Insights), legal links
// Mirrors tests/Heartfulness.org/in-en/03_Footer.spec.js (IDs: HFN-FTR-xxx -> HFN-JP-FTR-xxx).
// Differences vs in-en (verified on the live jp DOM): the jp footer has no "Subscriptions" section and no
// Vraj Vaibhav Abhiyan / Heartfulness Celebrations / Abhyasi Bulletin / Daily Reflection / Whispers links, so
// HFN-FTR-012/013/014/016/017 are omitted. "One Beautiful Thought" is labelled 日々の思い and sits in 役立つリンク. No Refund Policy link (no /jp/refund-policy/ page).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN jp | 03 Footer - all links');

// Social icons are matched by href (their accessible name includes the icon).
const SOCIAL = [
    ['HFN-JP-FTR-001', 'リンクトイン (LinkedIn)', 'linkedin.com', /linkedin\.com/],
    ['HFN-JP-FTR-002', 'フェイスブック (Facebook)', 'facebook.com', /facebook\.com/],
    ['HFN-JP-FTR-003', 'ツイッター (Twitter / X)', 'twitter.com', /twitter\.com|x\.com/],
    ['HFN-JP-FTR-004', 'インスタグラム (Instagram)', 'instagram.com', /instagram\.com/],
    ['HFN-JP-FTR-005', 'ワッツアップ (Whatsapp)', 'whatsapp.com/channel', /whatsapp\.com/],
];

// [id, link text, English meaning, expected URL regex, opens new tab?]
const FOOTER_LINKS = [
    ['HFN-JP-FTR-006', 'ダジ', 'Daaji', /daaji\.org/, true],
    ['HFN-JP-FTR-007', 'カンハ', 'Kanha', /heartfulness\.org\/kanha/, true],
    ['HFN-JP-FTR-008', 'トレーナー', 'Trainers', /\/jp\/heartspots/, true],
    ['HFN-JP-FTR-009', '寄付する', 'Donate', /\/jp\/donations\/?$/, true],
    ['HFN-JP-FTR-010', 'Heartfulness Research (英語)', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, true],
    ['HFN-JP-FTR-011', 'Heartfulness Magazine (英語)', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-JP-FTR-015', '日々の思い', 'One Beautiful Thought', /subscriptions\/one-beautiful-thought/, true],
    ['HFN-JP-FTR-018', '利用規約', 'Terms', /\/jp\/terms\/?$/, false],
    ['HFN-JP-FTR-019', 'プライバシー', 'Privacy', /\/jp\/privacy-cookie-policy-het\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page);
        await page.locator('footer').first().scrollIntoViewIfNeeded();
    });

    test('HFN-JP-FTR-000 | Footer shows 社交, 役立つリンク and その他活動 sections', async ({ page }) => {
        for (const h of ['社交', '役立つリンク', 'その他活動']) {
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

    test('HFN-JP-FTR-010b | Footer "Heartfulness Research (英語)" points to the production site (not staging) [DEF-JP-HDR-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-HDR-3', '"Heartfulness Research (英語)" (header menu, mobile menu and footer) links to the STAGING server https://awsstaging.heartfulness.org/research');
        const link = page.locator('footer').getByRole('link', { name: 'Heartfulness Research (英語)', exact: true }).first();
        await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?heartfulness\.org\/research/);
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
