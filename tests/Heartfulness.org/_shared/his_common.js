// Helpers shared by the Heartfulness International School (HIS) website suites: tests/HIS_Kanha, tests/HIS_Tiruppur, tests/HIS_Thumkunta.
// Forms are NEVER really submitted: the submit request is answered inside the page (fetch / XHR stub - no Playwright
// routes, which make a visible Chrome misbehave) and the request body is recorded for the checks.
const { expect } = require('@playwright/test');
const H = require('./hfn');

/** Init script source: answer requests whose URL matches `reSource` with `okBody`, record their bodies via window.__hisRecord. */
function stubSource(reSource, okBody) {
    return `(() => {
    const RE = new RegExp(${JSON.stringify(reSource)});
    const OK = ${JSON.stringify(okBody)};
    const record = (url, b) => { try { window.__hisRecord(JSON.stringify({ url: String(url), body: typeof b === 'string' ? b : (b instanceof FormData ? JSON.stringify(Object.fromEntries(b)) : JSON.stringify(b || {})) })); } catch (e) { /* ignore */ } };
    const realFetch = window.fetch;
    window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (RE.test(url)) { record(url, init && init.body); return Promise.resolve(new Response(OK, { status: 200, headers: { 'Content-Type': 'application/json' } })); }
        return realFetch.apply(this, arguments);
    };
    const X = XMLHttpRequest.prototype;
    const open = X.open, send = X.send, setHeader = X.setRequestHeader;
    X.open = function (method, url) { this.__hisFake = RE.test(String(url)); this.__hisUrl = String(url); return open.apply(this, arguments); };
    X.setRequestHeader = function () { if (!this.__hisFake) return setHeader.apply(this, arguments); };
    X.send = function (body) {
        if (!this.__hisFake) return send.apply(this, arguments);
        record(this.__hisUrl, body);
        const x = this;
        const def = (k, v) => Object.defineProperty(x, k, { configurable: true, get: () => v });
        setTimeout(() => {
            def('readyState', 4); def('status', 200); def('statusText', 'OK'); def('responseURL', x.__hisUrl);
            def('responseText', OK); def('response', x.responseType === 'json' ? JSON.parse(OK) : OK);
            x.getAllResponseHeaders = () => 'content-type: application/json\\r\\n';
            x.getResponseHeader = (h) => (/content-type/i.test(h) ? 'application/json' : null);
            for (const ev of ['readystatechange', 'load', 'loadend']) x.dispatchEvent(new Event(ev));
        }, 50);
    };
    window.__hisFormStubbed = true;
})();`;
}

/**
 * Block form submissions whose URL matches `re` (nothing leaves the browser) and return the list receiving
 * { url, body (parsed JSON when possible) } of every blocked request. Call BEFORE opening the page.
 */
async function blockForm(page, re, okBody = '{"success":true}') {
    const ctx = page.context();
    if (!ctx.__hisStub) {
        ctx.__hisStub = { list: [] };
        await ctx.exposeBinding('__hisRecord', (source, raw) => {
            const r = JSON.parse(raw);
            try { r.body = JSON.parse(r.body); } catch (e) { /* keep the raw text */ }
            ctx.__hisStub.list.push(r);
        });
        await ctx.addInitScript({ content: stubSource(re.source, okBody) });
    }
    ctx.__hisStub.list.length = 0;
    page.__hisSent = ctx.__hisStub.list;
    return page.__hisSent;
}
/** Throw unless the form stub is active in the page - a submit can then never reach the school. */
async function assertBlocked(page) {
    const ok = page.__hisSent && await page.evaluate(() => window.__hisFormStubbed === true).catch(() => false);
    if (!ok) throw new Error('form submission is not blocked in this page - refusing to submit (call blockForm before opening the page)');
}

/** Open base + path (retry on network errors), wait until the page is hydrated (network quiet). */
async function open(page, base, path = '/') {
    const res = await H.gotoWithRetry(page, base.replace(/\/$/, '') + path, 90000);
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    return res;
}
/** Scroll down the page in steps so lazy images / sections load, then back to the top. */
async function scrollAll(page) {
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 600) { await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(120); }
    await page.waitForTimeout(800);
    await page.evaluate(() => window.scrollTo(0, 0));
}
/** Failing requests to the site's own host: ["404 GET /path"]. */
function trackOwnErrors(page, host) {
    const errs = [];
    page.on('response', (r) => { try { if (r.status() >= 400 && new URL(r.url()).host === host && r.request().method() !== 'HEAD') errs.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); } catch (e) { /* ignore */ } });
    return errs;
}
/** JavaScript errors thrown by the page. */
function trackPageErrors(page) {
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message.split('\n')[0].slice(0, 160)));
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
/** Images that did not load (visible ones) and images without alt text, inside a scope (default: whole page). */
async function imageReport(page, scope = 'body') {
    return page.locator(scope).first().evaluate((root) => {
        const imgs = [...root.querySelectorAll('img')].filter((i) => !/pixel|tracking|txn_id|facebook\.com\/tr/.test(i.src));
        return { total: imgs.length,
            broken: imgs.filter((i) => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0).map((i) => i.alt || i.src.slice(-60)),
            noAlt: imgs.filter((i) => i.getAttribute('alt') === null).map((i) => i.src.slice(-60)) }; // alt="" = decorative image (allowed)
    });
}
/** Meta / SEO facts of the current page. */
async function seo(page) {
    return page.evaluate(() => ({
        title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content || '',
        h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.trim()), canonical: (document.querySelector('link[rel=canonical]') || {}).href || '',
        lang: document.documentElement.lang, viewport: !!document.querySelector('meta[name=viewport]'),
        ogTitle: (document.querySelector('meta[property="og:title"]') || {}).content || '',
    }));
}
/** Escape text for a RegExp. */
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Unique Mailinator address (public inbox - fake test names only). */
const testEmail = (tag) => `his-${tag}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}@mailinator.com`;

/**
 * Click a link that should open another site in a NEW TAB and check the URL that tab goes to - without depending on the
 * other site answering (an external portal that is slow / down delays Chrome's "new page" event until it responds).
 * The new tab is closed (also when it appears late); the school page must stay where it was. Returns the URL.
 */
async function newTabUrl(page, link, re, timeout = 45000) {
    const ctx = page.context();
    const before = new Set(ctx.pages());
    const startUrl = page.url();
    const close = (p) => { if (!before.has(p)) p.close().catch(() => {}); };
    const url = await new Promise((resolve) => {
        const on = (r) => {
            let other = true;
            try { other = r.frame().page() !== page; } catch (e) { /* popup frame not created yet = another tab */ }
            if (r.isNavigationRequest() && other && re.test(r.url())) { ctx.off('request', on); resolve(r.url()); }
        };
        ctx.on('request', on);
        setTimeout(() => { ctx.off('request', on); resolve(null); }, timeout);
        link.click().catch((e) => { ctx.off('request', on); resolve(`click failed: ${e.message.split('\n')[0]}`); });
    });
    ctx.pages().forEach(close);
    ctx.on('page', close);
    setTimeout(() => ctx.off('page', close), 90000); // a tab the slow site creates later is closed too
    if (!url || url.startsWith('click failed')) throw new Error(`no new tab to ${re} (${url || 'no navigation'})`);
    expect(page.url(), 'the school page stays open').toBe(startUrl);
    return url;
}
/** Visible header link with exactly this text. */
const headerLink = (page, name) => page.locator('header a').filter({ visible: true }).filter({ hasText: new RegExp(`^\\s*${esc(name)}\\s*$`) }).first();
/** The current page shows its own heading (the "marker" of the catalogue page). */
async function expectPage(page, base, p) {
    await expect(page).toHaveURL(new RegExp(`^${esc(base)}${p.path === '/' ? '/?' : esc(p.path)}$`), { timeout: 20000 });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    await expect(page, `${p.name} title`).toHaveTitle(p.title);
    if (p.marker) await expect(page.getByRole('heading', { name: p.marker, exact: true }).first(), `${p.name}: heading "${p.marker}"`).toBeVisible();
}
/**
 * Phone header (call at phone size): open the menu with the toggle, tap every page item (each opens its page and the menu
 * closes again), tap every external item (new tab: URL checked, tab closed), then open and close the menu with the toggle.
 * Returns the problems found (empty = all good).
 */
async function walkPhoneMenu(page, base, pages, external, startPath) {
    const toggle = page.getByRole('button', { name: 'Toggle menu' });
    const all = [...pages.map((p) => p.name), ...external.map((e) => e[0])];
    const bad = [];
    await open(page, base, startPath);
    await expect(toggle).toBeVisible();
    for (const p of pages) {
        if (!(await headerLink(page, p.name).isVisible())) await toggle.click(); // (still open only after a reported problem)
        await expect(headerLink(page, p.name), `${p.name} in the phone menu`).toBeVisible();
        if (p === pages[0]) for (const n of all) if (!(await headerLink(page, n).isVisible())) bad.push(`${n} missing in the phone menu`);
        await headerLink(page, p.name).click();
        await expectPage(page, base, p);
        if (await headerLink(page, p.name).isVisible()) bad.push(`menu stays open after tapping ${p.name}`);
    }
    for (const [label, url] of external) {
        if (!(await headerLink(page, label).isVisible())) await toggle.click();
        const link = headerLink(page, label);
        if ((await link.getAttribute('target')) !== '_blank') bad.push(`${label}: not a new tab`);
        try { await newTabUrl(page, link, url); } catch (e) { bad.push(`${label}: ${e.message.split('\n')[0]}`); }
    }
    if (await headerLink(page, pages[0].name).isVisible()) await toggle.click();
    await expect(headerLink(page, pages[0].name), 'menu closed').toHaveCount(0);
    await toggle.click();
    await expect(headerLink(page, pages[0].name), 'toggle opens the menu').toBeVisible();
    await toggle.click();
    await expect(headerLink(page, pages[0].name), 'toggle closes the menu').toHaveCount(0);
    return bad;
}

/**
 * Header from every page: on each page of `pages`, click every header item of `navPages`, check the page it opens, then
 * Back must return to the starting page. Returns the problems (empty = all good) and the number of clicks.
 */
async function headerFromEveryPage(page, base, pages, navPages) {
    const bad = [];
    let clicks = 0;
    for (const start of pages) {
        await open(page, base, start.path);
        for (const target of navPages) {
            clicks++;
            try {
                await headerLink(page, target.name).click();
                await expectPage(page, base, target);
            } catch (e) { bad.push(`${start.path} -> ${target.name}: ${e.message.split('\n')[0].slice(0, 120)}`); await open(page, base, start.path); continue; }
            if (target.path !== start.path) {
                await page.goBack();
                try { await expectPage(page, base, start); } catch (e) { bad.push(`${start.path} -> ${target.name} -> Back: ${e.message.split('\n')[0].slice(0, 100)}`); await open(page, base, start.path); }
            }
        }
    }
    return { bad, clicks };
}

module.exports = { newTabUrl, headerLink, expectPage, walkPhoneMenu, headerFromEveryPage, H, expect, blockForm, assertBlocked, open, scrollAll, trackOwnErrors, trackPageErrors, status, imageReport, seo, esc, testEmail };
