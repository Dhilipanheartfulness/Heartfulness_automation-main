// Shared helpers for the https://heartfulness.org/ua/ (Ukraine, Ukrainian) regression suite - scaffolded from ru (Cyrillic,
// same platform), texts mapped ru -> ua by align_locale_texts.js and checked on the live Ukrainian site (01-Dec-2026).
//
// Re-uses every helper of the in-en suite (tests/Heartfulness.org/_shared/hfn.js) - new-tab handling, media playback
// checks, link audit, form helpers, known-defect marking - and overrides only what is locale specific: the base URL,
// the Ukrainian header labels and the validation messages. Sign-in is out of scope for ua.
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/ua/';

/** Ukrainian UI labels used across the ua suites (ua has no Donate in the header; Donate = footer "Пожертви"). */
const L = {
    about: 'Про Нас',          // About menu
    explore: 'Практика',       // Explore menu
    insights: 'Інформація',    // Insights menu: Блог, Поширені Запитання, Ініціативи, Журнал (англ), Дослідження (англ)
    events: 'Події',           // Events (top-level header link -> /ua/events)
    donate: 'Пожертви',        // footer Donate (donations.heartfulness.org)
    locale: 'UA',              // language selector button
    submit: 'НАДІСЛАТИ',       // Connect With Us submit (aria-label "Submit")
};

/** Validation messages - the ua contact form shows the ENGLISH in-en messages [DEF-UA-CWU-2]. */
const MSG = {
    required: 'This field is required',
    invalidEmail: 'Please enter a valid email id',
};

/** Ukrainian "required" message of the Volunteer form (the contact form shows the English MSG.required). */
const REQUIRED_UA = "Це поле є обов'язковим для заповнення";
// "required" errors of any ua form - the contact form uses the English text, the volunteer form the Ukrainian one
const requiredErrors = (scope) => EN.errors(scope).filter({ hasText: new RegExp(`^\\s*(${MSG.required}|${REQUIRED_UA})\\s*$`) });

/** Navigate to an ua path (relative to BASE_URL) and wait until the header is ready. */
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

/** Known broken URLs on ua (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = {
    ...EN.KNOWN_BROKEN,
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
