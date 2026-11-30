// Helpers for the https://heartfulness.org/no-no/ (Norway, Norwegian) regression suite - scaffolded from no-en (same
// platform and page set), texts translated with the no-en -> no-no text map and verified on the live site (30-Nov-2026).
//
// Re-uses every common helper (tests/Heartfulness.org/_shared/hfn.js) and overrides only what is locale
// specific: the base URL, the Norwegian header labels and the form validation messages.
const SHARED = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/no-no/';

/** Norwegian header / form labels of this site. */
const L = {
    about: 'Om',                  // About menu: Hvem Vi Er, Ta Kontakt Med Oss
    explore: 'Utforske',          // Explore menu: Individuell Praksis, Personlig Trener, Gruppesesjoner, Hjertefullhetsinitiativer
    insights: 'Innsikt',          // Insights menu
    events: 'Arrangementer',      // Events
    donate: 'Donere',             // Donate
    locale: 'NO-NO',              // language selector button
    submit: 'SENDE INN',          // form submit
};

/** Norwegian form validation messages (contact form, 30-Nov-2026). */
const MSG = {
    required: 'Dette feltet er obligatorisk',
    invalidEmail: 'Vennligst skriv inn en gyldig e-post-ID',
};
/** English messages some no-no forms still show (accepted as "required" too). */
const REQUIRED_EN = SHARED.MSG.required;
// "required" errors of any no-no form, whether it shows the Norwegian or the English message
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
