// HFN Books | 01 Header - logo, About / Explore / Insights menus, Events, Donate, header on every book page
const { expect } = require('@playwright/test');
const B = require('./books');
const { H, T } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Books | 01 Header');

const MENU = {
    'HFN-BK-HDR-004': ['About', 'Who we are', /\/in-en\/about-heartfulness\/?$/],
    'HFN-BK-HDR-005': ['About', 'Connect with us', /\/in-en\/connect-with-us\/?$/],
    'HFN-BK-HDR-007': ['Explore', 'Individual Practice', /\/in-en\/heartfulness-practices\/?$/],
    'HFN-BK-HDR-008': ['Explore', 'Personal Trainer', /\/in-en\/meditate-online\/?$/],
    'HFN-BK-HDR-009': ['Explore', 'Group Sessions', /\/in-en\/heartspots\/?$/],
    'HFN-BK-HDR-010': ['Explore', 'Heartfulness Initiatives', /\/in-en\/heartfulness-initiatives\/?$/],
};
const INSIGHTS = {
    'HFN-BK-HDR-011': ['Heartfulness Research', /heartfulness\.org\/research/],
    'HFN-BK-HDR-012': ['Heartfulness Magazine', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/],
    'HFN-BK-HDR-013': ["Daaji's Messages", /daaji\.org/],
};

test.describe('Header', () => {
    test.beforeEach(async ({ page }) => { await B.openBooks(page); });

    test(T('HFN-BK-HDR-001'), async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.locator(`a[href="${B.SITE}"], a[href="${B.SITE}/"]`).filter({ visible: true }).first()).toBeVisible();
        for (const b of ['About', 'Explore', 'Insights']) await expect(H.visible(header.getByRole('button', { name: B.ci(b) }))).toBeVisible();
        await expect(H.visible(header.getByRole('combobox', { name: /IND/ }))).toBeVisible();
        for (const l of ['Events', 'Donate']) await expect(H.visible(header.getByRole('link', { name: B.ci(l) }))).toBeVisible();
    });

    test(T('HFN-BK-HDR-002'), async ({ page }) => {
        const logo = page.locator('header').first().locator(`a[href="${B.SITE}"], a[href="${B.SITE}/"]`).filter({ visible: true }).first();
        await expect(logo).not.toHaveAttribute('target', '_blank');
        await logo.click();
        await expect(page).toHaveURL(new RegExp('^' + H.esc(B.SITE) + '/?(in-en/?)?$'), { timeout: 45000 });
    });

    test(T('HFN-BK-HDR-003'), async ({ page }) => {
        await B.headerMenuLink(page, 'About', 'Who we are');
        await expect(page.getByRole('link', { name: B.ci('Connect with us') }).filter({ visible: true }).first()).toBeVisible();
    });

    test(T('HFN-BK-HDR-006'), async ({ page }) => {
        await B.headerMenuLink(page, 'Explore', 'Individual Practice');
        for (const item of ['Personal Trainer', 'Group Sessions', 'Heartfulness Initiatives']) {
            await expect(page.getByRole('link', { name: B.ci(item) }).filter({ visible: true }).first()).toBeVisible();
        }
    });

    for (const [id, [menu, item, url]] of Object.entries(MENU)) {
        test(T(id), async ({ page }) => {
            const link = await B.headerMenuLink(page, menu, item);
            await expect(link).not.toHaveAttribute('target', '_blank');
            await link.click();
            await expect(page).toHaveURL(url, { timeout: 45000 });
            await expect(page.locator('h1, h2').first()).toBeVisible();
        });
    }

    for (const [id, [item, url]] of Object.entries(INSIGHTS)) {
        test(T(id), async ({ page }) => {
            const link = await B.headerMenuLink(page, 'Insights', item);
            await expect(link).toHaveAttribute('target', '_blank');
            await H.verifyNewTab(page, link, url);
            await expect(page).toHaveURL(/\/books\/?$/); // the Books page stays open
        });
    }

    test(T('HFN-BK-HDR-014'), async ({ page }) => {
        const ev = H.visible(page.locator('header').getByRole('link', { name: B.ci('Events') }));
        await expect(ev).not.toHaveAttribute('target', '_blank');
        await ev.click();
        await expect(page).toHaveURL(/\/in-en\/events\/?$/, { timeout: 45000 });
    });

    test(T('HFN-BK-HDR-015'), async ({ page }) => {
        const donate = H.visible(page.locator('header').getByRole('link', { name: B.ci('Donate') }));
        await expect(donate).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, donate, /contributions\.heartfulness\.org\/in-en/);
    });
});

test.describe('Header on book pages', () => {
    test(T('HFN-BK-HDR-016'), async ({ page }) => {
        test.setTimeout(400000);
        const missing = [];
        for (const b of B.BOOKS) {
            await B.openBooks(page, b.slug);
            const header = page.locator('header').first();
            for (const n of ['About', 'Explore', 'Insights']) {
                if (!(await H.visible(header.getByRole('button', { name: B.ci(n) })).isVisible())) missing.push(`${b.slug}: ${n}`);
            }
            for (const n of ['Events', 'Donate']) {
                if (!(await H.visible(header.getByRole('link', { name: B.ci(n) })).isVisible())) missing.push(`${b.slug}: ${n}`);
            }
        }
        expect(missing, 'header items missing on book pages').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
