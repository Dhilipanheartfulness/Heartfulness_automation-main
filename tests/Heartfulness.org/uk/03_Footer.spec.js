// HFN uk | Footer of https://www.heartfulness.uk/: logo, app badges, Social, Useful Links, Inspirations, charity details,
// Terms / Privacy / Policies. Mirrors in-en 03_Footer (HFN-FTR-xxx -> HFN-UK-FTR-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/03_Footer.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 03 Footer - all links');

const footer = (page) => page.locator('footer').first();

const SOCIAL = [
    ['HFN-UK-FTR-002', 'Facebook', 'facebook.com', /facebook\.com/],
    ['HFN-UK-FTR-004', 'Instagram', 'instagram.com', /instagram\.com/],
    ['HFN-UK-FTR-003', 'X (Twitter)', 'twitter.com', /twitter\.com|x\.com/],
];

// [id, link text, expected URL, new tab?, known defect]
const LINKS = [
    ['HFN-UK-FTR-021', 'Contact Us', /heartfulness\.uk\/connect-with-us\/?$/, false],
    ['HFN-UK-FTR-022', 'Real life experiences', /heartfulness/, true, ['DEF-UK-FTR-1', 'Footer "Real life experiences" links to https://heartfulness.org/uk/heartfulness-blogs/, which silently redirects to the uk HOME page instead of the experiences / blog page (the uk blog is /blog)']],
    ['HFN-UK-FTR-024', 'Heartfulness Initiatives', /heartfulness/, true, ['DEF-UK-HDR-1', 'Footer "Heartfulness Initiatives" -> https://heartfulness.org/uk/heartfulness-initiatives/ -> https://www.heartfulness.uk/heartfulness-initiatives, a 404 page']],
    ['HFN-UK-FTR-011', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/, true],
    ['HFN-UK-FTR-018', 'Terms', /heartfulness\.uk\/terms\/?$/, false],
    ['HFN-UK-FTR-019', 'Privacy', /heartfulness\.uk\/privacy-policy\/?$/, false],
    ['HFN-UK-FTR-020', 'Policies', /heartfulness\.uk\/policies\/?$/, false],
];

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await footer(page).scrollIntoViewIfNeeded(); });

    test('HFN-UK-FTR-000 | Footer shows Social, Useful Links, Inspirations, the free-practice note, charity details and copyright', async ({ page }) => {
        const f = footer(page);
        for (const t of ['Social', 'Useful Links', 'Inspirations']) await expect(f.getByText(t, { exact: true }).first(), t).toBeVisible();
        await expect(f).toContainText(/no charges for the Heartfulness practice/i);
        await expect(f).toContainText(/Charity Registration No:?\s*\d+/i);
        await expect(f).toContainText(/Company No:?\s*\d+/i);
        await expect(f).toContainText(new RegExp(`© ${new Date().getFullYear()} Heartfulness`));
    });

    test('HFN-UK-FTR-001 | Footer logo returns to the uk home', async ({ page }) => {
        await H.openPage(page, 'faq');
        const logo = footer(page).locator('a').filter({ has: page.locator('img') }).first();
        await H.scrollTo(logo);
        await logo.click();
        await expect(page).toHaveURL(/heartfulness\.uk\/?$/);
    });

    test('HFN-UK-FTR-025 | Both app store badges open the Heartfulness app link (new tab)', async ({ page }) => {
        const badges = footer(page).locator('a[href*="heartfulness.app.link"]');
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await H.scrollTo(badges.nth(i));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/, { force: true });
        }
    });

    for (const [id, name, hrefPart, url] of SOCIAL) {
        test(`${id} | Footer social "${name}" opens in a new tab`, async ({ page }) => {
            const link = footer(page).locator(`a[href*="${hrefPart}"]`).filter({ visible: true }).first();
            await H.scrollTo(link);
            await expect(link).toHaveAttribute('target', '_blank');
            await H.verifyNewTab(page, link, url, { force: true });
        });
    }

    for (const [id, name, url, newTab, defect] of LINKS) {
        test(`${id} | Footer "${name}" -> ${newTab ? 'new tab' : 'same tab'}, page loads${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, ...defect);
            const link = footer(page).getByRole('link', { name, exact: true }).first();
            await H.scrollTo(link);
            if (newTab) {
                await expect(link).toHaveAttribute('target', '_blank');
                const href = await link.getAttribute('href');
                const { status, url: final } = await H.finalStatus(page.request, href);
                expect(status, `${href} -> ${final} loads`).toBeLessThan(400);
                expect(final, `${href} must not bounce to the home page`).not.toMatch(/heartfulness\.uk\/?$/);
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
