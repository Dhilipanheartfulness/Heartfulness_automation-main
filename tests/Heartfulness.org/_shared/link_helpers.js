// Link / image / PDF / carousel helpers shared by the application suites (HFN_Schools, HFN_Gitopadesh ...).
// Moved here from tests/HFN_Books/books.js on 10-Dec-2026 when HFN_Books was replaced by tests/Books.
const { expect } = require('@playwright/test');
const H = require('./hfn');

/** Hosts that refuse scripted requests (400 / 403 / 999) - their links are checked for URL + target only. */
const BOT_PROTECTED = /(facebook|linkedin|instagram|twitter|x|whatsapp)\.com|udemy\.com/i;

/** Every link on the page: { href (as written), url (absolute), text, target, visible, footer, header }. */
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

/** Position of the carousel a control (dot / Next / Previous button) belongs to: the CSS transform of its slide track. */
async function carouselPosition(control) {
    return control.evaluate((btn) => {
        for (let p = btn.parentElement; p; p = p.parentElement) {
            const track = [...p.querySelectorAll('*')].find((e) => e.style && /translate/.test(e.style.transform || ''));
            if (track) return track.style.transform;
        }
        return null;
    });
}

/** Case-insensitive exact-text RegExp. */
const ci = (s) => new RegExp('^' + H.esc(s) + '$', 'i');

module.exports = { ci, H, BOT_PROTECTED, allLinks, loadAll, brokenImages, status, failingUrls, expectPdf, carouselPosition };
