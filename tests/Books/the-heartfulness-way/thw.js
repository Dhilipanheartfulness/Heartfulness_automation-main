// Helpers for the "The Heartfulness Way" book page suite. Re-uses the shared Heartfulness.org helpers.
// Header and footer are out of scope: every locator here is scoped to a section of the page body.
const { expect } = require('@playwright/test');
const H = require('../../Heartfulness.org/_shared/hfn');
const BK = require('../books');
const C = require('./catalogue');

/** Open the book page and wait until it is ready (H1 + carousels rendered). */
async function openPage(page) {
    const res = await H.gotoWithRetry(page, C.PAGE, 90000);
    await expect(page.locator('h1')).toHaveText(C.BOOK.title, { timeout: 30000 });
    // hydrated: the carousel script has positioned its tracks (the server HTML has the buttons but no handlers yet)
    await expect(page.locator('.overflow-hidden > div[style*="translate3d"]').first()).toBeAttached({ timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    return res;
}

/** The block of the page that holds the given heading (smallest div.container around it). */
const section = (page, heading) => page.locator('div.container').filter({ has: page.getByRole('heading', { name: heading, exact: true }) }).last();
/** A block around a text (innermost div holding it). */
const blockOf = (page, text) => page.locator('div').filter({ has: page.getByText(text, { exact: true }) }).last();

// ---------- carousels ----------
const prevBtn = (sec) => sec.getByRole('button', { name: 'Previous slide' });
const nextBtn = (sec) => sec.getByRole('button', { name: 'Next slide' });
const dots = (sec) => sec.locator('button[aria-label^="Go to slide"]');
const slides = (sec) => sec.locator('.overflow-hidden').first().locator('xpath=./div/div');

/**
 * State of a carousel: { visible: [names of the slides fully inside the viewport], all: [every slide name], active: index of the
 * highlighted dot (the one whose colour differs from the others, -1 if none / several), dots, prev, next (enabled?) }.
 * A slide's name = its first h3.
 */
async function state(sec) {
    return sec.evaluate((s) => {
        const vp = s.querySelector('.overflow-hidden');
        const v = vp.getBoundingClientRect();
        const list = [...vp.firstElementChild.children];
        const name = (el) => (el.querySelector('h3') || {}).innerText?.trim() || (el.querySelector('img') || {}).alt || '';
        // a slide's box includes its gutter padding - take it off (not the card's own box: it grows 2% on hover)
        const visible = list.filter((el) => {
            const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
            const left = r.left + parseFloat(cs.paddingLeft); const right = r.right - parseFloat(cs.paddingRight);
            return r.width > 0 && left >= v.left - 2 && right <= v.right + 2;
        }).map(name);
        // active dot = the coloured one (inactive dots are grey: r = g = b)
        const coloured = [...s.querySelectorAll('button[aria-label^="Go to slide"]')].map((d) => {
            const [r, g, b] = (getComputedStyle(d).backgroundColor.match(/\d+/g) || []).map(Number);
            return !(r === g && g === b);
        });
        const on = coloured.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
        const btn = (l) => s.querySelector(`button[aria-label="${l}"]`);
        return { visible, all: list.map(name), dots: coloured.length, active: on.length === 1 ? on[0] : -1,
            prev: !btn('Previous slide').disabled, next: !btn('Next slide').disabled };
    });
}
/**
 * Scroll a carousel into view and wait until it has settled: the carousel re-measures itself after load / resize (the
 * number of dots changes, e.g. 4 -> 2), so wait for cards on screen, one active dot and the same state twice in a row.
 */
async function ready(sec) {
    await sec.scrollIntoViewIfNeeded();
    let last = '';
    await expect.poll(async () => {
        const s = await state(sec);
        const key = JSON.stringify(s);
        const ok = s.visible.length > 0 && s.active >= 0 && key === last;
        last = key;
        return ok;
    }, { message: 'carousel ready', timeout: 20000, intervals: [400] }).toBe(true);
    return state(sec);
}
/** Wait until the carousel shows something else than `before` (the slide animation has run) and return the new state. */
async function moved(sec, before, message) {
    // changed AND the same twice in a row (the slide animation has finished)
    let last = '';
    await expect.poll(async () => {
        const s = await state(sec);
        const key = JSON.stringify(s);
        const ok = s.visible.join('|') !== before.visible.join('|') && s.visible.length === before.visible.length && key === last;
        last = key;
        return ok;
    }, { message, timeout: 10000, intervals: [300] }).toBe(true);
    return state(sec);
}
/** Click an element of a carousel and return the settled state (unchanged state allowed). */
async function clickAndSettle(sec, locator) {
    await locator.click();
    await sec.page().waitForTimeout(400);
    return settle(sec);
}
/** Wait until the carousel stops moving (same state three reads in a row, 300 ms apart - a long jump takes over a second). */
async function settle(sec) {
    const keys = [];
    await expect.poll(async () => {
        keys.push(JSON.stringify(await state(sec)));
        return keys.length >= 3 && keys.slice(-3).every((k) => k === keys[keys.length - 1]);
    }, { message: 'carousel settled', timeout: 10000, intervals: [300] }).toBe(true);
    return state(sec);
}

// ---------- share ----------
/** Record navigator.share / clipboard / window.open instead of really sharing. withShare=false removes navigator.share (desktop Firefox). */
async function stubShare(context, { withShare = true } = {}) {
    await context.addInitScript((withShare) => {
        window.__shared = [];
        if (withShare) {
            navigator.share = (d) => { window.__shared.push({ share: d }); return Promise.resolve(); };
            navigator.canShare = () => true;
        } else {
            try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (e) { /* ignore */ }
            Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
        }
        if (navigator.clipboard) navigator.clipboard.writeText = (t) => { window.__shared.push({ copy: t }); return Promise.resolve(); };
        window.open = (u) => { window.__shared.push({ open: String(u) }); return null; };
    }, withShare);
}
const shared = (page) => page.evaluate(() => window.__shared || []);
const shareIcon = (page) => page.locator('svg.lucide-share2').first();

// ---------- checks ----------
/** All <img> inside a locator have loaded (naturalWidth > 0) - lazy images are scrolled into view first. Returns the broken ones. */
async function brokenImages(scope) {
    const imgs = scope.locator('img');
    for (let i = 0; i < await imgs.count(); i++) await imgs.nth(i).scrollIntoViewIfNeeded().catch(() => {});
    await scope.page().waitForTimeout(800);
    return imgs.evaluateAll((list) => list.filter((i) => i.getBoundingClientRect().width > 0 && (!i.complete || i.naturalWidth === 0)).map((i) => i.alt || i.src));
}
/** Failing requests to the site's own host: ["404 GET /path"]. */
function trackOwnErrors(page) {
    const errs = [];
    page.on('response', (r) => { try { if (r.status() >= 400 && new URL(r.url()).host === C.HOST) errs.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); } catch (e) { /* ignore */ } });
    return errs;
}
/** HTTP status of a URL (redirects followed, 0 = no answer). */
async function status(page, url) {
    for (let i = 0; i < 2; i++) {
        const r = await page.request.get(url, { timeout: 45000, maxRedirects: 10 }).catch(() => null);
        if (r) return r.status();
    }
    return 0;
}
/** Words of a book title that its URL slug should contain (at least one). */
const titleWords = (title) => title.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !['book', 'with'].includes(w));

/**
 * A link that opens another page / site in a NEW TAB is checked WITHOUT opening it (agreed 10-Dec-2026: external sites such
 * as Amazon are not automated): it points to the expected address and has target="_blank". Returns the absolute URL.
 */
/** Link to another site / tab: only its address and target=_blank are checked, never opened (same check as the books list). Returns the full URL. */
async function linkTo(link, re) {
    await BK.linkTo(link, re);
    return link.evaluate((a) => a.href);
}

module.exports = { linkTo, clickToStore: BK.clickToStore,
    H, C, T: C.T, KD: C.KD, openPage, section, blockOf, prevBtn, nextBtn, dots, slides, state, ready, moved, clickAndSettle, settle,
    stubShare, shared, shareIcon, brokenImages, trackOwnErrors, status, titleWords,
};
