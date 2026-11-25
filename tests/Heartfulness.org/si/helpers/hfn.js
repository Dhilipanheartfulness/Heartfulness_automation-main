// Shared helpers for the https://heartfulness.org/si/ (Slovenia) regression suite - scaffolded from jp (same menus and
// contact form), every text replaced by the live Slovenian one (verified 24-Nov-2026).
//
// Re-uses every helper of the in-en suite (tests/Heartfulness.org/_shared/hfn.js) - new-tab handling, media playback
// checks, link audit, form helpers, known-defect marking - and overrides only what is locale specific: the base URL,
// the Slovenian header labels and the Slovenian validation messages. Sign-in is out of scope for si.
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/si/';

/** Slovenian UI labels used across the si suites. */
const L = {
    about: 'O Nas',                   // About menu: Kdo Smo, Povežite Se Z Nami
    explore: 'Razišči',               // Explore menu: Samostojna Vadba, Osebni Trenerji, Skupinske Aktivnosti, Heartfulness Pobude
    insights: 'Preglej',              // Insights menu: Heartfulness Raziskave, Heartfulness Revija, Sporočila Ob Bhandarah
    events: 'Dogodki',                // Events (top-level header link)
    donate: 'Donacije',               // Donate (goes to donations.heartfulness.org)
    locale: 'SI',                     // language selector button
    submit: 'PREDLOŽI',               // Connect With Us submit (aria-label stays "Submit")
};

/** Slovenian validation messages (in-en: "This field is required" / "Please enter a valid email id"). */
const MSG = {
    required: 'To polje je obvezno',
    invalidEmail: 'Vnesite veljaven e-poštni naslov',
};

const requiredErrors = (scope) => EN.errors(scope).filter({ hasText: MSG.required });

/** Navigate to an si path (relative to BASE_URL) and wait until the header is ready. */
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

/** Known broken URLs on si (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = {
    ...EN.KNOWN_BROKEN,
    'https://heartfulness.org/si/Povezave': 'DEF-SI-BRK-1',
    'https://heartfulness.org/si/Podoba': 'DEF-SI-BRK-1',
    'https://heartfulness.org/si/Podobe': 'DEF-SI-BRK-1',
    'https://heartfulness.org/si/masterclass/Obvladati%20-%20Biti': 'DEF-SI-BRK-1',
    'https://heartfulness.org/si/masterclass/Heartfulness%20Way': 'DEF-SI-BRK-1',
};

module.exports = {
    ...EN,
    BASE_URL,
    L,
    MSG,
    requiredErrors,
    openPage,
    verifyFileLink,
    KNOWN_BROKEN,
};
