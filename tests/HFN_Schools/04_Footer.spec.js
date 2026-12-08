// HFN Schools (HIS) | 04 Footer - social links, app badges, Terms, Privacy
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 04 Footer');
test.use({ actionTimeout: 15000 });

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => { await S.openHIS(page); await H.scrollTo(page.locator('footer').first()); });

    test(T('HIS-FTR-001'), async ({ page }) => {
        const links = (await S.allLinks(page)).filter((l) => l.footer);
        const expected = { LinkedIn: /linkedin\.com\/company\/heartfulness-international-school/, Facebook: /facebook\.com\/hiskanha/, Instagram: /instagram\.com\/his_cbsekanha/,
            Twitter: /twitter\.com\/hfnlearning/, Youtube: /youtube\.com\/@his-cbsekanhacampus/ };
        for (const [name, url] of Object.entries(expected)) {
            const l = links.find((x) => x.text.toLowerCase() === name.toLowerCase());
            expect(l, `footer ${name}`).toBeTruthy();
            expect(l.url, name).toMatch(url);
            expect(l.target, `${name} new tab`).toBe('_blank');
        }
    });

    test(T('HIS-FTR-002'), async ({ page }) => {
        const badge = page.locator('footer a[href*="heartfulness.app.link"]').filter({ visible: true }).first();
        await expect(badge).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, badge, /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com/);
    });

    test(T('HIS-FTR-003'), async ({ page }) => {
        await page.locator('footer').getByRole('link', { name: /^Terms$/i }).first().click();
        await expect(page).toHaveURL(S.u('/terms/'));
        await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible();
    });

    test(T('HIS-FTR-004'), async ({ page }) => {
        await page.locator('footer').getByRole('link', { name: /^Privacy$/i }).first().click();
        await expect(page).toHaveURL(S.u('/privacy-policy/'));
        await expect(page.getByRole('heading', { level: 1, name: 'Privacy and Cookie Policy' })).toBeVisible();
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
