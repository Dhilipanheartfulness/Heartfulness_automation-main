// Helpers for the HFN HeartSpots suite (https://heartspots.staging.heartfulness.org). Re-uses the shared Heartfulness.org helpers.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const C = require('./catalogue');


/** Unique Mailinator address (public inbox - fake test names only). */
function testEmail(tag) {
    const stamp = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    return `hs-${String(tag).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}@mailinator.com`;
}

const locationBox = (page) => page.getByPlaceholder('Search Location');
const distanceBox = (page) => page.locator('input[type=number]').first();
const slider = (page) => page.locator('input[type=range][name=distance]');
const unitSelect = (page) => page.locator('select[name=distanceUnit]');
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH' }).filter({ visible: true }).first();
const trainersTab = (page) => page.getByText(/^TRAINERS\(\d+\)$/).first();
const centersTab = (page) => page.getByText(/^MEDITATION CENTERS\(\d+\)$/).first();
/** Paging arrows of the visible result list: [left, right]. */
const arrows = (page) => page.locator('button.btn').filter({ has: page.locator('img[src*="arrow"]') }).filter({ visible: true });
const messageBtns = (page) => page.getByRole('button', { name: /SEND A MESSAGE/i }).filter({ visible: true });
const dialog = (page) => page.locator('[role=dialog]').filter({ hasText: 'SEND A MESSAGE' }).first();

/**
 * Collect every trainers / centers search request: [{ kind, lat, lng, distance, unit, page }].
 * list.ids['trainers:0'] = the ids the server returned for that page (QA has many trainers with the same
 * placeholder name and distance, so the screen alone cannot tell them apart).
 */
function trackSearches(page) {
    const list = [];
    list.ids = {};
    page.on('response', async (r) => {
        if (!C.API.search.test(r.url()) || r.status() !== 200) return;
        const q = new URL(r.url());
        try {
            const body = await r.json();
            const items = Array.isArray(body) ? body : (Object.values(body || {}).find(Array.isArray) || []);
            list.ids[`${/trainers/.test(q.pathname) ? 'trainers' : 'centers'}:${q.searchParams.get('page')}`] = items.map((x) => String(x.id));
        } catch (e) { /* not JSON */ }
    });
    page.on('request', (r) => {
        if (!C.API.search.test(r.url())) return;
        const q = new URL(r.url());
        const p = (k) => q.searchParams.get(k);
        list.push({ kind: /trainers/.test(q.pathname) ? 'trainers' : 'centers', lat: Number(p('latitude')), lng: Number(p('longitude')),
            distance: p('distance'), unit: p('distanceUnit'), page: Number(p('page')), limit: Number(p('limit')) });
    });
    return list;
}

/**
 * Open HeartSpots WITHOUT the browser location (blocked on the test PCs). The site then shows its "Location Access"
 * toast; it is closed (it covers DONATE / GLOBAL / SIGN IN) unless keepToast. With results (default) the base place
 * "Kanha Shanti Vanam" is searched with 5 KM, so trainers and centres are listed.
 */
async function openHome(page, { results = true, keepToast = false } = {}) {
    // no request interception while the page loads (a visible Chrome then misbehaves); the contact-us block is put back below
    await page.context().unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    const res = await H.gotoWithRetry(page, C.HOME, 90000);
    await locationBox(page).waitFor({ timeout: 60000 });
    const toast = page.getByRole('alert').filter({ hasText: 'Location Access' });
    const closeToast = async () => {
        if (keepToast || !(await toast.isVisible().catch(() => false))) return;
        await toast.getByRole('button').first().click().catch(() => {});
        await toast.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    };
    // header / footer scenarios: wait for the toast (it covers DONATE / GLOBAL / SIGN IN); result scenarios do not need to
    if (!keepToast && !results) await toast.waitFor({ timeout: 8000 }).catch(() => {});
    await closeToast();
    await page.waitForTimeout(800); // React attaches its handlers a moment after the HTML shows
    if (results) { await searchBase(page); await closeToast(); }
    return res;
}

/** Search the base place (Kanha Shanti Vanam, distance as set - 5 KM by default) and wait for the result tabs. */
async function searchBase(page) {
    await choosePlace(page, C.BASE_PLACE.query, C.BASE_PLACE.label);
    await searchBtn(page).click();
    if (!(await trainersTab(page).waitFor({ timeout: 15000 }).then(() => true, () => false))) {
        console.log('   i SEARCH click showed no results within 15 s - clicking again');
        await searchBtn(page).click();
    }
    await expect(trainersTab(page), `results for "${C.BASE_PLACE.query}"`).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(500);
}

/** { trainers, centers } from the tab labels (null when no tabs). */
async function counts(page) {
    const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const m = /TRAINERS\((\d+)\)\s*MEDITATION CENTERS\((\d+)\)/.exec(t);
    return m ? { trainers: Number(m[1]), centers: Number(m[2]) } : null;
}

/** Type a place and choose the suggestion matching `label`. */
async function choosePlace(page, query, label) {
    const box = locationBox(page);
    await box.fill('');
    await box.pressSequentially(query, { delay: 50 });
    const item = page.locator('button.prediction-item').filter({ hasText: label }).first();
    await expect(item, `suggestion "${label}"`).toBeVisible({ timeout: 15000 });
    await item.click();
    await expect(box).toHaveValue(new RegExp(label.split(',')[0]));
    await page.waitForTimeout(700); // the site looks up the chosen place's coordinates before SEARCH can use them
}

/** SEARCH and wait for both requests (returns them) - or for nothing (wait ms) when none is expected. */
async function search(page, searches, { expectRequest = true } = {}) {
    const before = searches.length;
    await searchBtn(page).click();
    if (!expectRequest) { await page.waitForTimeout(1500); return searches.slice(before); }
    // a click that lands while the page is still busy (place just chosen, earlier answer rendering) is sometimes ignored
    if (!(await expect.poll(() => searches.length - before, { timeout: 10000 }).toBeGreaterThanOrEqual(2).then(() => true, () => false))) {
        console.log('   i SEARCH click started no search within 10 s - clicking again');
        await searchBtn(page).click();
    }
    await expect.poll(() => searches.length - before, { message: 'trainers + centers requests', timeout: 20000 }).toBeGreaterThanOrEqual(2);
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {}); // the lists render after the answers
    await page.waitForTimeout(500);
    return searches.slice(before);
}

/** Trainer cards of the visible page: [{ name, distance, unit }]. */
async function trainerCards(page) {
    return messageBtns(page).evaluateAll((btns) => btns.map((b) => {
        let card = b;
        for (let i = 0; i < 6 && card && !/\d\s*(KM|MILES)/i.test(card.innerText); i++) card = card.parentElement;
        const text = (card ? card.innerText : '').replace(/\s+/g, ' ').trim();
        const m = /([\d.]+)\s*(KM|MILES)/i.exec(text);
        return m ? { name: text.slice(0, text.indexOf(m[0])).trim(), distance: Number(m[1]), unit: m[2].toUpperCase() } : null;
    }).filter(Boolean));
}

/** Centre cards of the visible page: [{ name, text, tel, telText, mail, mailText, directions, website }]. */
async function centreCards(page) {
    return page.getByRole('button', { name: 'GET DIRECTIONS' }).filter({ visible: true }).evaluateAll((btns) => btns.map((b) => {
        let card = b;
        while (card && !card.querySelector('a[href^="tel:"], a[href^="mailto:"], a[target=_blank]')) card = card.parentElement;
        while (card && card.parentElement && card.parentElement.querySelectorAll('button').length === card.querySelectorAll('button').length) card = card.parentElement;
        const tels = card ? [...card.querySelectorAll('a[href^="tel:"]')].map((a) => ({ href: a.getAttribute('href'), text: a.innerText.trim() })) : [];
        const tel = card && card.querySelector('a[href^="tel:"]');
        const mail = card && card.querySelector('a[href^="mailto:"]');
        const site = card && [...card.querySelectorAll('a')].find((a) => /VISIT WEBSITE/i.test(a.innerText));
        const heading = card && card.querySelector('h1,h2,h3,h4,h5,h6');
        return { name: heading ? heading.innerText.trim() : '', text: card ? card.innerText.replace(/\s+/g, ' ') : '', tels, tel: tel && tel.getAttribute('href'), telText: tel && tel.innerText.trim(),
            mail: mail && mail.getAttribute('href'), mailText: mail && mail.innerText.trim(), website: site && site.getAttribute('href'), websiteTarget: site && site.target };
    }));
}

// Contact-us block WITHOUT network interception: a visible (--headed) Chrome hangs on the next page load of a tab in
// which a Playwright route was ever installed. Instead a small script in every page of the browser context answers the
// contact-us call itself ("success") and hands the request body to the test - nothing reaches the server.
const CONTACT_STUB = `(() => {
    const RE = /location-service-grpc\\.[^/]+\\/contact-us/;
    const OK = '{"status":"success"}';
    const record = (b) => { try { window.__hsRecordContact(typeof b === 'string' ? b : JSON.stringify(b || {})); } catch (e) { /* ignore */ } };
    const realFetch = window.fetch;
    window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (RE.test(url)) { record(init && init.body); return Promise.resolve(new Response(OK, { status: 200, headers: { 'Content-Type': 'application/json' } })); }
        return realFetch.apply(this, arguments);
    };
    const X = XMLHttpRequest.prototype;
    const open = X.open, send = X.send, setHeader = X.setRequestHeader;
    X.open = function (method, url) { this.__hsFake = RE.test(String(url)); this.__hsUrl = String(url); return open.apply(this, arguments); };
    X.setRequestHeader = function () { if (!this.__hsFake) return setHeader.apply(this, arguments); };
    X.send = function (body) {
        if (!this.__hsFake) return send.apply(this, arguments);
        record(body);
        const x = this;
        const def = (k, v) => Object.defineProperty(x, k, { configurable: true, get: () => v });
        setTimeout(() => {
            def('readyState', 4); def('status', 200); def('statusText', 'OK'); def('responseURL', x.__hsUrl);
            def('responseText', OK); def('response', x.responseType === 'json' ? JSON.parse(OK) : OK);
            x.getAllResponseHeaders = () => 'content-type: application/json\\r\\n';
            x.getResponseHeader = (h) => (/content-type/i.test(h) ? 'application/json' : null);
            for (const ev of ['readystatechange', 'load', 'loadend']) x.dispatchEvent(new Event(ev));
        }, 50);
    };
    window.__hsContactStubbed = true;
})();`;

/**
 * Block the contact-us request (nothing is sent) and return the list that receives the parsed request bodies.
 * Call it BEFORE openHome: the stub is active in every page loaded afterwards in this browser context.
 */
async function blockContact(page) {
    const ctx = page.context();
    if (!ctx.__hsStub) {
        ctx.__hsStub = { bodies: [] };
        await ctx.exposeBinding('__hsRecordContact', (source, body) => {
            try { ctx.__hsStub.bodies.push(JSON.parse(body || '{}')); } catch (e) { ctx.__hsStub.bodies.push({ raw: String(body) }); }
        });
        await ctx.addInitScript({ content: CONTACT_STUB });
    }
    ctx.__hsStub.bodies = [];
    page.__hsContact = ctx.__hsStub.bodies;
    return page.__hsContact;
}

/** Throw unless the contact-us stub is active in the page (so a SUBMIT can never send a real message). */
async function assertContactBlocked(page) {
    const ok = page.__hsContact && await page.evaluate(() => window.__hsContactStubbed === true).catch(() => false);
    if (!ok) throw new Error('contact-us is not blocked in this page - refusing to submit (call S.blockContact before S.openHome)');
}

/** Open SEND A MESSAGE on the n-th visible card; returns the dialog. */
async function openMessage(page, n = 0) {
    await messageBtns(page).nth(n).click();
    const dlg = dialog(page);
    await expect(dlg).toBeVisible({ timeout: 15000 });
    return dlg;
}

/** Fill the message form. Phone digits are typed after the country code. */
async function fillMessage(dlg, { name, email, phone, location, message, terms } = {}) {
    if (name !== undefined) await dlg.locator('input[name=name]').fill(name);
    if (email !== undefined) await dlg.locator('input[name=email]').fill(email);
    if (phone !== undefined) {
        const tel = dlg.locator('input[type=tel]');
        await tel.click(); await tel.press('End');
        for (let i = 0; i < 12 && (await tel.inputValue()).replace(/\D/g, '').length > 2; i++) await tel.press('Backspace');
        await tel.pressSequentially(phone, { delay: 40 });
    }
    if (location !== undefined) await dlg.locator('input[name=location]').fill(location);
    if (message !== undefined) await dlg.locator('textarea[name=message]').fill(message);
    if (terms !== undefined) await dlg.locator('input[name=terms]').setChecked(terms);
}

const submitBtn = (dlg) => dlg.getByRole('button', { name: /^SUBMIT$/i });
/** Text of the dialog (one line). */
const dialogText = async (dlg) => (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ');

/**
 * SUBMIT a valid form; reCAPTCHA (v3) sometimes refuses automated browsers - retry a few times.
 * Returns { body } (the intercepted request) or { recaptcha: true } when reCAPTCHA refused every try.
 */
async function submitValid(page, dlg, bodies) {
    if (page.__hsContact !== bodies) throw new Error('submitValid: pass the list returned by S.blockContact');
    await assertContactBlocked(page); // safety: a real message can never be sent
    const before = bodies.length;
    let refused = false;
    // "Please complete the reCAPTCHA verification." comes in its OWN small pop-up on top of the form
    const captchaPop = page.locator('[role=dialog], .modal, .p-dialog').filter({ hasText: C.MSG.recaptcha }).last();
    for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(i ? 3000 : 1200); // let reCAPTCHA score the page first (longer before a retry)
        await submitBtn(dlg).click();
        // the site first fetches a reCAPTCHA token (can take > 8 s on a busy PC), then sends
        const got = await expect.poll(() => bodies.length - before, { timeout: 15000 }).toBeGreaterThan(0).then(() => true, () => false);
        if (got) return { body: bodies[bodies.length - 1] };
        if (await captchaPop.isVisible().catch(() => false)) { // reCAPTCHA refused this try: close the pop-up, click again
            refused = true;
            await captchaPop.getByRole('button').first().click().catch(() => page.keyboard.press('Escape'));
            await expect(captchaPop).toBeHidden({ timeout: 5000 }).catch(() => {});
            continue;
        }
        const text = await dialogText(dlg);
        const invalid = [C.MSG.nameEmpty, C.MSG.nameInvalid, C.MSG.emailEmpty, C.MSG.emailInvalid, C.MSG.phoneInvalid, C.MSG.terms].filter((m) => text.includes(m));
        if (invalid.length) return { body: null, text }; // the form was refused - a real result, not retried
    }
    // skipped only when reCAPTCHA said so; silently sending nothing is a real failure
    return refused ? { recaptcha: true } : { body: null, text: 'nothing sent after 4 SUBMIT clicks: ' + (await dialogText(dlg)) };
}

/** Close every pop-up left open (success / reCAPTCHA messages, the form) so the page can be used again. */
async function closePopups(page) {
    for (let i = 0; i < 4; i++) {
        const open = page.locator('[role=dialog], .modal.show').filter({ visible: true });
        if (!(await open.count())) return;
        const last = open.last();
        const x = last.locator('.p-dialog-header-close, button[aria-label=Close], button.btn-close, button.close').first();
        if (await x.isVisible().catch(() => false)) await x.click().catch(() => {});
        else await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(400);
    }
}

async function closeDialog(page) {
    const dlg = dialog(page);
    if (await dlg.isVisible().catch(() => false)) await page.locator('.p-dialog-header-close').filter({ visible: true }).first().click();
    await expect(dlg).toBeHidden({ timeout: 5000 });
}

/** Failing requests to the site's own host while the page loads: ["404 GET url"]. */
function trackOwnErrors(page) {
    const errs = [];
    page.on('response', (r) => { try { if (r.status() >= 400 && new URL(r.url()).host === new URL(C.BASE).host) errs.push(`${r.status()} ${r.request().method()} ${r.url().replace(C.BASE, '')}`); } catch (e) { /* ignore */ } });
    return errs;
}

module.exports = {
    H, C, T: C.T, KD: C.KD, testEmail, searchBase, locationBox, distanceBox, slider, unitSelect, searchBtn, trainersTab, centersTab, arrows, messageBtns, dialog,
    trackSearches, openHome, counts, choosePlace, search, trainerCards, centreCards, blockContact, assertContactBlocked, openMessage, fillMessage, submitBtn, dialogText,
    submitValid, closeDialog, closePopups, trackOwnErrors,
};
