// Helpers for the https://heartfulness.org/no-en/ (Norway (English)) regression suite.
//
// Re-uses every common helper (tests/Heartfulness.org/_shared/hfn.js) and overrides only what is locale
// specific: the base URL, the header labels and the form validation messages.
// TODO: replace the English texts below with the texts shown on https://heartfulness.org/no-en/
const SHARED = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/no-en/';

/** Header / form labels of this site (TODO: check them on the site). */
const L = {
    about: 'About',           // About menu
    explore: 'Explore',       // Explore menu
    insights: 'Insights',     // Insights menu
    events: 'Events',         // Events
    donate: 'Donate',         // Donate
    locale: 'NO-EN', // language selector button
    submit: 'Submit',         // form submit
};

/** Form validation messages of this site (TODO: check them on the site). */
const MSG = {
    ...SHARED.MSG,
};

/** Navigate to a path of this site (relative to BASE_URL) and wait until the header is ready. */
async function openPage(page, path = '') {
    const response = await SHARED.gotoWithRetry(page, BASE_URL + path); // reloads once if the page is slow
    await page.getByRole('button', { name: L.about, exact: true }).first()
        .waitFor({ state: 'visible', timeout: 20000 })
        .catch(() => page.locator('h1, h2').first().waitFor({ state: 'visible', timeout: 20000 }));
    await SHARED.waitForHydration(page); // clicks before hydration are ignored by the site
    await SHARED.dismissOverlays(page);
    return response;
}

module.exports = { ...SHARED, BASE_URL, L, MSG, openPage };
