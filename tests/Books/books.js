// Helpers for the Books suite (https://awsstaging.heartfulness.org/books). Re-uses the shared Heartfulness.org helpers.
// Header and footer are out of scope: every locator here is scoped to the page body (header / footer excluded).
// Links to other sites: linkTo() checks their address and new-tab setting. Order / Buy Now and the Amazon / HFN Life store links are
// also clicked (user, 11-Dec-2026): clickToStore() checks the new tab lands on this book's product page, then closes it - nothing is done on the store.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const C = require('./catalogue');

/** Open a Books page (slug '' = books list) and wait until it has rendered (H1 + hydrated). */
async function openBooks(page, slug = '') {
    const res = await H.gotoWithRetry(page, C.pageUrl(slug), 90000);
    await page.locator('h1').first().waitFor({ state: 'attached', timeout: 30000 });
    await H.waitForHydration(page);
    if (!slug) {
        await listReady(page);
        // load every cover first: lazy covers loading while the page scrolls shift the cards, and a click can land on the
        // card below (seen: Dharma's Preview opened The Heartfulness Way Book 2)
        await loadAll(page);
        await page.evaluate(() => window.scrollTo(0, 0));
    }
    return res;
}

/** The list renders its cards progressively (also after the browser Back button): wait until every book has its Preview. */
async function listReady(page) {
    await expect(page.getByRole('button', { name: 'Preview', exact: true }), 'every book card rendered').toHaveCount(C.BOOKS.length, { timeout: 45000 });
}

/** The card of a book on the list: the innermost block holding its h3, its Preview button and its cover. */
const card = (page, name) => page.getByRole('heading', { level: 3, name, exact: true })
    .locator('xpath=ancestor::div[count(.//button[normalize-space()="Preview"])=1][last()]');

/** Book titles on the list, in page order (h3 of the cards that have a Preview button). */
async function listedBooks(page) {
    return page.evaluate(() => [...document.querySelectorAll('main h3, body h3')].filter((h) => !h.closest('header,footer')).filter((h) => {
        let c = h.parentElement;
        while (c && !c.querySelector('button')) c = c.parentElement;
        return c && [...c.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Preview');
    }).map((h) => h.innerText.trim()));
}

/**
 * A link that opens another page / site in a NEW TAB: checked WITHOUT opening it (agreed 10-Dec-2026) - it has
 * target="_blank" and its address matches re. Returns the address as written in the page (href attribute).
 */
async function linkTo(link, re, what = 'link') {
    await expect(link, `${what} opens in a new tab`).toHaveAttribute('target', '_blank');
    const href = await link.getAttribute('href');
    expect((href || '').trim(), `${what} address`).toMatch(re);
    return href;
}

// ---------- Preview reader (react-pdf inside the card: .viewer, .close-wr, dimmed .overlay) ----------
const reader = (c) => ({
    viewer: c.locator('.viewer'),
    counter: c.locator('.viewer p').filter({ hasText: /^Page \d+ of \d+$/ }),
    canvas: c.locator('.viewer canvas.react-pdf__Page__canvas'),
    next: c.locator('.viewer .toggle span', { hasText: /^Next$/ }),
    prev: c.locator('.viewer .toggle span', { hasText: /^Previous$/ }),
    close: c.locator('.close-wr'),
    overlay: c.locator('.overlay'),
});
/** "Page x of n" -> [x, n] */
async function pageOf(r) {
    const m = (await r.counter.innerText()).match(/Page (\d+) of (\d+)/);
    return [Number(m[1]), Number(m[2])];
}
/** Wait until the reader shows a drawn page and its real page count (it shows "Page 1 of 1" while the PDF loads). */
async function readerReady(r) {
    await expect(r.canvas.first(), 'a page of the book is drawn').toBeVisible({ timeout: 45000 });
    await expect.poll(async () => (await r.canvas.first().evaluate((c) => c.width * c.height)) > 0, { message: 'page drawn', timeout: 30000 }).toBe(true);
    let last = '';
    await expect.poll(async () => { const t = await r.counter.innerText(); const same = t === last; last = t; return same; },
        { message: 'page counter settled', timeout: 30000, intervals: [700] }).toBe(true);
    return pageOf(r);
}
/** Click a reader control and wait until the counter shows page `want`. */
async function turn(r, btn, want) {
    await btn.click();
    await expect.poll(async () => (await pageOf(r))[0], { message: `page ${want}`, timeout: 20000 }).toBe(want);
}

/** Failing requests to the site's own host and page errors, recorded from now on. */
function trackHealth(page) {
    const host = new URL(C.BASE).host;
    const errs = [];
    const jsErrors = [];
    page.on('response', (r) => { try { if (r.status() >= 400 && new URL(r.url()).host === host) errs.push(`${r.status()} ${new URL(r.url()).pathname}`); } catch (e) { /* ignore */ } });
    page.on('pageerror', (e) => jsErrors.push(e.message.split('\n')[0]));
    return { errs, jsErrors };
}

/** Scroll through the page so lazy sections / images render, then wait for the images. */
async function loadAll(page) {
    await H.loadLazyContent(page);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
}
/** Broken images of the page body (header / footer excluded). */
async function brokenImages(page) {
    await loadAll(page);
    return page.evaluate(() => [...document.images].filter((i) => !i.closest('header,footer') && i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc));
}
/** Every link of the page body: { href, url, text, target }. */
async function bodyLinks(page) {
    return page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => !a.closest('header,footer')).map((a) => ({
        href: a.getAttribute('href'), url: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(), target: a.getAttribute('target') || '' })));
}
/** Pixels the page is wider than the screen (0 = fits). */
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** A real phone context (touch, mobile viewport) from the test's browser; caller closes it. */
async function phone(page) {
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    return { ctx, page: await ctx.newPage() };
}

/** Position of the carousel a control belongs to (CSS transform of its slide track). */
async function carouselPosition(control) {
    return control.evaluate((btn) => {
        for (let p = btn.parentElement; p; p = p.parentElement) {
            const track = [...p.querySelectorAll('*')].find((e) => e.style && /translate/.test(e.style.transform || ''));
            if (track) return track.style.transform;
        }
        return null;
    });
}

/** Check the book page that is open now (after Know More). */
async function expectBookPage(page, b) {
    await expect(page).toHaveURL(new RegExp(`/books/${b.slug}/?$`), { timeout: 30000 });
    await expect.poll(() => page.locator('h1').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean)),
        { message: `H1 ${b.h1}`, timeout: 30000 }).toEqual(expect.arrayContaining([expect.stringMatching(b.h1)]));
    const words = b.name.toLowerCase().replace(/book 2/, '').split(/\s+/).filter((w) => w.length > 3);
    const title = (await page.title()).toLowerCase();
    expect(words.some((w) => title.includes(w.replace(/s$/, ''))), `tab title "${title}" names the book`).toBe(true);
    await expect(page.getByRole('heading', { name: 'Kamlesh D. Patel' }).first(), 'author section').toBeAttached({ timeout: 20000 });
}

const STORE_PAGE = { amazon: /^https:\/\/www\.amazon\.in\/(?:.+\/)?dp\/([0-9A-Z]{10})/, hfnlife: /^https:\/\/hfnlife\.com\/products\/[a-z0-9-]+/ };
/**
 * Click a store link (Amazon / HFN Life). It must open a new tab that lands on a product page of the store; the page must not be an
 * error page and its title must name the book (want.title); for Amazon, want.isbn is the product id of the book. The tab is closed
 * straight away - nothing is clicked or typed on the store. The books page must stay where it was.
 */
async function clickToStore(page, link, want = {}, what = 'store link') {
    await expect(link, `${what} opens in a new tab`).toHaveAttribute('target', '_blank');
    const href = ((await link.getAttribute('href')) || '').trim();
    const store = /hfnlife\.com/.test(href) ? 'hfnlife' : 'amazon';
    const before = page.url();
    await link.scrollIntoViewIfNeeded();
    const [tab] = await Promise.all([page.context().waitForEvent('page', { timeout: 30000 }), link.click()]);
    let out;
    try {
        await tab.waitForURL(STORE_PAGE[store], { timeout: 60000, waitUntil: 'domcontentloaded' }).catch(() => {});
        const url = tab.url();
        const status = await tab.evaluate(() => (performance.getEntriesByType('navigation')[0] || {}).responseStatus || 0).catch(() => 0);
        const title = (await tab.title().catch(() => '')).trim();
        console.log(`   i ${what}: clicked -> ${url.slice(0, 100)} | HTTP ${status || '?'} | "${title.slice(0, 70)}"`);
        expect(url, `${what}: the new tab lands on a ${store} product page`).toMatch(STORE_PAGE[store]);
        if (want.isbn && store === 'amazon') expect(url.match(STORE_PAGE.amazon)[1], `${what}: Amazon product id of this book`).toBe(want.isbn);
        if (store === 'amazon' && (status === 503 || /^Amazon\.in$|Robot Check|captcha/i.test(title))) {
            console.log(`   i ${what}: Amazon answered with its robot check - the product address is checked, the title could not be read`);
        } else {
            expect(status, `${what}: store page HTTP status`).toBeLessThan(400);
            expect(title, `${what}: store page is not an error page`).not.toMatch(/page not found|\b404\b|^sorry/i);
            if (want.title) expect(title, `${what}: store page names the book`).toMatch(want.title);
        }
        out = { url, title, status, store };
    } finally {
        await tab.close().catch(() => {});
    }
    await expect(page, 'the books page stays in its own tab').toHaveURL(before);
    return out;
}

module.exports = { ...C, C, H, expect, clickToStore, openBooks, listReady, card, listedBooks, linkTo, reader, pageOf, readerReady, turn, trackHealth, loadAll, brokenImages, bodyLinks, overflow, phone, carouselPosition, expectBookPage };
