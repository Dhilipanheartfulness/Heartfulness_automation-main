// Helpers for the Daaji.org suite (https://staging.daaji.org - Next.js / React site, header with hover menus,
// listing pages with client-side pagination, Year / Sort filters). Generic helpers come from tests/Heartfulness.org/_shared/hfn.js.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const C = require('./catalogue');
const { T, KD } = C;

const NOT_FOUND = /Page Not Found/i;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pathOf = (url) => { try { const x = new URL(url); return decodeURI(x.pathname).replace(/\/$/, '') || '/'; } catch { return url; } };
/** URL regex for a site path (optional trailing slash / query). */
const urlFor = (p) => new RegExp('^' + esc(C.BASE) + esc(p === '/' ? '' : p) + '/?(\\?.*)?(#.*)?$');

/** Open a page of the site and wait until React has taken over (clicks before hydration are lost). */
/**
 * page.goto for this site: waits for the HTML (DOMContentLoaded), not the "load" event - several pages keep loading
 * large images / videos for 20-60 s although they are ready to use. Retries once on a slow moment.
 */
async function goto(page, url) {
    try {
        return await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    } catch (e) {
        if (!/Timeout|ERR_|net::|interrupted/i.test(e.message)) throw e;
        await page.waitForTimeout(3000);
        return page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    }
}

async function open(page, p = '/') {
    const res = await goto(page, C.u(p));
    await expect(page.locator('header').first()).toBeVisible({ timeout: 45000 });
    await H.waitForHydration(page, 'header button', 30000);
    return res;
}

/** The page is a real page (not the 404 page). */
async function expectNotFoundAbsent(page, what = page.url()) {
    await expect(page, `${what}: not "Page Not Found"`).not.toHaveTitle(NOT_FOUND, { timeout: 20000 });
    await expect(page.getByRole('heading', { name: /^404$|Page Not Found/i }), `${what}: no 404 heading`).toHaveCount(0);
}

/**
 * A text regex that tolerates the whitespace / line breaks around and inside an element's text: Playwright's hasText regex is
 * tested against the raw textContent ("\n   About Daaji\n  "), so ^...$ anchors never match without this.
 */
const loose = (text) => {
    if (!(text instanceof RegExp)) return new RegExp(esc(String(text)).replace(/\s+/g, '\\s+'));
    return new RegExp(text.source.replace(/^\^/, '^\\s*').replace(/\$$/, '\\s*$').replace(/ /g, '\\s+'), text.flags);
};
/** Heading (h1-h3, attached - may be lazy / off screen) matching text. */
const anyHeading = (page, text) => page.locator('h1,h2,h3').filter({ hasText: loose(text) }).first();
/** Visible heading (h1-h3) matching text. */
const heading = (page, text) => page.locator('h1,h2,h3').filter({ hasText: loose(text) }).filter({ visible: true }).first();

const header = (page) => page.locator('header').first();
const footer = (page) => page.locator('footer').last();
/** Same-tab header link by its text. */
const headerLink = (page, name) => header(page).getByRole('link', { name, exact: true }).filter({ visible: true }).first();
/** Header hover-menu button (Wisdom / Publications). */
const menuButton = (page, name) => header(page).getByRole('button', { name, exact: true }).filter({ visible: true }).first();

/** Hover a header menu until its entries show; returns the menu box. */
async function openMenu(page, name) {
    const btn = menuButton(page, name);
    const box = btn.locator('xpath=..');
    const first = box.getByRole('link', { name: C.MENUS[name][0][0], exact: true });
    await expect(async () => {
        await page.mouse.move(5, 500);
        await btn.hover({ timeout: 5000 });
        await expect(first).toBeVisible({ timeout: 2500 });
    }, `menu "${name}" should open on hover`).toPass({ timeout: 30000 });
    return box;
}

/** Footer link by text inside the footer. */
const footerLink = (page, name) => footer(page).locator('a').filter({ hasText: loose(new RegExp('^' + esc(name) + '$')) }).first();

/**
 * Click a same-tab link/button and check where it lands: the URL (regex or site path), not the 404 page, optional heading.
 * Re-clicks once when the first click was swallowed (page still hydrating).
 */
async function clickTo(page, clickable, target, { heading: hd, what = '' } = {}) {
    const re = typeof target === 'string' ? urlFor(target) : target;
    const before = page.url();
    await clickable.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
    await clickable.click({ timeout: 15000 });
    try {
        await expect(page).toHaveURL(re, { timeout: 15000 });
    } catch (e) {
        if (page.url() !== before) throw e;
        await H.waitForHydration(page);
        await clickable.click({ timeout: 15000 });
        await expect(page, what).toHaveURL(re, { timeout: 45000 });
    }
    if (page.url().startsWith(C.BASE)) {
        await expectNotFoundAbsent(page, what || page.url());
        if (hd) await expect(heading(page, hd), `${what} heading`).toBeVisible({ timeout: 30000 });
    }
}

/** A link that opens a NEW TAB: check its URL and close the tab (nothing is done on the other site). */
async function newTab(page, clickable, expected) {
    await expect(clickable).toHaveAttribute('target', '_blank');
    return H.verifyNewTab(page, clickable, expected);
}

/** Scroll through the whole page so lazy sections / images mount (does not wait for the slow "load" event). */
async function scrollAll(page) {
    await page.waitForFunction(() => document.body, null, { timeout: 30000 }).catch(() => {});
    await page.evaluate(async () => {
        const height = () => (document.body || document.documentElement).scrollHeight;
        for (let y = 0; y < height(); y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
        window.scrollTo(0, 0);
    }).catch(() => {});
}

/** Every <img> on the page that failed to load (after lazy content). */
async function brokenImages(page) {
    await scrollAll(page);
    await page.waitForTimeout(1500);
    return page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && (i.currentSrc || i.src) && !/^data:/.test(i.currentSrc || i.src)
        && i.offsetParent !== null).map((i) => i.currentSrc || i.src));
}

/** All links of the page: [{ text, href (absolute), target, zone }]. */
const links = (page) => page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => ({
    text: (a.innerText || a.getAttribute('aria-label') || a.querySelector('img')?.alt || '').trim().replace(/\s+/g, ' '),
    href: a.href, raw: a.getAttribute('href'), target: a.target || '', visible: !!(a.offsetWidth || a.offsetHeight),
    zone: a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : 'main',
})));

/** HTTP status of many URLs (parallel, follows redirects; bot-protected hosts -> 'bot'). */
async function statuses(request, urls, parallel = 8) {
    const out = {};
    const list = [...new Set(urls)];
    let i = 0;
    await Promise.all(Array.from({ length: parallel }, async () => {
        while (i < list.length) {
            const url = list[i++];
            if (H.BOT_PROTECTED.test(url) || /(amazon\.in|amzn\.in|audible\.in|youtube\.com|youtu\.be|play\.google\.com|apps\.apple\.com|app\.link|x\.com|twitter\.com|timesofindia|spotify\.com)/i.test(url)) { out[url] = 'bot'; continue; }
            out[url] = await H.linkStatus(request, url).catch(() => 0);
        }
    }));
    return out;
}

// ---------------------------------------------------------------- listing pages
/** Unique detail-page links (absolute) of cards on the current listing page, in page order. */
const cardLinks = (page, prefix) => page.evaluate((pre) => [...new Set([...document.querySelectorAll('a[href]')]
    .filter((a) => !a.closest('header') && !a.closest('footer') && a.offsetWidth && new URL(a.href).pathname.startsWith(pre) && new URL(a.href).pathname.length > pre.length)
    .map((a) => a.href))], prefix);
/** Cards of the listing: text + href (for dates / titles). */
const cards = (page, prefix) => page.evaluate((pre) => {
    const seen = new Map();
    for (const a of document.querySelectorAll('a[href]')) {
        if (a.closest('header') || a.closest('footer') || !a.offsetWidth) continue;
        const p = new URL(a.href).pathname;
        if (!p.startsWith(pre) || p.length <= pre.length) continue;
        // the card = the largest ancestor of the link that holds no link to ANOTHER detail page of the listing
        const other = (el) => [...el.querySelectorAll('a[href]')].some((x) => { const q = new URL(x.href).pathname; return q !== p && q.startsWith(pre) && q.length > pre.length; });
        let card = a;
        while (card.parentElement && card.parentElement !== document.body && !other(card.parentElement)) card = card.parentElement;
        const prev = seen.get(a.href) || { href: a.href, text: '', title: '' };
        const t = card.innerText.replace(/\s+/g, ' ').trim();
        if (t.length > prev.text.length) prev.text = t;
        const h = card.querySelector('h2,h3,h4');
        if (h) prev.title = h.innerText.replace(/\s+/g, ' ').trim();
        seen.set(a.href, prev);
    }
    return [...seen.values()];
}, prefix);

/** Wait until the listing shows cards (client-rendered); returns the card links. */
async function listReady(page, prefix, min = 1) {
    let list = [];
    await expect(async () => {
        list = await cardLinks(page, prefix);
        expect(list.length, `cards linking to ${prefix}`).toBeGreaterThanOrEqual(min);
    }, `listing ${prefix} should show cards`).toPass({ timeout: 45000 });
    return list;
}

/** Pagination buttons. */
const pager = (page) => ({
    next: page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true }).first(),
    prev: page.getByRole('button', { name: 'Previous', exact: true }).filter({ visible: true }).first(),
    num: (n) => page.getByRole('button', { name: String(n), exact: true }).filter({ visible: true }).first(),
    numbers: () => page.locator('button').filter({ visible: true }).evaluateAll((bs) => bs.map((b) => b.innerText.trim()).filter((t) => /^\d+$/.test(t)).map(Number)),
});

/** Click a pagination control and wait until the cards change. */
async function turnPage(page, prefix, control) {
    const before = (await cardLinks(page, prefix)).join('|');
    await expect(async () => {
        if ((await cardLinks(page, prefix)).join('|') === before) await control.click({ timeout: 5000 });
        await expect.poll(async () => (await cardLinks(page, prefix)).join('|'), { timeout: 5000 }).not.toBe(before);
    }, 'the page of cards should change').toPass({ timeout: 45000 });
    return listReady(page, prefix);
}

/** Choose a value of a listing <select name=Year|Sort> and wait for the list to settle. */
async function choose(page, name, value) {
    const sel = page.locator(`select[name="${name}"]`).filter({ visible: true }).first();
    await sel.selectOption(value);
    await page.waitForTimeout(1500);
    await H.waitForHydration(page);
}
/** Year options of a listing (without "All"). */
const yearOptions = (page) => page.locator('select[name="Year"]').first().evaluate((s) => [...s.options].map((o) => o.value).filter((v) => /^\d{4}$/.test(v)));

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
/** First "DD Mon YYYY" date in a card text -> Date (null when none). */
function cardDate(text) {
    const m = String(text).match(/\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(\d{4})\b/i);
    return m ? new Date(Number(m[3]), MONTHS[m[2].slice(0, 3).toLowerCase()], Number(m[1])) : null;
}

/** Breadcrumb links (Home > Section) of a detail page. */
const breadcrumb = (page) => page.locator('nav[aria-label="Breadcrumb"]').first();
/** Breadcrumb link by its text (case-insensitive: the site writes "From The Desk of Daaji"). */
const crumbLink = (page, name) => breadcrumb(page).getByRole('link', { name: new RegExp('^\\s*' + esc(name) + '\\s*$', 'i') }).first();

/**
 * The content block of a home / about section: on this site the heading sits in its own <section> and the cards / photos
 * are in the NEXT <section>. Returns that block's links { href, raw, target, text, visible } and images { src, ok, visible }.
 */
const sectionContent = (page, title) => page.evaluate((t) => {
    const h = [...document.querySelectorAll('h2,h3')].find((x) => x.innerText.replace(/\s+/g, ' ').trim() === t);
    if (!h) return null;
    let sec = h.closest('section') || h.parentElement;
    while (sec.parentElement && sec.parentElement.closest('section')) sec = sec.parentElement.closest('section');
    const block = sec.querySelectorAll('img').length + sec.querySelectorAll('a[href]').length >= 2 ? sec : (sec.nextElementSibling || sec);
    return {
        links: [...block.querySelectorAll('a[href]')].map((a) => ({ href: a.href, raw: a.getAttribute('href'), target: a.target || '', text: a.innerText.trim(), visible: !!(a.offsetWidth || a.offsetHeight) })),
        images: [...block.querySelectorAll('img')].map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, visible: !!i.offsetWidth })),
    };
}, title);

/** Collect page errors (React error #418 is DEF-DJ-JS-1). */
function pageErrors(page) {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    return errors;
}

/** Live sitemap paths. */
async function liveSitemap(request) {
    const r = await request.get(C.u('/sitemap.xml'), { timeout: 60000 });
    expect(r.status(), 'sitemap.xml').toBe(200);
    return [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim().replace(C.BASE, '') || '/');
}

/**
 * Open one sitemap page in the browser and check it like a visitor would. Returns a list of problems (empty = fine).
 * Checks: HTTP status, final URL, not the 404 page, title, a visible main heading, header + footer, images, breadcrumb links.
 */
async function checkPage(page, p, { request } = {}) {
    const problems = [];
    let res;
    try { res = await goto(page, C.u(p)); } catch (e) { return [`${p}: did not load (${String(e.message).split('\n')[0]})`]; }
    const status = res ? res.status() : 0;
    if (status !== 200) problems.push(`${p}: HTTP ${status}`);
    await page.locator('header').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => problems.push(`${p}: no header`));
    const title = await page.title();
    if (NOT_FOUND.test(title)) return [...problems, `${p}: "Page Not Found" (final URL ${page.url()})`];
    if (pathOf(page.url()).toLowerCase() !== pathOf(C.u(p)).toLowerCase()) problems.push(`${p}: ended at ${page.url()}`);
    if (!title.trim() && p !== '/masterclass') problems.push(`${p}: empty <title>`); // masterclass = DEF-DJ-SEO-1
    const info = await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        // main heading: any visible h1-h3 outside header / footer (pages without an H1 are DEF-DJ-SEO-2, judged in DJ-SEO-002)
        const hs = [...document.querySelectorAll('h1,h2,h3')].filter((h) => vis(h) && !h.closest('header') && !h.closest('footer')).map((h) => h.innerText.trim()).filter(Boolean);
        // visible text of the page body without the header and footer
        const len = (el) => (el ? (el.innerText || '').replace(/\s+/g, ' ').trim().length : 0);
        const text = Math.max(0, len(document.body) - [...document.querySelectorAll('header, footer')].reduce((n, e) => n + len(e), 0));
        return { hs, text, footer: !!document.querySelector('footer'), crumbs: [...document.querySelectorAll('nav[aria-label="Breadcrumb"] a[href]')].map((a) => a.href) };
    });
    if (!info.hs.length) problems.push(`${p}: no visible heading`);
    if (!info.footer) problems.push(`${p}: no footer`);
    // video pages are title + video (the player itself is judged in DJ-WIS-004 / DEF-DJ-VID-1)
    if (info.text < 80 && !['/live-sessions', '/public-appearance-travel-schedule', '/gallery'].includes(p) && !p.startsWith('/wisdom/videos/')) problems.push(`${p}: almost no content (${info.text} characters outside header / footer)`);
    const broken = await brokenImages(page).catch(() => []);
    if (broken.length) problems.push(`${p}: ${broken.length} broken image(s): ${broken.slice(0, 3).join(', ')}`);
    if (request) {
        for (const c of info.crumbs) {
            const s = await H.linkStatus(request, c).catch(() => 0);
            if (s !== 200) problems.push(`${p}: breadcrumb ${c} -> HTTP ${s}`);
        }
    }
    return problems;
}

module.exports = { H, C, T, KD, expect, esc, loose, anyHeading, crumbLink, sectionContent, goto, scrollAll, pathOf, urlFor, NOT_FOUND, open, expectNotFoundAbsent, heading, header, footer, headerLink, menuButton, openMenu, footerLink,
    clickTo, newTab, brokenImages, links, statuses, cardLinks, cards, listReady, pager, turnPage, choose, yearOptions, cardDate, breadcrumb, pageErrors, liveSitemap, checkPage };
