// Helpers for the HFN Schools / Heartfulness International School suite (https://staging.his.edu.in).
// Re-uses the shared Heartfulness.org helpers and the shared link / PDF helpers (_shared/link_helpers.js).
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const BK = require('../Heartfulness.org/_shared/link_helpers');
const C = require('./catalogue');

/** Close the admission pop-up (shown on the home page) if it is open. Never throws. */
async function closePopup(page, { wait = 2000 } = {}) {
    const dlg = page.locator('.p-dialog').filter({ visible: true }).first();
    // the home pop-up opens a few seconds AFTER load - wait for it, otherwise it appears later and blocks every click
    if (!(await dlg.waitFor({ state: 'visible', timeout: wait }).then(() => true, () => false))) return;
    await expect(async () => {
        await page.locator('.p-dialog-header-close').filter({ visible: true }).first().click({ timeout: 3000 });
        await expect(page.locator('.p-dialog').filter({ visible: true })).toHaveCount(0, { timeout: 3000 });
    }).toPass({ timeout: 20000 }).catch(() => {});
}

/** Open a HIS page (path relative to the site root) and wait until it is usable. */
async function openHIS(page, path = '/', { keepPopup = false } = {}) {
    const res = await H.gotoWithRetry(page, C.u(path));
    await page.locator('#header_wrapper, header').first().waitFor({ timeout: 30000 }).catch(() => {});
    await H.waitForHydration(page, 'button, a');
    if (!keepPopup) await closePopup(page, { wait: path === '/' ? 12000 : 2000 });
    return res;
}

/** A top-level header menu (role menuitem, text "About Us" shown upper-case). */
const topMenu = (page, menu) => page.getByRole('menuitem', { name: new RegExp('^\\s*' + H.esc(menu) + '\\s*$', 'i') }).filter({ visible: true }).first();

/** A visible header sub-menu item (an <a>, role menuitem) by its exact text. */
const subItem = (page, item) => page.locator('.p-submenu-list a').filter({ hasText: new RegExp('^\\s*' + H.esc(item) + '\\s*$', 'i') }).filter({ visible: true }).first();

/** Header menu (a PrimeReact menubar: the sub-menu opens on CLICK) -> the visible item link. */
async function menuItem(page, menu, item) {
    const top = topMenu(page, menu);
    const link = subItem(page, item);
    await expect(async () => {
        if (!(await link.isVisible())) await top.click({ timeout: 5000 });
        await expect(link).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
    return link;
}

/**
 * REALLY click a link that should open a PDF in a new tab: the click must open a new tab; in headed mode the tab must show
 * the link's PDF address (headless Chromium hands PDFs to its download handler, so the tab's URL stays empty there);
 * and the file itself must answer HTTP 200 with %PDF content. The tab is closed again. Returns the PDF URL.
 * `reopen` re-opens the menu / page state before the click (a header sub-menu closes after every click).
 */
async function clickOpensPdf(page, request, link, label, { reopen } = {}) {
    if (reopen) await reopen();
    const href = await link.getAttribute('href');
    expect(href, `${label}: link has an address`).toMatch(/^https?:\/\//);
    await expect(link, `${label}: opens in a new tab`).toHaveAttribute('target', '_blank');
    const ctx = page.context();
    let popup;
    await expect(async () => {
        if (reopen && !(await link.isVisible())) await reopen();
        [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), link.click({ timeout: 5000 })]);
    }, `${label}: clicking opens a new tab`).toPass({ timeout: 45000 });
    try {
        const want = new URL(href).pathname;
        // headed: the tab shows the PDF URL; headless: '' / about:blank (not checkable) - the download check below covers it
        await expect.poll(() => popup.url(), { timeout: 10000 }).not.toBe('about:blank').catch(() => {});
        const got = popup.url();
        if (/^https?:\/\//.test(got)) expect(new URL(got).pathname, `${label}: new tab shows the PDF`).toBe(want);
    } finally {
        await popup.close().catch(() => {});
        await page.bringToFront();
    }
    await BK.expectPdf(request, href);
    return href;
}

/** Block every non-GET request in this browser context (the application form must never really be submitted). */
async function blockWrites(context) {
    const sent = [];
    await context.route('**/*', (route) => {
        if (route.request().method() !== 'GET') { sent.push(`${route.request().method()} ${route.request().url()}`); return route.abort(); }
        return route.continue();
    });
    return sent;
}

module.exports = { ...C, H, BK, closePopup, openHIS, menuItem, clickOpensPdf, topMenu, subItem, blockWrites, allLinks: BK.allLinks, loadAll: BK.loadAll, brokenImages: BK.brokenImages,
    failingUrls: BK.failingUrls, expectPdf: BK.expectPdf, carouselPosition: BK.carouselPosition, ci: BK.ci };
