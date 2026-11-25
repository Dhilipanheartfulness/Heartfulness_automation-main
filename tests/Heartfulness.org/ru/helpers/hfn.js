// Shared helpers for the https://heartfulness.org/ru/ (Russia) regression suite - scaffolded from si (same menus and
// page set), every text replaced by the live Russian one (verified 25-Nov-2026).
//
// Re-uses every helper of the in-en suite (tests/Heartfulness.org/_shared/hfn.js) - new-tab handling, media playback
// checks, link audit, form helpers, known-defect marking - and overrides only what is locale specific: the base URL,
// the Russian header labels and the validation messages. Sign-in is out of scope for ru.
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/ru/';

/** Russian UI labels used across the ru suites. */
const L = {
    about: 'О Нас',                   // About menu: Кто Мы?, Свяжитесь С Нами
    explore: 'Исследовать',           // Explore menu: Индивидуальная Практика, Личный Тренер, Групповые Занятия, Инициативы Heartfulness
    insights: 'Материалы',            // Insights menu: Послания Дааджи (daaji.org)
    events: 'События',                // Events (top-level header link)
    donate: 'Поддержать',             // Donate (goes to donations.heartfulness.org)
    locale: 'RU',                     // language selector button
    submit: 'КНОПКА ОТПРАВКИ',        // Connect With Us submit - literally "SUBMIT BUTTON" (aria-label "Submit") [DEF-RU-CWU-1]
};

/** Validation messages - the ru form shows the ENGLISH in-en messages, not Russian ones [DEF-RU-CWU-2]. */
const MSG = {
    required: 'This field is required',
    invalidEmail: 'Please enter a valid email id',
};

/** Russian "required" message of the masterclass forms (the contact form shows the English MSG.required). */
const REQUIRED_RU = 'Это поле обязательно к заполнению';
// "required" errors of any ru form - the contact form uses the English text, the masterclass forms the Russian one
const requiredErrors = (scope) => EN.errors(scope).filter({ hasText: new RegExp(`^\\s*(${MSG.required}|${REQUIRED_RU})\\s*$`) });

/** Navigate to an ru path (relative to BASE_URL) and wait until the header is ready. */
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

/** Known broken URLs on ru (already logged as defects) - reported, but they do not fail the audit. */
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
