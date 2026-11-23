// Helpers for the https://www.heartfulness.uk/ (United Kingdom) regression suite.
//
// heartfulness.uk is a SEPARATE site built with Wix (not the heartfulness.org platform): its own header (ABOUT / EXPLORE /
// INSIGHTS dropdowns, EVENTS, DONATE, Wix site search), Usercentrics privacy banner, Wix forms and blog. Only the common
// engine of tests/Heartfulness.org/_shared/hfn.js is re-used (new-tab handling, link checks, media checks, known defects).
// No sign-in and no language selector on this site.
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://www.heartfulness.uk/';
const HOST = /^https:\/\/www\.heartfulness\.uk/;

/** Header labels (verified 23-Nov-2026). The dropdowns open with the "More <MENU> pages" buttons. */
const L = { about: 'ABOUT', explore: 'EXPLORE', insights: 'INSIGHTS', events: 'EVENTS', donate: 'DONATE', search: 'Type here to search' };

/** Accept the Usercentrics privacy banner (it covers the lower half of every page). Never throws. */
async function dismissOverlays(page) {
    try {
        const accept = page.getByRole('button', { name: 'Accept All' }).filter({ visible: true }).first();
        await accept.click({ timeout: 4000 });
        await expect(page.getByRole('button', { name: 'Accept All' }).filter({ visible: true })).toHaveCount(0, { timeout: 4000 });
    } catch (e) { /* banner not shown (consent already given in this context) */ }
}

/** Wix pages render first and attach their handlers later: wait until the page has finished loading. */
async function waitForHydration(page) {
    await page.waitForLoadState('load', { timeout: 45000 }).catch(() => {});
    await page.waitForFunction(() => document.readyState === 'complete', null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500); // Wix attaches menu / search handlers just after load
}

/** Navigate to a uk path (relative to BASE_URL), accept the privacy banner and wait until the page is usable. */
async function openPage(page, path = '') {
    const response = await EN.gotoWithRetry(page, BASE_URL + path);
    await waitForHydration(page);
    await dismissOverlays(page);
    return response;
}

/** The site header (a Wix <header> element). */
const header = (page) => page.locator('header').first();

/** Open a header dropdown (ABOUT / EXPLORE / INSIGHTS): clicks its "More ... pages" button until it reports expanded. */
async function openHeaderMenu(page, name) {
    const btn = page.getByRole('button', { name: `More ${name} pages` }).filter({ visible: true }).first();
    await expect(async () => {
        if ((await btn.getAttribute('aria-expanded')) !== 'true') await btn.click({ timeout: 10000 });
        await expect(btn).toHaveAttribute('aria-expanded', 'true', { timeout: 3000 });
    }, `header menu "${name}" should open`).toPass({ timeout: 45000 });
    return btn;
}

/** A visible header link by its exact text. */
const headerLink = (page, name) => header(page).getByRole('link', { name, exact: true }).filter({ visible: true }).first();

/** Open the Wix site search (the first click before hydration is ignored - click again until the box shows). */
async function openSearch(page) {
    const box = page.locator('input[type="search"]').filter({ visible: true }).first();
    await expect(async () => {
        if (!(await box.count())) await page.getByRole('button', { name: L.search }).filter({ visible: true }).first().click({ timeout: 10000 });
        await expect(box).toBeVisible({ timeout: 4000 });
    }, 'site search box should open').toPass({ timeout: 60000 });
    return box;
}

/**
 * Click a link that may open a new tab OR navigate in the same tab; verify where it ends up (after redirects).
 * Returns { url, status } - status is the HTTP status of the final page (Wix answers 404 for missing pages).
 */
async function followLink(page, link, { timeout = 30000 } = {}) {
    const popupPromise = page.context().waitForEvent('page', { timeout: 8000 }).catch(() => null);
    const respPromise = page.waitForResponse((r) => r.request().isNavigationRequest() && r.frame() === page.mainFrame(), { timeout: 15000 }).catch(() => null);
    await link.click();
    const popup = await popupPromise;
    if (popup) {
        await popup.waitForLoadState('domcontentloaded', { timeout }).catch(() => {});
        const url = popup.url();
        await popup.close();
        await page.bringToFront();
        return { url, status: await EN.linkStatus(page.request, url), newTab: true };
    }
    const resp = await respPromise;
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    return { url: page.url(), status: resp ? resp.status() : 0, newTab: false };
}

/** HTTP status of a URL after redirects, plus the final URL (for links that leave / bounce between domains). */
async function finalStatus(request, url) {
    try {
        const r = await request.get(url, { maxRedirects: 10, timeout: 30000 });
        return { status: r.status(), url: r.url() };
    } catch (e) {
        return { status: 0, url };
    }
}

/** Known broken URLs on uk (logged as defects) - reported by the link audit, but they do not fail it. */
const KNOWN_BROKEN = {
    ...EN.KNOWN_BROKEN,
    'https://heartfulness.org/uk/heartfulness-initiatives/': 'DEF-UK-HDR-1',
    'https://heartfulness.org/uk/kamlesh-d-patel': 'DEF-UK-ABT-1',
    'https://heartfulness.org/uk/chariji': 'DEF-UK-ABT-1',
    'https://heartfulness.org/uk/babuji': 'DEF-UK-ABT-1',
    'https://heartfulness.org/uk/lalaji': 'DEF-UK-ABT-1',
    'https://heartfulness.org/uk/universal-prayer/': 'DEF-UK-PRC-1',
    'https://heartfulness.org/uk/subscribe-to-one-beautiful-thought/': 'DEF-UK-HOME-1',
    'https://www.youtube.com/t/terms.': 'DEF-UK-CP-1',
    'https://www.daaji.org/designing-destiny': 'DEF-UK-HDR-2',
    'https://heartfulness.org/en/learn-the-basics/': 'DEF-UK-FAQ-1',
    'https://heartfulness.org/in/what-is-heartfulness/': 'DEF-UK-BLG-1',
    'https://heartfulness.org/en/faq/breathing-exercise/': 'DEF-UK-BLG-1',
};

module.exports = {
    ...EN, BASE_URL, HOST, L, dismissOverlays, waitForHydration, openPage, header, openHeaderMenu, headerLink, openSearch,
    followLink, finalStatus, KNOWN_BROKEN,
};
