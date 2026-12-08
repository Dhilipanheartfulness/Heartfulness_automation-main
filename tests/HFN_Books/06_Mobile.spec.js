// HFN Books | 06 Mobile (390 x 844) - mobile menu, layout of the home page and every book page
const { expect } = require('@playwright/test');
const B = require('./books');
const { H, T } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Books | 06 Mobile');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.describe('Mobile menu', () => {
    test.beforeEach(async ({ page }) => {
        await H.gotoWithRetry(page, B.BASE);
        await H.waitForHydration(page);
    });

    test(T('HFN-BK-MOB-001'), async ({ page }) => {
        const open = page.getByRole('button', { name: 'Open main menu' });
        await expect(open).toBeVisible();
        await expect(async () => { await open.click(); await expect(page.getByRole('button', { name: 'Close main menu' })).toBeVisible({ timeout: 3000 }); }).toPass({ timeout: 30000 });
        for (const b of [/^about$/i, /^explore$/i, /^insights$/i]) await expect(H.visible(page.getByRole('button', { name: b }))).toBeVisible();
        for (const l of [/^events$/i, /^donate$/i]) await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        await page.getByRole('button', { name: 'Close main menu' }).click();
        await expect(page.getByRole('button', { name: 'Open main menu' })).toBeVisible();
    });

    test(T('HFN-BK-MOB-002'), async ({ page }) => {
        await expect(async () => { await page.getByRole('button', { name: 'Open main menu' }).click(); await expect(page.getByRole('button', { name: 'Close main menu' })).toBeVisible({ timeout: 3000 }); }).toPass({ timeout: 30000 });
        await H.visible(page.getByRole('button', { name: /^about$/i })).click();
        await expect(H.visible(page.getByRole('link', { name: /^who we are$/i }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: /^connect with us$/i }))).toBeVisible();
    });
});

test.describe('Mobile layout', () => {
    B.PAGES.forEach((p, i) => {
        test(T(`HFN-BK-MOB-${String(i + 3).padStart(3, '0')}`), async ({ page }) => {
            await H.gotoWithRetry(page, B.pageUrl(p.slug));
            await H.waitForHydration(page);
            await expect(page.locator('h1').filter({ hasText: /\S/ }).first()).toBeVisible();
            await B.loadAll(page);
            await H.expectNoHorizontalScroll(page);
            if (p.slug) await expect(page.getByRole('link', { name: /^(Order|Buy) Now/i }).filter({ visible: true }).first()).toBeVisible();
        });
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
