// Helpers for the HFN Books suite (https://awsstaging.heartfulness.org/books). Re-uses the shared Heartfulness.org helpers.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const C = require('./catalogue');

/** Hosts that refuse scripted requests (400 / 403 / 999) - their links are checked for URL + target only. */
const BOT_PROTECTED = /(facebook|linkedin|instagram|twitter|x|whatsapp)\.com|udemy\.com/i;

/** Open a Books page (slug '' = Books home) and wait until the header has hydrated. */
async function openBooks(page, slug = '') {
    const res = await H.gotoWithRetry(page, C.pageUrl(slug));
    await page.getByRole('button', { name: /^about$/i }).first().waitFor({ state: 'visible', timeout: 30000 })
        .catch(() => page.locator('h1').first().waitFor({ timeout: 20000 }));
    await H.waitForHydration(page);
    return res;
}

/** Every link on the page: { href (as written), url (absolute), text, target, visible }. */
async function allLinks(page) {
    return page.evaluate(() => [...document.querySelectorAll('a')].map((a) => {
        const r = a.getBoundingClientRect();
        return { href: a.getAttribute('href'), url: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(),
            target: a.getAttribute('target') || '', visible: r.width > 0 && r.height > 0, footer: !!a.closest('footer'), header: !!a.closest('header') };
    }));
}

/** Scroll through the page so lazy sections and images render; then wait for images to finish. */
async function loadAll(page) {
    await H.loadLazyContent(page);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
}

/** Broken images: loaded (complete) with zero natural width. */
async function brokenImages(page) {
    await loadAll(page);
    return page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc));
}

/** HTTP status of a URL; amazon answers 503 to scripts now and then - try it a second time. */
async function status(request, url) {
    let s = await H.linkStatus(request, url);
    if ((s === 503 || s === 0) && /amazon\.|amzn\./.test(url)) { await new Promise((r) => setTimeout(r, 3000)); s = await H.linkStatus(request, url); }
    return s;
}

/** Check many URLs (8 at a time). Returns [{url, status}] of the ones that FAILED (>= 400 or no answer). */
async function failingUrls(request, urls) {
    const list = [...new Set(urls)].filter((u) => /^https?:/.test(u) && !BOT_PROTECTED.test(new URL(u).hostname));
    const bad = [];
    for (let i = 0; i < list.length; i += 8) {
        const chunk = list.slice(i, i + 8);
        const res = await Promise.all(chunk.map(async (u) => ({ url: u, status: await status(request, u) })));
        bad.push(...res.filter((r) => r.status === 0 || r.status >= 400));
    }
    return bad;
}

/** A downloaded file is a PDF (HTTP 200 and %PDF header). */
async function expectPdf(request, url) {
    const r = await request.get(url, { timeout: 60000, failOnStatusCode: false });
    expect(r.status(), `PDF ${url}`).toBe(200);
    const head = (await r.body()).subarray(0, 5).toString('latin1');
    expect(head, `file at ${url} should be a PDF`).toBe('%PDF-');
}

/** Hover a header menu button and return the visible link with the given name. */
async function headerMenuLink(page, menu, item) {
    const btn = page.locator('header').getByRole('button', { name: new RegExp('^' + H.esc(menu) + '$', 'i') }).first();
    const link = page.getByRole('link', { name: new RegExp('^' + H.esc(item) + '$', 'i') }).filter({ visible: true }).first();
    await expect(async () => {
        await page.mouse.move(5, 500);
        await btn.hover();
        await expect(link).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
    return link;
}

/** Position of the carousel a control (dot / Next / Previous button) belongs to: the CSS transform of its slide track.
 *  The dots never change their own look on this site - only the track moves (translate3d). */
async function carouselPosition(control) {
    return control.evaluate((btn) => {
        for (let p = btn.parentElement; p; p = p.parentElement) {
            const track = [...p.querySelectorAll('*')].find((e) => e.style && /translate/.test(e.style.transform || ''));
            if (track) return track.style.transform;
        }
        return null;
    });
}

/** Case-insensitive exact-text RegExp (the site lower-cases accessible names: "about", "events"). */
const ci = (s) => new RegExp('^' + H.esc(s) + '$', 'i');

module.exports = { ci, ...C, H, BOT_PROTECTED, openBooks, allLinks, loadAll, brokenImages, status, failingUrls, expectPdf, headerMenuLink, carouselPosition };
