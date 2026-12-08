// Helpers for the World Meditation Day suite (https://staging.meditationday.global). Re-uses the shared Heartfulness.org helpers.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const C = require('./catalogue');

/** Unique Mailinator address (public inbox - fake test names only). */
function testEmail(tag) {
    const stamp = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    return `wmd-${String(tag).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}@mailinator.com`;
}
/** Unique letters-only test name, e.g. "Qa Tester Kqzv". */
function testName(first = 'Qa Tester') {
    const abc = 'abcdefghijklmnopqrstuvwxyz';
    let s = ''; for (let i = 0; i < 5; i++) s += abc[Math.floor(Math.random() * 26)];
    return `${first} ${s[0].toUpperCase()}${s.slice(1)}`;
}

/** Open a site page (default /en/) and wait for the registration form to hydrate. */
async function openHome(page, path = '/en/') {
    const res = await H.gotoWithRetry(page, C.u(path), 90000);
    await mainForm(page).locator('input[name="firstName"]').waitFor({ timeout: 60000 });
    await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500); // React attaches its handlers a moment after the HTML shows
    return res;
}

/** The registration form at the bottom of the page / the one in the hero pop-up. */
const mainForm = (page) => page.locator('form:not(div.fixed form)').filter({ has: page.locator('input[name="firstName"]') }).first();
const popup = (page) => page.locator('div.fixed.inset-0').filter({ has: page.locator('form') }).first();
/** The footer block (the site has no <footer> element): the block with the copyright and the Privacy link. */
const footer = (page) => page.locator('div').filter({ has: page.getByText('© 2026 Heartfulness Institute') }).filter({ has: page.locator('a[href*="privacy-policy"]') }).last();
const field = (form, name) => form.locator(`input[name="${name}"]`);
const tel = (form) => form.locator('input[name="whatsapp"]');
const registerBtn = (form) => form.getByRole('button', { name: /Register For Free/i });
const getOtpBtn = (form) => form.getByRole('button', { name: /Get OTP/i });

/** Type into a React field key by key (fill() does not always reach React's state). */
async function type(locator, value) {
    await locator.click();
    await locator.press('Control+A');
    await locator.press('Backspace');
    if (value) await locator.pressSequentially(value, { delay: 25 });
}

/** Type a national WhatsApp number after the "+91 " the field starts with. */
async function typePhone(form, digits) {
    const t = tel(form);
    await t.click();
    await t.press('End');
    await t.pressSequentially(digits, { delay: 40 });
}

/** Fill the form: { name, email, city, phone } - keys left undefined are not touched. */
async function fill(form, { name, email, city, phone } = {}) {
    await form.scrollIntoViewIfNeeded();
    if (name !== undefined) await type(field(form, 'firstName'), name);
    if (email !== undefined) await type(field(form, 'email'), email);
    if (city !== undefined) await type(field(form, 'city'), city);
    if (phone !== undefined) await typePhone(form, phone);
}

/**
 * Intercept the registration and OTP calls: nothing is registered, no WhatsApp is sent. Returns the list of the
 * requests the page TRIED to send ({ kind, url, body }).
 */
async function blockBackend(page) {
    const sent = [];
    const handler = (kind) => (route) => { sent.push({ kind, url: route.request().url(), body: route.request().postData() || '' }); return route.abort(); };
    await page.route(C.API.register, handler('register'));
    await page.route(C.API.sendOtp, handler('sendOtp'));
    await page.route(C.API.verifyOtp, handler('verifyOtp'));
    return sent;
}
const registrations = (sent) => sent.filter((s) => s.kind === 'register').map((s) => JSON.parse(s.body)[0]);

/** The form's text after the hint (where the site writes its messages). */
async function formMessage(form) {
    const t = (await form.innerText()).replace(/\s+/g, ' ');
    const i = t.indexOf('either one is enough');
    return (i >= 0 ? t.slice(i + 'either one is enough).'.length) : t).replace(/Register For Free.*$/, '').trim();
}

/** Click Register For Free and wait a moment for the message / request. */
async function submit(form) {
    await registerBtn(form).click();
    await form.page().waitForTimeout(1500);
}

/** A REAL registration (Name + Email). Returns { status, body, text } of the registration call and the form area. */
async function register(page, form, data, area = form.locator('xpath=..')) {
    await fill(form, data);
    const reqP = page.waitForRequest((r) => C.API.register.test(r.url()) && r.method() === 'POST', { timeout: 30000 });
    await registerBtn(form).click();
    const req = await reqP;
    const resp = await req.response();
    expect(resp, 'registration service answered').toBeTruthy();
    const body = await resp.text().catch(() => '');
    // the pop-up writes its thank-you message outside the <form> - read the given area
    await expect.poll(async () => (await area.innerText()).replace(/\s+/g, ' '), { timeout: 15000 })
        // (not just "already registered": the permanent "Already Registered? Share Now" link would match at once)
        .toMatch(/successfully registered|has already registered for the event|You have already registered|went wrong/i).catch(() => {});
    const text = (await area.innerText()).replace(/\s+/g, ' ');
    return { status: resp.status(), body, text };
}

/** Requests that failed / JS errors while the page loaded (site's own requests; trackers ignored). */
function trackErrors(page) {
    const errors = [];
    page.on('pageerror', (e) => errors.push('JS error: ' + e.message));
    page.on('requestfailed', (r) => { if (!/google|doubleclick|facebook|clarity|hotjar|gtm/.test(new URL(r.url()).hostname) || /script\.google\.com/.test(r.url())) errors.push('request failed: ' + r.url().slice(0, 120)); });
    return errors;
}

/** Broken images after scrolling through the page. */
async function brokenImages(page) {
    await H.loadLazyContent(page).catch(() => {});
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
    return page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc));
}

const SUBJECT = /You.re Registered: Join Us for a Historic Meditation Event/i;
/** All confirmation mails in a public Mailinator inbox: [{ text }] (empty when none arrived within `wait` ms). */
async function confirmationMails(context, email, { wait = 180000, expectCount = 1 } = {}) {
    const inbox = email.split('@')[0].toLowerCase();
    const p = await context.newPage();
    try {
        const deadline = Date.now() + wait;
        for (;;) {
            await p.goto(`https://www.mailinator.com/v4/public/inboxes.jsp?to=${inbox}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
            const rows = p.getByText(SUBJECT);
            await rows.first().waitFor({ timeout: 15000 }).catch(() => {});
            const n = await rows.count();
            if (n >= expectCount || (Date.now() > deadline)) {
                const mails = [];
                for (let i = 0; i < n; i++) {
                    await p.getByText(SUBJECT).nth(i).click();
                    const body = p.frameLocator('#html_msg_body').locator('body');
                    await expect(body).toContainText(/\w/, { timeout: 30000 }).catch(() => {});
                    mails.push({ text: (await body.innerText().catch(() => '')).replace(/\s+/g, ' ') });
                    await p.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
                    await p.getByText(SUBJECT).first().waitFor({ timeout: 15000 }).catch(() => {});
                }
                return mails;
            }
            await p.waitForTimeout(10000);
        }
    } finally {
        await p.close().catch(() => {});
    }
}

module.exports = {
    H, C, T: C.T, KD: C.KD, testEmail, testName, openHome, mainForm, popup, footer, field, tel, registerBtn, getOtpBtn, type, typePhone, fill,
    blockBackend, registrations, formMessage, submit, register, trackErrors, brokenImages, confirmationMails, SUBJECT,
};
