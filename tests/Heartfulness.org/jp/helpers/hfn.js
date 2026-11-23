// Shared helpers for the https://heartfulness.org/jp/ (Japanese) regression suite.
//
// Re-uses every helper of the in-en suite (tests/Heartfulness.org/_shared/hfn.js) - new-tab
// handling, media playback checks, link audit, form helpers, known-defect marking - and overrides only
// what is locale specific: the base URL, the Japanese header labels and the Japanese validation messages.
// Sign-in is out of scope for jp.
const { expect } = require('@playwright/test');
const EN = require('../../_shared/hfn');

const BASE_URL = 'https://heartfulness.org/jp/';

/** Japanese UI labels used across the jp suites. */
const L = {
    about: 'はじめに',                // About menu
    explore: '体験',                  // Explore menu
    insights: 'その他活動',           // Insights menu
    events: 'イベント',               // Events (top-level header link + page heading)
    donate: 'ご寄付',                 // Donate (goes to the jp donations page)
    locale: 'JP',                     // language selector button
    submit: '提出する',               // Connect With Us submit (aria-label stays "Submit")
};

/** Japanese validation messages (in-en: "This field is required" / "Please enter a valid email id"). */
const MSG = {
    required: 'この項目は必須です',
    invalidEmail: '有効なメールアドレスを入力してください',
};

const requiredErrors = (scope) => EN.errors(scope).filter({ hasText: MSG.required });

/** Navigate to an jp path (relative to BASE_URL) and wait until the header is ready. */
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

/** Known broken URLs on jp (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = {
    ...EN.KNOWN_BROKEN,
    'https://thepolypost.com/opinion/2015/03/10/article_f5353dc8-c73a-11e4-9bb8-0fe126932886/': 'DEF-JP-BLG-3',
};

/**
 * Hindi text matcher tolerant to the two Unicode spellings of nukta letters: the site mixes precomposed
 * letters (e.g. 'ड़' U+095C in the heading "हम से जुड़ें") with base letter + nukta (U+0921 U+093C, e.g. in
 * "この項目は必須です"). Playwright does not normalise, so a plain string can miss. Returns a RegExp
 * (substring match, like a non-exact name; pass { exact: true } to anchor it).
 */
const NUKTA = { 'क़': 'क', 'ख़': 'ख', 'ग़': 'ग', 'ज़': 'ज', 'ड़': 'ड', 'ढ़': 'ढ', 'फ़': 'फ', 'य़': 'य' };
function hiText(text, { exact = false } = {}) {
    const toBase = Object.fromEntries(Object.entries(NUKTA).map(([pre, base]) => [base + '़', pre]));
    let s = text;
    for (const [dec, pre] of Object.entries(toBase)) s = s.split(dec).join(pre); // normalise to precomposed
    const body = [...s].map((c) => (NUKTA[c] ? `(?:${c}|${NUKTA[c]}़)` : EN.esc(c))).join('');
    return new RegExp(exact ? `^\\s*${body}\\s*$` : body);
}

module.exports = {
    ...EN,
    BASE_URL,
    L,
    MSG,
    requiredErrors,
    openPage,
    verifyFileLink,
    KNOWN_BROKEN,
    hiText,
};
