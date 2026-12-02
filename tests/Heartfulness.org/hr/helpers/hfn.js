// Helpers for the https://heartfulness.org/hr/ (Croatia, Croatian) regression suite - scaffolded from no-no (same
// platform and page set), texts translated with the no-no -> hr text map and verified on the live site (02-Dec-2026).
//
// Re-uses every common helper (tests/Heartfulness.org/_shared/hfn.js) and overrides only what is locale
// specific: the base URL, the Croatian header labels and the form validation messages.
const SHARED = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/hr/';

/** Croatian header / form labels of this site. */
const L = {
    about: 'O Nama',                  // About menu
    explore: 'Istraži',          // Explore menu
    insights: 'Uvidi',          // Insights menu
    events: 'Događaji',      // Events
    donate: 'Donirajte',             // Donate
    locale: 'HR',              // language selector button
    submit: 'POŠALJI',          // form submit
};

/** Croatian form validation messages (volunteer / masterclass forms, 02-Dec-2026; the contact form shows English ones). */
const MSG = {
    required: 'Ovo polje je obavezno',
    invalidEmail: 'Unesite važeći ID e-pošte',
};
/** English messages some hr forms still show (accepted as "required" too). */
const REQUIRED_EN = SHARED.MSG.required;
// "required" errors of any hr form, whether it shows the Croatian or the English message
const requiredErrors = (scope) => SHARED.errors(scope).filter({ hasText: new RegExp(`^\\s*(${MSG.required}|${REQUIRED_EN})\\s*$`) });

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

module.exports = { ...SHARED, BASE_URL, L, MSG, requiredErrors, openPage };
