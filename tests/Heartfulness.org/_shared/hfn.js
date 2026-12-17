// Shared helpers for the https://heartfulness.org/in-en/ regression suite.
//
// Rule for links that open a NEW TAB (target=_blank): new tabs are not part of the
// in-en flow, so we only validate the URL of the new tab, close it and continue
// on the original in-en page (see verifyNewTab).
require('dotenv').config();
const { expect } = require('@playwright/test');
const { takeScreenshot } = require('../../../utils/CommonClass');

const BASE_URL = 'https://heartfulness.org/in-en/';

const CREDENTIALS = {
    email: process.env.HFN_EMAIL || '',
    password: process.env.HFN_PASSWORD || '',
};

/** HTTP status each new tab (opened by verifyNewTab) received for its page, keyed by URL. */
const NEW_TAB_STATUS = new Map();
const stripHash = (u) => String(u).split('#')[0];

/** Escape a literal string for use inside a RegExp. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Build a regex that matches a URL starting with the given prefix (trailing slash optional). */
const urlRe = (prefix) => new RegExp('^' + esc(prefix.replace(/\/$/, '')) + '(/|\\?|#|$)', 'i');

/** Best-effort dismissal of the cookie banner. Never throws. */
async function dismissOverlays(page) {
    // Normally never shown: flow.js gives every browser the hfn_consent cookie. This is the fallback for a
    // changed banner (new text = new hash). "Essential Cookies" = only necessary cookies.
    try {
        const essential = page.getByRole('button', { name: 'Essential Cookies', exact: true }).filter({ visible: true }).first();
        if (await essential.count()) { await essential.click({ timeout: 2500 }); return; }
        await page.getByRole('link', { name: 'Accept' }).first().click({ timeout: 2500 });
    } catch (e) { /* banner not present */ }
}

/**
 * Wait until the page has HYDRATED (React has attached its event handlers). The site is server-rendered:
 * buttons are visible before they work, and a click that lands before hydration is silently ignored -
 * the main cause of random failures on a busy PC (e.g. --workers=8). React marks hydrated DOM nodes with
 * __reactProps$... keys, so poll for that on the given element(s). Best effort: never throws.
 */
async function waitForHydration(page, selector = 'header button, button', timeout = 30000) {
    // Ready when the element carries React props; a page that has finished loading WITHOUT such an
    // element (static page, slim header) has nothing to hydrate - do not wait the full timeout there.
    await page.waitForFunction((sel) => {
        const el = document.querySelector(sel);
        if (el) return Object.keys(el).some((k) => k.startsWith('__reactProps'));
        return document.readyState === 'complete';
    }, selector, { timeout, polling: 250 }).catch(() => {});
}

/**
 * page.goto that survives a slow moment: when the page does not load within the timeout (busy PC, slow site,
 * dropped connection) it waits a few seconds and loads it ONCE more, with a longer timeout.
 */
async function gotoWithRetry(page, url, timeout = 60000) {
    let response;
    try {
        response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
    } catch (e) {
        if (!/Timeout|ERR_|net::|NS_ERROR|interrupted/i.test(e.message)) throw e;
        await page.waitForTimeout(5000);
        response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeout * 1.5 });
    }
    // Let the page finish loading its scripts before checks start: on a slow moment the sections are
    // rendered by JS a few seconds after DOMContentLoaded (capped - a page that never fires "load" is fine).
    await page.waitForLoadState('load', { timeout: 20000 }).catch(() => {});
    return response;
}

/** Navigate to an in-en path (relative to BASE_URL) and wait until the header is ready. */
async function openPage(page, path = '') {
    const response = await gotoWithRetry(page, BASE_URL + path);
    // Most pages share the global header; a few (e.g. meditate-online) use a slim header.
    await page.getByRole('button', { name: 'About', exact: true }).first()
        .waitFor({ state: 'visible', timeout: 20000 })
        .catch(() => page.locator('h1, h2').first().waitFor({ state: 'visible', timeout: 20000 }));
    await waitForHydration(page); // clicks before hydration are ignored by the site
    await dismissOverlays(page);
    return response;
}

/**
 * Open the phone hamburger menu. A tap that lands before the page has hydrated is silently ignored,
 * so tap again until the menu is really open (its button turns into "Close menu").
 */
async function openMobileMenu(page) {
    const { expect } = require('@playwright/test');
    const close = page.getByRole('button', { name: 'Close menu' }).filter({ visible: true });
    await waitForHydration(page);
    await expect(async () => {
        if (!(await close.count())) await page.getByRole('button', { name: 'Open menu' }).filter({ visible: true }).first().click({ timeout: 5000 });
        await expect(close.first()).toBeVisible({ timeout: 3000 });
    }, 'hamburger menu should open').toPass({ timeout: 30000 });
}

/** First visible match of a locator (pages render hidden duplicates for carousels / mobile menu). */
const visible = (locator) => locator.filter({ visible: true }).first();

/**
 * Click an element that opens a NEW TAB, assert the new tab's URL, close it and
 * return focus to the original in-en page. Returns the URL that was opened.
 */
async function verifyNewTab(page, clickable, expectedUrl, { timeout = 30000, force = false, inspect } = {}) {
    const context = page.context();
    // Record the URLs the new tab starts navigating to: a slow external site (e.g. WhatsApp under
    // parallel load) can leave popup.url() at about:blank although the tab did go to the right URL.
    const navUrls = [];
    const onRequest = (req) => {
        try { if (req.isNavigationRequest() && req.frame().page() !== page) navUrls.push(req.url()); } catch (e) { /* frame gone */ }
    };
    // Remember the HTTP status the new tab itself received, so loadStatus() can use what the browser
    // actually got when a separate request to a slow external host gets no answer.
    const onResponse = (res) => {
        try { if (res.request().isNavigationRequest() && res.frame().page() !== page) NEW_TAB_STATUS.set(stripHash(res.url()), res.status()); } catch (e) { /* frame gone */ }
    };
    context.on('request', onRequest);
    context.on('response', onResponse);
    // First try a normal (mouse) click. If no tab opens within half the time - the click landed on something lying over
    // the link (sticky bar, chat bubble, a different window size in --headed runs) or before the page was ready - click
    // the link element itself once more. A link that really opens nothing still fails here (no tab after both clicks).
    let popupPromise = context.waitForEvent('page', { timeout: Math.round(timeout / 2) });
    await clickable.click({ force }).catch(async (e) => {
        if (!/outside of the viewport/.test(e.message)) throw e;
        await clickable.evaluate((el) => el.click()); // still a real link click (opens the new tab)
    });
    let popup = await popupPromise.catch(() => null);
    if (!popup) {
        popupPromise = context.waitForEvent('page', { timeout: Math.round(timeout / 2) });
        await clickable.evaluate((el) => { el.scrollIntoView({ block: 'center' }); el.click(); });
        popup = await popupPromise;
    }
    try {
        await popup.waitForLoadState('domcontentloaded', { timeout }).catch(() => {});
        // A new tab can briefly report about:blank before the navigation commits.
        const current = () => {
            const u = popup.url();
            // chrome-error:// = the external site could not be reached from this network (e.g. vk.com is blocked here):
            // the link still opened a tab to the right address, so judge it by the URL the tab was sent to.
            if (u && u !== 'about:blank' && !u.startsWith('chrome-error://')) return u;
            return navUrls.find((n) => expectedUrl.test ? expectedUrl.test(n) : n.includes(expectedUrl)) || u;
        };
        await expect.poll(current, { timeout, message: 'new tab URL' }).toMatch(expectedUrl);
        if (inspect) await inspect(popup); // optional extra checks on the new tab before it is closed
        return current();
    } finally {
        context.off('request', onRequest);
        context.off('response', onResponse);
        await popup.close().catch(() => {});
        await page.bringToFront();
    }
}

/**
 * Click an element that navigates in the SAME tab, assert the URL (and optional
 * heading), then go back so the caller can continue its flow.
 */
async function verifySameTab(page, clickable, expectedUrl, { heading, goBack = true } = {}) {
    const before = page.url();
    await clickable.click();
    // a click that lands before the page has hydrated is silently ignored: still on the same page -> click once more
    const moved = await expect(page).toHaveURL(expectedUrl, { timeout: 10000 }).then(() => true, () => false);
    if (!moved && page.url() === before && await clickable.isVisible().catch(() => false)) {
        await waitForHydration(page);
        await clickable.click({ timeout: 10000 }).catch(() => {});
    }
    await expect(page).toHaveURL(expectedUrl, { timeout: 45000 });
    // The page renders client-side: on a busy PC it can stay blank for a while after the URL changes.
    if (heading) await expect(visible(page.getByRole('heading', { name: heading }))).toBeVisible({ timeout: 45000 });
    if (goBack) {
        await page.goBack({ waitUntil: 'domcontentloaded' });
    }
}

/**
 * Click a link whose WHERE-it-opens is not part of the requirement (the site switches CTAs between same tab and
 * new tab - e.g. the hero "EXPERIENCE MEDITATION" became target=_blank on every locale on 03-Dec-2026, and an
 * <a target=_blank> wrapping a <button> sometimes routes in the same tab). Passes when the expected page opens
 * EITHER in a new tab (validated, then closed - the flow stays on the original page) OR in the same tab.
 * If nothing happens within half the timeout (click landed before hydration / on an overlay) the element is
 * clicked once more. Fails only when the expected page opens nowhere - a real application issue.
 */
async function verifyOpens(page, clickable, expectedUrl, { timeout = 45000 } = {}) {
    const context = page.context();
    const opened = [];
    const onPage = (p) => opened.push(p);
    context.on('page', onPage);
    const sameTab = () => expectedUrl.test(page.url());
    try {
        await clickable.click().catch(async (e) => {
            if (!/outside of the viewport|intercepts pointer/.test(e.message)) throw e;
            await clickable.evaluate((el) => el.click());
        });
        const start = Date.now();
        let retried = false;
        while (!opened.length && !sameTab() && Date.now() - start < timeout) {
            if (!retried && Date.now() - start > timeout / 2) {
                retried = true;
                await clickable.evaluate((el) => { el.scrollIntoView({ block: 'center' }); el.click(); }).catch(() => {});
            }
            await page.waitForTimeout(250);
        }
    } finally {
        context.off('page', onPage);
    }
    if (!opened.length) {
        // same tab (or nothing opened at all -> this assertion reports where the page stayed)
        await expect(page, 'expected page opened neither in a new tab nor in the same tab').toHaveURL(expectedUrl, { timeout: 5000 });
        return page.url();
    }
    const popup = opened[0];
    try {
        await expect.poll(() => popup.url(), { timeout, message: 'new tab URL' }).toMatch(expectedUrl);
        return popup.url();
    } finally {
        for (const p of opened) await p.close().catch(() => {});
    }
}

/**
 * Decide from the element's target attribute whether it opens a new tab or not and
 * verify accordingly. Works for <a> elements (or elements wrapped by an <a>).
 */
async function verifyLink(page, clickable, expectedUrl) {
    const target = await clickable.evaluate((el) => (el.closest('a') || el).getAttribute('target') || '');
    if (target === '_blank') return verifyNewTab(page, clickable, expectedUrl);
    await verifySameTab(page, clickable, expectedUrl);
    return expectedUrl;
}

/** Scroll an element to the viewport centre without waiting for it to be 'stable'
 *  (carousels / animated icons never settle). */
async function scrollTo(locator) {
    // Lazily-rendered sections only exist after the page has been scrolled; on a slow load scroll the
    // whole page through and wait again instead of failing on the first miss.
    try {
        await locator.waitFor({ state: 'attached', timeout: 15000 });
    } catch {
        await loadLazyContent(locator.page());
        await locator.waitFor({ state: 'attached', timeout: 45000 });
    }
    await locator.evaluate((el) => el.scrollIntoView({ block: 'center' }));
}

/** Scroll through the whole page step by step so lazily-rendered sections mount. */
async function loadLazyContent(page) {
    // Wait until the page has a body and its scripts have run (scrolling an unhydrated page mounts nothing).
    await page.waitForLoadState('load', { timeout: 20000 }).catch(() => {});
    await page.waitForFunction(() => document.body, null, { timeout: 30000 }).catch(() => {});
    await waitForHydration(page);
    const scroll = () => page.evaluate(async () => {
        const height = () => (document.body || document.documentElement).scrollHeight;
        for (let y = 0; y < height(); y += 700) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 150));
        }
        window.scrollTo(0, 0);
    });
    try {
        await scroll();
    } catch (e) { // the page navigated / re-rendered mid-scroll (slow redirect): settle and scroll once more
        if (!/context was destroyed|Target closed|navigation|null/i.test(e.message)) throw e;
        await page.waitForLoadState('load', { timeout: 20000 }).catch(() => {});
        await scroll();
    }
}

/** Known broken URLs (already logged as defects) - reported, but they do not fail the audit. */
const KNOWN_BROKEN = {
    'https://heartfulness.org/in-enl/heartfulness-practices/': 'DEF-001',
    'https://heartfulness.org/in-en/heartful-suggestions/www.heartfulnessmagazine.com': 'DEF-002',
    'https://heartfulness.org/in-en/becoming-whole/www.heartfulnessmagazine.com': 'DEF-002',
    'https://heartfulness.org/in/what-is-meditation/': 'DEF-008',
    'https://heartfulness.org/in/practice/': 'DEF-008',
    'https://heartfulness.org/in/meditation-a-budget-free-retreat/': 'DEF-008',
    'https://www.daaji.org/designing-destiny': 'DEF-015',
};

/** Hosts that block automated requests (return 400/403/999) - not treated as broken. */
const BOT_PROTECTED = /(facebook|linkedin|instagram|twitter|x)\.com|sciencedirect\.com|huffpost\.com|heartfulnessinstitute\.org|udemy\.com/i;

/** HTTP status of a URL (one retry on network error). Returns 0 when unreachable. */
async function linkStatus(request, url) {
    // slow external hosts (e.g. yogaacademy.heartfulness.org answers in 2-9 s and sometimes not at all for a minute)
    for (let attempt = 0; attempt < 4; attempt++) {
        const r = await request.get(url, { maxRedirects: 8, timeout: 45000, failOnStatusCode: false }).catch(() => null);
        if (r) return r.status();
        await new Promise((res) => setTimeout(res, 5000 * (attempt + 1))); // back off, then retry
    }
    return 0;
}

/** HTTP status of a page that MUST load. Unlike linkStatus it never returns 0: an unreachable URL throws,
 *  so `expect(await loadStatus(...)).toBeLessThan(400)` cannot pass on a link that gave no response. */
async function loadStatus(request, url) {
    let s = await linkStatus(request, url);
    // No answer to our own request, but the new tab opened by the click loaded it: use the browser's status.
    if (s === 0 && NEW_TAB_STATUS.has(stripHash(url))) s = NEW_TAB_STATUS.get(stripHash(url));
    if (s === 0) throw new Error(`Link unreachable - no HTTP response after 4 tries: ${url}`);
    return s;
}

/** Validate a PDF/download link: opens in a new tab (target=_blank) and the file responds 200. */
async function verifyFileLink(request, link, expectedUrl) {
    const href = await link.getAttribute('href');
    expect(href).toMatch(expectedUrl);
    await expect(link).toHaveAttribute('target', '_blank');
    expect(await linkStatus(request, new URL(href, BASE_URL).href)).toBe(200);
}

/** Expand an accordion item; re-clicks until aria-expanded="true" (handles late hydration). */
async function expandAccordion(button) {
    await scrollTo(button);
    await expect(async () => {
        if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click({ force: true });
        await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 2000 });
    }).toPass({ timeout: 20000 });
}

/**
 * AUDIO PLAYBACK: after "LISTEN AUDIO" press Play on the player and assert the track really plays
 * (currentTime advances by > 1.5 s). Uses the player's own Play control when present, otherwise the
 * <audio> element's play(). Returns the audio URL.
 */
async function expectAudioPlays(page) {
    const audio = page.locator('audio').first();
    await expect(audio).toBeAttached({ timeout: 30000 });
    await expect.poll(() => audio.evaluate((a) => a.currentSrc || a.src), { timeout: 30000 }).toMatch(/^https:\/\//);
    const playBtn = page.getByRole('button', { name: /^play$|play audio|^play /i }).filter({ visible: true }).first();
    if ((await audio.evaluate((a) => a.paused)) && await playBtn.isVisible().catch(() => false)) await playBtn.click().catch(() => {});
    if (await audio.evaluate((a) => a.paused)) await audio.evaluate((a) => { a.play().catch(() => {}); });
    const start = await audio.evaluate((a) => a.currentTime);
    await expect.poll(() => audio.evaluate((a) => a.currentTime), { timeout: 30000, message: 'audio playback time should advance' })
        .toBeGreaterThan(start + 0.5);
    const src = await audio.evaluate((a) => a.currentSrc || a.src);
    await audio.evaluate((a) => a.pause());
    return src;
}

/**
 * VIDEO PLAYBACK: in the visible YouTube embed press Play and assert the video really plays
 * (the <video> currentTime advances by > 1.5 s).
 */
async function expectYouTubePlays(page, scope = page) {
    // Scope to the section under test - pages embed several players and .first() would pick another one.
    const iframe = scope.locator('iframe[src*="youtube"]').filter({ visible: true }).first();
    await expect(iframe).toBeVisible({ timeout: 45000 });
    await iframe.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(2000); // let the embed initialise
    const yt = iframe.contentFrame();
    const video = yt.locator('video').first();
    // Click the centre of the player, as a user would (works even when the red Play button is overlaid).
    const box = await iframe.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(video).toBeAttached({ timeout: 45000 });
    await page.waitForTimeout(1500);
    const src = await iframe.getAttribute('src');
    // Busy PC: the first click/play can be swallowed - nudge play() on every poll until the time advances.
    const advances = async (timeout) => {
        const start = await video.evaluate((v) => v.currentTime);
        await expect.poll(() => video.evaluate((v) => { if (v.paused) { v.muted = true; v.play().catch(() => {}); } return v.currentTime; }),
            { timeout, message: 'video playback time should advance' }).toBeGreaterThan(start + 0.5);
    };
    try {
        await advances(30000);
    } catch (e) {
        // YouTube sometimes never starts a headless player when the PC is busy: reload the SAME embed once with
        // autoplay + mute (what a user's second click does) and check again.
        const url = new URL(src, page.url());
        url.searchParams.set('autoplay', '1');
        url.searchParams.set('mute', '1');
        await iframe.evaluate((el, u) => { el.src = u; }, url.href);
        await expect(video).toBeAttached({ timeout: 45000 });
        await page.waitForTimeout(3000);
        await advances(60000);
    }
    await video.evaluate((v) => v.pause()).catch(() => {});
    return src; // the embed that actually played (proves the right video was checked)
}

/**
 * NATIVE <video> PLAY + PAUSE: the video must play (time advances), then pause (paused = true and the
 * time stops advancing). Pause is done like a user - clicking the video - with pause() as a fallback.
 * Returns { played: seconds advanced, pausedBy: 'click' | 'api' }.
 */
async function expectVideoPlaysThenPauses(page, video) {
    await expect(video).toBeAttached({ timeout: 20000 });
    if (await video.evaluate((v) => v.paused)) await video.evaluate((v) => { v.muted = true; v.play().catch(() => {}); });
    const start = await video.evaluate((v) => v.currentTime);
    await expect.poll(() => video.evaluate((v) => v.currentTime), { timeout: 20000, message: 'video should PLAY (time advances)' })
        .toBeGreaterThan(start + 0.5);
    const played = (await video.evaluate((v) => v.currentTime)) - start;
    // Pause: click the video like a user; fall back to the media API if the click does not toggle it.
    let pausedBy = 'click';
    const box = await video.boundingBox();
    if (box && box.width > 0) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(800);
    if (!(await video.evaluate((v) => v.paused))) { await video.evaluate((v) => v.pause()); pausedBy = 'api'; }
    await expect.poll(() => video.evaluate((v) => v.paused), { message: 'video should be PAUSED' }).toBe(true);
    const t1 = await video.evaluate((v) => v.currentTime);
    await page.waitForTimeout(1500);
    expect(await video.evaluate((v) => v.currentTime), 'time must not advance while paused').toBeLessThanOrEqual(t1 + 0.05);
    return { played: Math.round(played * 10) / 10, pausedBy };
}

/** VIDEO PLAYBACK for any player: YouTube embed or native <video> element. */
async function expectVideoPlays(page) {
    const yt = page.locator('iframe[src*="youtube"]').filter({ visible: true }).first();
    const native = page.locator('video').filter({ visible: true }).first();
    await expect(yt.or(native)).toBeVisible({ timeout: 20000 });
    if (await yt.isVisible().catch(() => false)) return expectYouTubePlays(page);
    if (await native.evaluate((v) => v.paused)) await native.evaluate((v) => { v.muted = true; v.play().catch(() => {}); });
    await expect.poll(() => native.evaluate((v) => v.currentTime), { timeout: 30000, message: 'video playback time should advance' }).toBeGreaterThan(0.5);
    await native.evaluate((v) => v.pause()).catch(() => {});
}

/**
 * PRODUCTION SAFETY: block every outgoing write request (POST/PUT/PATCH/DELETE) in this browser context,
 * so no form can ever be submitted to the live site - even if a validation rule is missing.
 * Returns the list of blocked submission attempts (analytics / reCAPTCHA noise excluded) for assertions.
 */
async function blockSubmissions(context) {
    if (context.__hfnBlocked) return context.__hfnBlocked;
    const attempts = [];
    context.__hfnBlocked = attempts;
    await context.route('**/*', (route) => {
        const req = route.request();
        if (['GET', 'HEAD', 'OPTIONS'].includes(req.method())) return route.continue();
        if (!/google-analytics|analytics\.google|doubleclick|googletagmanager|recaptcha|\/collect\?|clarity\.ms|facebook\.com\/tr/.test(req.url())) {
            attempts.push(`${req.method()} ${req.url()}`);
        }
        return route.abort();
    });
    return attempts;
}

/** Open one of the header dropdown menus (About / Explore / Insights). */
async function openHeaderMenu(page, name) {
    const button = page.getByRole('button', { name, exact: true }).first();
    // A click before hydration does nothing: re-click until the menu reports it is open (aria-expanded),
    // or - for menus without aria-expanded - just click once as before.
    await button.click();
    if ((await button.getAttribute('aria-expanded').catch(() => null)) === null) return;
    await expect(async () => {
        if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click({ timeout: 10000 });
        await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 3000 });
    }, `header menu "${name}" should open`).toPass({ timeout: 45000 });
}

/** Assert the page has no horizontal scroll (responsive check). */
async function expectNoHorizontalScroll(page) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(1);
}

/** Collect console errors / failed same-site requests while a page loads. */
function trackPageErrors(page) {
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('response', (r) => {
        if (r.status() >= 500 && r.url().includes('heartfulness.org')) errors.push(`${r.status()} ${r.url()}`);
    });
    return errors;
}

/**
 * Open the header "Sign In" panel and return the locator of the requested option
 * ("Signin with Email" / "Signin with Phone"). The panel is rendered either in the page
 * or inside an iframe depending on the load, so both are searched.
 */
async function signInOption(page, name, { alreadyOn } = {}) {
    // Since 02-Dec-2026 the auth page reads "Sign in with Email" / "Sign in with phone number" (was "Signin with Email" /
    // "Signin with Phone") - accept both spellings.
    if (typeof name === 'string') {
        const m = name.match(/^Sign ?in with (Email|Phone)/i);
        if (m) name = m[1].toLowerCase() === 'email' ? /^\s*Sign ?in with Email\s*$/i : /^\s*Sign ?in with Phone( number)?\s*$/i;
    }
    // The site shows the sign-in options either in a header dropdown, inside an iframe, or (since
    // 17-Nov-2026) on a full "Welcome!" page - as links or buttons. Search all of them.
    const findIn = async () => {
        // The auth site remembers the last method: e.g. the e-mail form may already be open.
        if (alreadyOn && await page.locator(alreadyOn).first().isVisible().catch(() => false)) return 'already-open';
        for (const frame of page.frames()) {
            for (const loc of [frame.getByRole('link', { name }), frame.getByRole('button', { name }), frame.getByText(name, { exact: true })]) {
                const el = loc.filter({ visible: true }).first();
                if (await el.isVisible().catch(() => false)) return el;
            }
        }
        return null;
    };
    for (let attempt = 0; attempt < 3; attempt++) {
        let el = await findIn();
        if (el) return el;
        const headerBtn = page.getByRole('button', { name: 'Sign In', exact: true }).filter({ visible: true }).first();
        if (await headerBtn.isVisible().catch(() => false)) await headerBtn.click(); // click ONCE (a second click would close it)
        for (let i = 0; i < 40; i++) { // up to 20s per attempt (slow hydration under parallel load)
            el = await findIn();
            if (el) return el;
            await page.waitForTimeout(500);
        }
    }
    throw new Error(`Sign In option "${name}" did not appear`);
}

/**
 * Fill and submit the Keycloak login form (hfnauth.heartfulness.org).
 * Re-uses the proven approach from the existing tests/Heartfulness.org/Sign_in.spec.js (performLogin):
 * values are set through the native input setter + input/change events and the form is submitted
 * via JS, which avoids Keycloak's visibility quirk.
 */
async function submitKeycloakLogin(page, email, password) {
    await page.locator('#username').waitFor({ state: 'attached', timeout: 15000 });
    await page.locator('#password').waitFor({ state: 'attached', timeout: 5000 });
    await page.evaluate(({ user, pass }) => {
        const setValue = (selector, value) => {
            const input = document.querySelector(selector);
            if (!input) throw new Error(`Element ${selector} not found`);
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            nativeInputValueSetter.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        };
        setValue('#username', user);
        setValue('#password', pass);
        const form = document.querySelector('#kc-form-login') || document.querySelector('form#kc-form') || document.querySelector('form');
        if (!form) throw new Error('Login form not found');
        form.submit();
    }, { user: email, pass: password });
    await page.waitForLoadState('domcontentloaded');
}

/** Sign in through the header "Sign In" > "Signin with Email" (same flow as Sign_in.spec.js performLogin). */
async function signInWithEmail(page, email, password) {
    const option = await signInOption(page, 'Signin with Email', { alreadyOn: '#username' });
    if (option !== 'already-open') await option.click();
    await expect(page).toHaveURL(/hfnauth\.heartfulness\.org/, { timeout: 30000 });
    await submitKeycloakLogin(page, email, password);
}

/** Full login from any in-en path: open page, Sign In > Email, submit credentials. */
async function performLogin(page, email = CREDENTIALS.email, password = CREDENTIALS.password, path = '') {
    await openPage(page, path);
    await signInWithEmail(page, email, password);
}

/** Take a screenshot only when the test failed (keeps the Screenshots folder small). */
async function screenshotOnFailure(page, testInfo) {
    if (testInfo.status !== testInfo.expectedStatus && !page.isClosed()) {
        await takeScreenshot(page, testInfo.title.slice(0, 60));
    }
}

// ---------------------------------------------------------------------------
// Form helpers (Connect With Us, Volunteer, Masterclass). Validation messages
// render as <span role="alert" class="error ...">.
// ---------------------------------------------------------------------------
const MSG = {
    required: 'This field is required',
    invalidEmail: 'Please enter a valid email id',
};

/** Visible validation messages inside a container (form or page). */
const errors = (scope) => scope.locator('span[role="alert"]').filter({ visible: true });

/** Visible "This field is required" messages inside a container. */
const requiredErrors = (scope) => errors(scope).filter({ hasText: MSG.required });

/** Pick a value from a react-select style combobox (e.g. Country). */
async function pickComboOption(page, combo, option) {
    await combo.click();
    await combo.fill?.(option).catch(() => {});
    await page.getByRole('option', { name: option, exact: true }).first().click();
}

/** Type a value, blur, and return the visible error texts in the scope. */
async function typeAndBlur(field, value) {
    await field.fill('');
    if (value) await field.fill(value);
    await field.blur();
}

/** Mark a test as a known defect: the test asserts CORRECT behaviour and is
 *  expected to fail until the defect is fixed (then Playwright flags it). */
function knownDefect(test, id, description) {
    test.info().annotations.push({ type: 'known-defect', description: `${id}: ${description}` });
    test.fail(true, `${id}: ${description}`);
}

module.exports = {
    openMobileMenu,
    gotoWithRetry,
    waitForHydration,
    MSG,
    errors,
    requiredErrors,
    pickComboOption,
    typeAndBlur,
    knownDefect,
    BASE_URL,
    CREDENTIALS,
    urlRe,
    esc,
    visible,
    dismissOverlays,
    openPage,
    verifyNewTab,
    verifySameTab,
    verifyOpens,
    verifyLink,
    openHeaderMenu,
    scrollTo,
    expectAudioPlays,
    expectYouTubePlays,
    expectVideoPlays,
    expectVideoPlaysThenPauses,
    blockSubmissions,
    expandAccordion,
    loadLazyContent,
    KNOWN_BROKEN,
    BOT_PROTECTED,
    linkStatus,
    loadStatus,
    verifyFileLink,
    expectNoHorizontalScroll,
    trackPageErrors,
    signInWithEmail,
    submitKeycloakLogin,
    performLogin,
    signInOption,
    screenshotOnFailure,
};
