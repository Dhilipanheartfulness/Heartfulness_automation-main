// Shared helpers for the https://heartfulness.org/ro/ (Romania) regression suite - scaffolded from si (same menus and
// page set), every text replaced by the live Romanian one (verified 27-Nov-2026).
//
// Re-uses every helper of the in-en suite (tests/Heartfulness.org/_shared/hfn.js) - new-tab handling, media playback
// checks, link audit, form helpers, known-defect marking - and overrides only what is locale specific: the base URL,
// the Romanian header labels and the validation messages. Sign-in is out of scope for ro.
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/ro/';

/** Romanian UI labels used across the ro suites. */
const L = {
    about: 'Despre Noi',              // About menu: Cine Suntem?, Conectează-te Cu Noi
    explore: 'Explorează',            // Explore menu: Practica Individuală, Meditează Online, Inițiative Heartfulness
    insights: 'Informații',           // Insights menu: Set De Practici Simple, Mesajele Lui Daaji
    events: 'Evenimente',             // Events (top-level header link)
    donate: 'Donații',                // Donate (goes to donations.heartfulness.org)
    locale: 'RO',                     // language selector button
    submit: 'TRIMITE',                // Connect With Us submit (aria-label 'Submit')
};

/** Validation messages - the ro contact form shows the ENGLISH in-en messages, not Romanian ones [DEF-RO-CWU-2]. */
const MSG = {
    required: 'This field is required',
    invalidEmail: 'Please enter a valid email id',
};


// the contact form shows English messages (DEF-RO-CWU-2), the volunteer / masterclass forms show Romanian ones
const REQUIRED_RO = 'Acest câmp este obligatoriu';
const requiredErrors = (scope) => EN.errors(scope).filter({ hasText: new RegExp(`^\\s*(${MSG.required}|${REQUIRED_RO})\\s*$`) });

/** Navigate to an ro path (relative to BASE_URL) and wait until the header is ready. */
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

/** Known broken URLs on ro (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = {
    ...EN.KNOWN_BROKEN,
    'https://heartfulness.org/ro/masterclass/[masterclass@heartfulness.org': 'DEF-RO-BRK-1',
    'https://heartfulness.org/ro/masterclass/[masterclass@heartfulness.org/': 'DEF-RO-BRK-1',
    'https://heartfulness.org/us/designing-destiny/': 'DEF-RO-BRK-2',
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
