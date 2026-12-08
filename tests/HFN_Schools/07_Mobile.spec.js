// HFN Schools (HIS) | 07 Mobile (390 x 844) - menu, pop-up, page layout
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 07 Mobile');
test.use({ actionTimeout: 15000 });

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.describe('Mobile', () => {
    test(T('HIS-MOB-001'), async ({ page }) => {
        await S.openHIS(page);
        // the menu toggle is the visible header button that is not a social / contact link
        // PrimeReact menubar hamburger (an <a role="button"> with no accessible name - see OBS-HIS-9)
        const toggle = page.locator('.p-menubar-button').filter({ visible: true }).first();
        await expect(toggle).toBeVisible();
        await expect(S.topMenu(page, 'ABOUT US'), 'menu is collapsed before the toggle').toBeHidden();
        await toggle.click();
        for (const m of ['ABOUT US', 'ADMISSIONS', 'ACADEMICS', 'INFRASTRUCTURE', 'GALLERY', 'MANDATORY DISCLOSURES', 'CAREER']) {
            await expect(S.topMenu(page, m), m).toBeVisible();
        }
        // a sub-menu opens inside the mobile menu
        await S.topMenu(page, 'INFRASTRUCTURE').click();
        await expect(S.subItem(page, 'Library')).toBeVisible();
    });

    test(T('HIS-MOB-002'), async ({ page }) => {
        await S.openHIS(page, '/', { keepPopup: true });
        const dlg = page.locator('.p-dialog').filter({ visible: true }).first();
        await expect(dlg).toBeVisible({ timeout: 20000 });
        const box = await dlg.boundingBox();
        expect(box.x, 'pop-up left edge').toBeGreaterThanOrEqual(-1);
        expect(box.x + box.width, 'pop-up right edge').toBeLessThanOrEqual(391);
        await dlg.locator('.p-dialog-header-close').click();
        await expect(page.locator('.p-dialog').filter({ visible: true })).toHaveCount(0);
    });

    for (const p of S.PAGES.filter((x) => ['HOME', 'ADM', 'CLS', 'GAL', 'MDD', 'WWU', 'HOS', 'KAN'].includes(x.code))) {
        test(T(`HIS-MOB-${p.code}`), async ({ page }) => {
            await S.openHIS(page, p.path);
            await S.loadAll(page);
            await H.expectNoHorizontalScroll(page);
            await expect(page.locator('h1, h2, table').filter({ visible: true }).first()).toBeVisible();
        });
    }
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
