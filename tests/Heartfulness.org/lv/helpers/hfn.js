// Helpers for the https://heartfulness.org/lv/ (Latvia) regression suite.
//
// Re-uses every common helper (tests/Heartfulness.org/_shared/hfn.js) and overrides only what is lv specific:
// the base URL, the header labels (Latvian) and the form validation messages.
// The lv site mixes Latvian and English texts (e.g. "Meet your trainers", "Volunteer At Heartfulness").
// Sign-in is out of scope (as for every locale suite except in-en).
const SHARED = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/lv/';

/** lv header labels (verified on the live site, 24-Nov-2026). */
const L = {
    about: 'Par Mums',        // About menu: Kas Ir Heartfulness?, Sazināties Ar Mums, Heartfulness Centri Latvijā
    explore: 'Izmēģini',      // Explore menu: Individuālā Prakse, Meditēt Ar Treneri Online, Atrast Meditācijas Centru..., Heartfulness Joga
    insights: 'Ieskaties',    // Insights menu: Heartfulness Pētījumi, Heartfulness Programmas, Heartfulness Žurnāli
    events: 'Pasākumi',       // Events -> /lv/events
    donate: 'Ziedojumi',      // Donate -> /lv/ziedojumi/
    locale: 'LV',             // language selector button
    submit: 'SŪTĪT',          // Connect With Us submit (aria-label stays "Submit")
};

/** Latvian validation messages (in-en: "This field is required" / "Please enter a valid email id"), read from the live form. */
const MSG = {
    ...SHARED.MSG,
    required: 'Šis lauks ir obligāts',
    invalidEmail: 'Lūdzu, ievadiet derīgu e-pasta ID',
};

const requiredErrors = (scope) => SHARED.errors(scope).filter({ hasText: MSG.required });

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

/** Known broken URLs on lv (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = {
    ...SHARED.KNOWN_BROKEN,
    'https://heartfulness.org/lv/volunteer/': 'DEF-LV-HOME-2',
};

module.exports = { ...SHARED, BASE_URL, L, MSG, requiredErrors, openPage, KNOWN_BROKEN };
