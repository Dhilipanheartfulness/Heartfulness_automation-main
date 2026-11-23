// Helpers for the https://heartfulness.org/sg/ (Singapore, English) regression suite.
//
// Re-uses every common helper (tests/Heartfulness.org/_shared/hfn.js) - new-tab handling, media playback
// checks, link audit, form helpers, known-defect marking - and overrides only what is sg specific:
// the base URL and the header labels. sg is an English site, so the English validation messages apply.
// Sign-in is out of scope for sg (as for every locale suite except in-en).
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/sg/';

/** sg header labels (verified on the live site, 23-Nov-2026). Events is a MENU on sg, not a link. */
const L = {
    about: 'About',           // About menu: Who We Are, Experiences
    findUs: 'Find Us',        // Find Us menu: Contact Us, Singapore Heartfulness Center, Meditation Timings & Locations
    explore: 'Explore',       // Explore menu: Individual Practice, Personal Trainer, Group Sessions (+ insight cards)
    events: 'Events',         // Events menu: Our Journey So Far, What's Next
    donate: 'Donate',         // Donate -> /sg/donate
    locale: 'SG',             // language selector button
    submit: 'Submit',
};

const MSG = { ...EN.MSG };

/** Navigate to an sg path (relative to BASE_URL) and wait until the header is ready. */
async function openPage(page, path = '') {
    const response = await EN.gotoWithRetry(page, BASE_URL + path); // reloads once if the page is slow
    await page.getByRole('button', { name: L.about, exact: true }).first()
        .waitFor({ state: 'visible', timeout: 20000 })
        .catch(() => page.locator('h1, h2').first().waitFor({ state: 'visible', timeout: 20000 }));
    await EN.waitForHydration(page); // clicks before hydration are ignored by the site
    await EN.dismissOverlays(page);
    return response;
}

/** Validate a PDF/download link: opens in a new tab and the file responds 200. */
async function verifyFileLink(request, link, expectedUrl) {
    const href = await link.getAttribute('href');
    expect(href).toMatch(expectedUrl);
    await expect(link).toHaveAttribute('target', '_blank');
    expect(await EN.linkStatus(request, new URL(href, BASE_URL).href)).toBe(200);
}

/**
 * Click a link that may open in a new tab OR in the same tab (sg wraps <button>s in <a target=_blank>; the button
 * routes in the same tab). A new tab is validated and closed (flow continues); a same-tab navigation is verified.
 */
async function verifyOpens(page, clickable, expectedUrl, { timeout = 30000 } = {}) {
    const popupPromise = page.context().waitForEvent('page', { timeout: 8000 }).catch(() => null);
    const before = page.url();
    await clickable.click();
    const popup = await popupPromise;
    if (popup) {
        await expect.poll(() => popup.url(), { timeout }).toMatch(expectedUrl);
        const url = popup.url();
        await popup.close();
        return url;
    }
    await expect(page, `same-tab navigation from ${before}`).toHaveURL(expectedUrl, { timeout });
    return page.url();
}

/** Known broken URLs on sg (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = { ...EN.KNOWN_BROKEN };

module.exports = { ...EN, BASE_URL, L, MSG, openPage, verifyFileLink, verifyOpens, KNOWN_BROKEN };
