// Helpers for the HFN Magazine suite: print subscription (awsstaging.heartfulness.org/magazine), My Subscription,
// Sahaj Marg Quarterly (qtlymag-awsstaging). Razorpay TEST mode helpers come from the Gitopadesh suite.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const G = require('../HFN_Gitopadesh/gito');
const C = require('./catalogue');

const RZ_MOBILE = '9123456789';
const IN_PHONE = '9123456789';
const US_PHONE = '2015550123';
const AR_CARD = '4718609108204366'; // Razorpay recurring (mandate) test card
const US_CARD = '4111111111111111'; // sandbox card gateway test card
const US_DECLINE_ZIP = '46282'; // sandbox: billing ZIP that makes the gateway decline

// ---------------------------------------------------------------- test e-mail addresses
// Confirmation e-mails go to the QA Gmail / Google Workspace mailbox of .env (GMAIL_USER + GMAIL_APP_PASSWORD) as "+tag"
// sub-addresses: fast (seconds) and nothing is purged. Subscribers who must LOG IN use Mailinator: the site's OTP request sends
// a "+" unencoded and the login fails ("Invalid HMAC token", DEF-MAG-PLUS-1). Without Gmail settings everything uses Mailinator.
const ENV = (() => {
    try {
        return Object.fromEntries(require('fs').readFileSync(require('path').join(__dirname, '..', '..', '.env'), 'utf8').split(/\r?\n/)
            .filter((l) => l.includes('=') && !l.trim().startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]));
    } catch (e) { return {}; }
})();
const GMAIL = ENV.GMAIL_USER && ENV.GMAIL_APP_PASSWORD && process.env.MAG_MAIL !== 'mailinator' ? ENV.GMAIL_USER.toLowerCase() : null;
const isGmail = (email) => !!GMAIL && email.toLowerCase().endsWith('@' + GMAIL.split('@')[1]) && email.toLowerCase().startsWith(GMAIL.split('@')[0] + '+');
/** Unique test address. login: true = a subscriber who logs in with the e-mail OTP (always Mailinator). */
function testEmail(tag, { login = false } = {}) {
    const stamp = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    const t = `mag-${String(tag).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}`;
    if (GMAIL && !login) { const [u, d] = GMAIL.split('@'); return `${u}+${t}@${d}`; }
    return `${t}@mailinator.com`;
}
/** Gmail: the mails sent to exactly this address (scripts/Heartfulness.org/gmail_fetch.py, read-only). [{ subject, text, epoch }] */
function gmailFetch(email, since = 0) {
    const { execFile } = require('child_process');
    const script = require('path').join(__dirname, '..', '..', 'scripts', 'Heartfulness.org', 'gmail_fetch.py');
    return new Promise((res) => execFile('python', [script, email, String(since)], { encoding: 'utf8', timeout: 60000, windowsHide: true },
        (err, out) => { try { res(err ? null : JSON.parse(out)); } catch (e) { res(null); } }));
}

/** Wait for a URL whose HOST matches (the payment URLs carry the return URL in their query string). */
const waitHost = (page, test, timeout = 120000) => page.waitForURL((u) => test(u.hostname), { timeout, waitUntil: 'commit' });
const MAG_HOST = new URL(C.MAG).hostname;
const SMQ_HOST = new URL(C.SMQ).hostname;

/** Record the Razorpay key the checkout uses (must be rzp_test_). */
function trackRazorpayKey(page) {
    page.__rzKeys = [];
    if (page.__rzListener) return;
    page.__rzListener = true;
    page.context().on('request', (r) => {
        const k = /key_id=(rzp_[a-z]+_[A-Za-z0-9]+)/.exec(r.url());
        if (k && page.__rzKeys && !page.__rzKeys.includes(k[1])) page.__rzKeys.push(k[1]);
    });
}
const expectTestKey = (page) => {
    expect((page.__rzKeys || []).join(' '), 'Razorpay key seen').toMatch(/rzp_(test|live)_/);
    expect(page.__rzKeys.every((k) => k.startsWith('rzp_test_')), `Razorpay TEST key only (${page.__rzKeys.join(', ')})`).toBe(true);
};

// ================================================================ print subscription form
async function openPrint(page) {
    const res = await H.gotoWithRetry(page, C.PRINT, 90000);
    await page.locator('form select[name=country]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500); // React attaches its handlers a moment after the HTML shows
    return res;
}
const pf = (page) => page.locator('form').filter({ has: page.locator('select[name=country]') }).first();
const fld = (page, name) => pf(page).locator(`[name="${name}"]`);
async function country(page, name) {
    await fld(page, 'country').selectOption({ label: name });
    const probe = { India: 'Tamil Nadu', 'United States': 'California' }[name];
    await expect.poll(() => fld(page, 'state').locator('option').allInnerTexts(), { message: `${name} state list loaded`, timeout: 30000 }).toContain(probe);
}
async function setGift(page, on) {
    const box = fld(page, 'gift');
    if ((await box.isChecked()) !== on) await box.locator('xpath=..').click();
    await expect(box).toBeChecked({ checked: on });
}
/** Type a national phone number after the country code the field starts with. */
async function phone(locator, digits) {
    await locator.click();
    await locator.press('End');
    const v = await locator.inputValue();
    const code = (/^\+\d+\s?/.exec(v) || [''])[0];
    if (v.length > code.length) { await locator.fill(code); }
    await locator.press('End');
    await locator.pressSequentially(digits, { delay: 30 });
}
/** Visible error texts of the print form. */
const errors = (page) => pf(page).locator('span.error').filter({ visible: true }).allInnerTexts().then((a) => a.map((t) => t.trim()).filter(Boolean));
const formText = async (page) => (await pf(page).innerText()).replace(/\s+/g, ' ');

/**
 * Fill the print form validly. o: { country: 'India'|'United States', lang, copies, email, years: 1|2, autoRenew, gift: {note, email}, card, zip, billingZip }
 * Returns the data used.
 */
async function fillPrint(page, o = {}) {
    const ctry = o.country || 'India';
    const p = C.PRICE[ctry];
    const india = ctry === 'India';
    await country(page, ctry);
    if (o.gift) await setGift(page, true);
    const d = { country: ctry, lang: o.lang || 'English', copies: String(o.copies || 1), first: 'Qa', last: 'Tester', email: o.email || testEmail('print'),
        phone: india ? IN_PHONE : US_PHONE, addr1: india ? '12 Test Street' : '100 Test Ave', addr2: india ? 'Test Nagar' : 'Suite 1',
        zip: o.zip || (india ? '600001' : '10001'), city: india ? 'Chennai' : 'New York', state: india ? 'Tamil Nadu' : 'New York', years: o.years || 1 };
    await fld(page, 'language').selectOption({ label: d.lang });
    await fld(page, 'no_of_copies').fill(d.copies);
    await fld(page, 'first_name').fill(d.first);
    await fld(page, 'last_name').fill(d.last);
    await fld(page, 'email').fill(d.email);
    await phone(fld(page, 'mobile'), d.phone);
    await fld(page, 'street_address_1').fill(d.addr1);
    await fld(page, 'supplemental_address_1').fill(d.addr2);
    await fld(page, 'postal_code').fill(d.zip);
    await fld(page, 'city').fill(d.city);
    await fld(page, 'state').selectOption({ label: d.state });
    if (o.gift) {
        d.gift = { note: o.gift.note || 'Happy reading - QA test gift', first: 'Qa', last: 'Receiver', email: o.gift.email || d.email.replace('@', '-r@'),
            phone: india ? '9123456780' : '2015550124', addr1: india ? '7 Gift Road' : '200 Gift Ave', addr2: india ? 'Anna Nagar' : 'Apt 2',
            zip: india ? '600040' : '10002', city: india ? 'Chennai' : 'New York', state: india ? 'Tamil Nadu' : 'New York' };
        await pf(page).locator('textarea[name=giftNote]').fill(d.gift.note);
        await fld(page, 'receiver_first_name').fill(d.gift.first);
        await fld(page, 'receiver_last_name').fill(d.gift.last);
        await fld(page, 'receiver_email').fill(d.gift.email);
        await phone(fld(page, 'receiver_phone'), d.gift.phone);
        await fld(page, 'receiver_street_address_1').fill(d.gift.addr1);
        await fld(page, 'receiver_supplemental_address_1').fill(d.gift.addr2);
        await fld(page, 'receiver_postal_code').fill(d.gift.zip);
        await fld(page, 'receiver_city').fill(d.gift.city);
        await fld(page, 'receiver_state').selectOption({ label: d.gift.state });
    }
    if (!india) {
        d.card = o.card || US_CARD;
        await fld(page, 'credit_card_number').fill(d.card);
        await fld(page, 'cvv2').fill('123');
        await fld(page, 'credit_card_exp_month').selectOption('12');
        await fld(page, 'credit_card_exp_year').selectOption('2030');
        await fld(page, 'sameBillingaddress').check();
        if (o.billingZip) await fld(page, 'billing_postal_code').fill(o.billingZip);
    }
    if (d.years === 2) await pf(page).locator('input[name=subscriptions]').nth(1).check();
    await fld(page, 'agree').check();
    const ar = fld(page, 'is_auto_renewal');
    if (await ar.isVisible().catch(() => false)) { if (o.autoRenew) await ar.check(); else await ar.uncheck(); }
    d.amount = (o.gift ? p.gift : d.years === 2 ? p.y2 : p.y1) * Number(d.copies);
    return d;
}
const submitBtn = (page) => pf(page).locator('input[type=submit]');
const confirmDialog = (page) => page.locator('.modal.show').filter({ hasText: 'Confirm Auto-Renewal' });

/** Intercept the subscription request (member/api) - nothing is created. Returns the list of request URLs / bodies. */
const MEMBER_API = /sandboxsubscription\.heartfulnessmagazine\.com\/civicrm\/.*member\/api/;
async function blockSubscription(page) {
    const sent = [];
    await page.route(MEMBER_API, (route) => { const r = route.request(); sent.push({ url: r.url(), body: r.postData() || '', method: r.method() }); return route.abort(); });
    return sent;
}
/** The JSON form data of an intercepted subscription request (from the URL or the body). */
function sentData(req) {
    const q = new URL(req.url).searchParams.get('json');
    try { return JSON.parse(q || req.body); } catch { return {}; }
}

/** Submit the print form and go to the Razorpay payment page; returns its query parameters. */
async function submitPrintToPayment(page, { autoRenew = false } = {}) {
    trackRazorpayKey(page);
    await submitBtn(page).click();
    if (autoRenew) {
        await confirmDialog(page).waitFor({ timeout: 20000 });
        await confirmDialog(page).getByRole('button', { name: /^CONFIRM$/i }).click();
    }
    await waitHost(page, (h) => h !== MAG_HOST, 120000);
    return Object.fromEntries(new URL(page.url()).searchParams);
}

/** Auto-renewal payment page: the details are a JSON "data" parameter -> { amount, currency, frequency, ref, email }. */
function arDetails(q) {
    let d = {}; try { d = JSON.parse(q.data || '{}'); } catch (e) { /* none */ }
    const sd = d.subscription_detail || {};
    return { amount: Number(sd.amount ?? q.amount), currency: sd.currency || q.currency_code, frequency: sd.frequency, ref: d.client_reference_id || q.client_reference_id, email: (d.customer_detail || {}).email, phone: (d.customer_detail || {}).phone_number, address: (d.customer_detail || {}).address };
}

// ================================================================ Razorpay (TEST mode)
const rz = G.rz;
/** One-time payment by netbanking (demo bank Success / Failure). For a failure the checkout is closed ("Yes, exit"). */
async function payOnce(page, outcome, { exitOnFailure = true } = {}) {
    await G.rzOpen(page);
    expectTestKey(page);
    await G.payNetbanking(page, outcome);
    if (outcome === 'Failure' && exitOnFailure) await G.failAndExit(page, null);
}

/** Auto-renewal (subscription) checkout: enter the mobile if asked, pay the mandate with the recurring test card. Returns the checkout text. */
async function payMandate(page, outcome) {
    const f = rz(page);
    const open = (timeout) => expect.poll(async () => /UPI|Cards|Contact details/.test(await f.locator('body').innerText({ timeout: 2000 }).catch(() => '')),
        { message: 'Razorpay subscription checkout open', timeout, intervals: [1000] }).toBe(true);
    // never reload this page: a reload while it loads gives "Payment session reset" (the checkout is then gone)
    await open(150000);
    await page.waitForTimeout(2000);
    const mob = f.getByPlaceholder(/Mobile number/i);
    for (let i = 1; i <= 3 && await mob.isVisible().catch(() => false); i++) {
        await mob.click(); await mob.press('Control+A'); await mob.press('Backspace');
        await mob.pressSequentially(RZ_MOBILE, { delay: 80 });
        if (!(await mob.inputValue().catch(() => '')).replace(/\D/g, '').endsWith(RZ_MOBILE)) continue;
        await f.getByRole('button', { name: /^Continue/i }).click();
        await mob.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    }
    const text = (await f.locator('body').innerText()).replace(/\s+/g, ' ');
    expectTestKey(page);
    await f.getByText(/^Cards$/).first().click();
    await f.locator('input[name="card.number"]').pressSequentially(AR_CARD, { delay: 30 });
    await f.locator('input[name="card.expiry"]').pressSequentially('1230', { delay: 30 });
    await f.locator('input[name="card.cvv"]').pressSequentially('123', { delay: 30 });
    await f.getByRole('button', { name: /^Continue/i }).last().click();
    // RBI card-saving prompt, card OTP (skipped) -> the demo bank page
    const secure = f.getByRole('button', { name: /Yes, secure my card/i });
    if (await secure.waitFor({ timeout: 20000 }).then(() => true, () => false)) await secure.click();
    const skip = f.getByText(/^Skip OTP$/).first();
    if (await skip.waitFor({ timeout: 20000 }).then(() => true, () => false)) await skip.click();
    const bankLink = f.getByText(/Pay on bank.s page/i).first();
    await bankLink.waitFor({ timeout: 30000 });
    const popupP = page.context().waitForEvent('page', { timeout: 60000 });
    await bankLink.click();
    const bank = await popupP;
    await bank.waitForLoadState('load', { timeout: 60000 }).catch(() => {});
    await bank.getByRole('button', { name: new RegExp('^' + outcome, 'i') }).first().click({ timeout: 60000 });
    return text;
}

/** Wait for the magazine result page after a payment; returns { url, q, text }. */
async function magResult(page) {
    await waitHost(page, (h) => h === MAG_HOST, 150000);
    await expect(page.locator('body')).toContainText(/Payment for reference ID/i, { timeout: 60000 });
    const q = Object.fromEntries(new URL(page.url()).searchParams);
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    return { url: page.url(), q, text };
}

// ================================================================ Sahaj Marg Quarterly
async function openSmq(page) {
    const res = await H.gotoWithRetry(page, C.SMQ_FORM, 90000);
    await page.locator('#first_name').waitFor({ timeout: 60000 });
    await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    return res;
}
const smqSubmit = (page) => page.locator('#_qf_Main_upload_express');
/** "INR 1150.00" - the Total Amount line of the Sahaj Marg form. */
const smqTotal = async (page) => {
    const t = (await page.getByText('Total Amount', { exact: true }).first().locator('xpath=../..').innerText()).replace(/\s+/g, ' ');
    return (/INR\s*-?[\d,.]+/.exec(t) || [t])[0];
};
async function smqQty(page, id, n) { await page.locator('#' + id).fill(String(n)); await page.locator('#' + id).press('Tab'); await page.waitForTimeout(500); }
async function smqState(page, name) {
    await page.locator('#s2id_state_province-1 a.select2-choice').click();
    await page.keyboard.type(name.slice(0, 5));
    await page.locator('.select2-result-label', { hasText: name }).first().click();
}
/** Fill the Sahaj Marg form validly (India, Tamil Nadu). */
async function fillSmq(page, { email, qty = { price_13: 1 } } = {}) {
    const d = { email: email || testEmail('smq') };
    await page.fill('#first_name', 'Qa');
    await page.fill('#last_name', 'Tester');
    await page.fill('#phone-Primary-2', IN_PHONE);
    await page.fill('#street_address-1', '12 Test Street');
    await page.fill('#supplemental_address_1-1', 'Test Nagar');
    await page.fill('#city-1', 'Chennai');
    await smqState(page, 'Tamil Nadu');
    await page.fill('#postal_code-1', '600001');
    await page.fill('#email-Primary', d.email);
    for (const [id, n] of Object.entries(qty)) await smqQty(page, id, n);
    return d;
}
/** Inline errors of the Sahaj Marg form: { fieldId: text }, plus 'phone' for the phone check. */
const smqErrors = (page) => page.evaluate(() => {
    const out = {};
    for (const e of document.querySelectorAll('label.crm-inline-error, span.crm-error')) {
        if (!e.offsetWidth || !e.innerText.trim()) continue;
        out[e.getAttribute('for') || e.className] = e.innerText.trim();
    }
    return out;
});

// ================================================================ Mailinator (public inbox) - read through its own data feed
// No page scraping: the inbox list comes from Mailinator's websocket (the one its inbox page uses) and each mail from
// fetch_public?msgid= (JSON). Fast and independent of how slowly the inbox page renders. Public inboxes: fake names only.
const MAIL_ROW = /Heartfulness|Sahaj Marg/;
const mlInbox = (email) => email.split('@')[0].toLowerCase();
/** Messages of a public inbox, newest first: [{ id, subject, time }] (3 tries). */
async function mlList(email) {
    for (let i = 0; i < 3; i++) {
        const list = await new Promise((res) => {
            let done = false;
            const finish = (v) => { if (!done) { done = true; try { ws.close(); } catch (e) { /* closed */ } res(v); } };
            const ws = new WebSocket('wss://www.mailinator.com/ws/fetchpub');
            ws.onopen = () => ws.send(JSON.stringify({ cmd: 'sub', channel: mlInbox(email) }));
            ws.onmessage = (m) => { try { const d = JSON.parse(m.data); if (Array.isArray(d.msgs)) finish(d.msgs); } catch (e) { /* ping */ } };
            ws.onerror = () => finish(null);
            setTimeout(() => finish(null), 20000);
        });
        if (list) return list.filter((x) => MAIL_ROW.test(`${x.from} ${x.subject}`)).sort((x, y) => y.time - x.time);
        await new Promise((r) => setTimeout(r, 3000));
    }
    return [];
}
/** One mail: { text, html }. */
async function mlGet(id) {
    for (let i = 0; i < 3; i++) {
        try {
            const r = await fetch(`https://www.mailinator.com/fetch_public?msgid=${encodeURIComponent(id)}`);
            const j = await r.json();
            const html = ((j.data && j.data.parts) || []).map((x) => x.body || '').join(' ');
            const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
            if (text) return { text, html };
        } catch (e) { /* retry */ }
        await new Promise((r) => setTimeout(r, 2000));
    }
    return { text: '', html: '' };
}
/** Subjects of an inbox, newest first (p is unused - kept for the callers). */
async function inboxRows(p, email) { return (await mlList(email)).map((x) => `${x.from} ${x.subject}`); }
/** Text of the n-th newest mail. */
async function openMail(p, email, n) { const l = await mlList(email); return l[n] ? (await mlGet(l[n].id)).text : ''; }
/** All mails of an inbox: [{ row, text, html }] (waits until at least `min` mails, up to `wait` ms). open: only fetch the bodies of matching subjects. */
async function mails(context, email, { min = 1, wait = 180000, open = null } = {}) {
    const deadline = Date.now() + wait;
    for (;;) {
        const list = isGmail(email) ? ((await gmailFetch(email)) || []).map((m) => ({ row: m.subject, text: m.text, html: m.html }))
            : (await mlList(email)).map((x) => ({ row: `${x.from} ${x.subject}`, id: x.id }));
        if (list.length >= min || Date.now() >= deadline) {
            for (const m of list) if (m.id) { if (!open || open.test(m.row)) Object.assign(m, await mlGet(m.id)); else m.text = ''; delete m.id; }
            return list;
        }
        await new Promise((r) => setTimeout(r, 5000));
    }
}
/** Number of mails now in an inbox. */
async function mailCount(context, email) { return (await mails(context, email, { min: 0, wait: 0, open: /$^/ })).length; }

// ================================================================ payments done in this run (shared between parallel workers)
const fs = require('fs');
const path = require('path');
const PAID_DIR = path.join(__dirname, '..', '..', 'data', 'HFN_Magazine', 'paid');
function recordPaid(id, rec) {
    fs.mkdirSync(PAID_DIR, { recursive: true });
    fs.writeFileSync(path.join(PAID_DIR, id + '.json'), JSON.stringify({ ...rec, at: Date.now() }));
}
/** The record of a payment scenario made in the last `maxAgeMin` minutes (waits up to `wait` ms for it). */
async function readPaid(id, { wait = 0, maxAgeMin = 90 } = {}) {
    const f = path.join(PAID_DIR, id + '.json');
    const deadline = Date.now() + wait;
    for (;;) {
        try { const r = JSON.parse(fs.readFileSync(f, 'utf8')); if (Date.now() - r.at < maxAgeMin * 60000) return r; } catch (e) { /* not yet */ }
        if (Date.now() >= deadline) return null;
        await new Promise((res) => setTimeout(res, 10000));
    }
}

/** Issue-log evidence: screenshot with a red banner -> docs/HFN_Magazine/Defect_Evidence/<id>.png (only when the defect is seen). */
async function evidence(page, id, text, target) {
    try {
        const dir = path.join(__dirname, '..', '..', 'docs', 'HFN_Magazine', 'Defect_Evidence');
        fs.mkdirSync(dir, { recursive: true });
        if (target) await target.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
        await page.evaluate(([id, text]) => {
            const d = document.createElement('div'); d.id = '__evidence';
            d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 15px Arial;padding:8px 12px;';
            d.textContent = `${id}: ${text}`; document.body.appendChild(d);
        }, [id, text]);
        await page.screenshot({ path: path.join(dir, id + '.png') });
        await page.evaluate(() => document.getElementById('__evidence')?.remove());
    } catch (e) { /* evidence is best effort */ }
}

// ================================================================ Existing Customers / My Subscription
const OTP_RE = /OTP below[^0-9]*(\d{4,8})/;
async function openLogin(page) {
    await H.gotoWithRetry(page, C.LOGIN, 90000);
    await page.locator('input[name=email]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1000);
}
/** GET OTP for an e-mail (a Mailinator subscriber); returns { since } = when the OTP was asked. */
async function requestOtp(page, email) {
    await openLogin(page);
    await page.locator('input[name=email]').fill(email);
    const since = Date.now() - 5000;
    await page.getByRole('button', { name: /GET OTP/i }).click();
    await page.locator('input[name=otp]').waitFor({ timeout: 45000 });
    await expect(page.locator('body')).toContainText(`One Time Passcode has been sent to your email(${email})`);
    return { since };
}
/** The OTP of the newest OTP mail received after `before.since` (polls every 5 s, up to 4 minutes). */
async function readOtp(page, email, before) {
    const since = (before && before.since) || 0;
    const deadline = Date.now() + 240000;
    for (;;) {
        for (const m of (await mlList(email)).filter((x) => x.time >= since)) {
            const r = OTP_RE.exec((await mlGet(m.id)).text);
            if (r) return r[1];
        }
        expect(Date.now() < deadline, `OTP e-mail in ${email} (asked ${new Date(since).toISOString()})`).toBe(true);
        await new Promise((r) => setTimeout(r, 5000));
    }
}
async function enterOtp(page, otp) {
    await page.locator('input[name=otp]').fill(otp);
    await page.getByRole('button', { name: /^SUBMIT$/i }).click();
}
/** Full login with the e-mail OTP; ends on My Subscription. */
async function login(page, email) {
    const before = await requestOtp(page, email);
    const otp = await readOtp(page, email, before);
    await enterOtp(page, otp);
    await page.waitForURL(/\/subscribe\/user-profile/, { timeout: 60000 });
    await expect(page.locator('body')).toContainText(/Your active subscriptions/i, { timeout: 60000 });
}
/** Open My Subscription; log in again when the session is gone. */
async function openProfile(page, email) {
    await H.gotoWithRetry(page, C.PROFILE, 90000);
    await expect(page.locator('body')).toContainText(/Your active subscriptions|Existing Customers/i, { timeout: 60000 });
    await page.waitForTimeout(3000);
    if (!(await page.locator('body').innerText()).includes(email)) await login(page, email);
}
const modal = (page) => page.locator('div[role=dialog].show');
const profileText = async (page) => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
/** Values / disabled state of every control in the open pop-up. */
const modalFields = (page) => modal(page).evaluate((m) => Object.fromEntries([...m.querySelectorAll('input[name],select[name]')].map((e) => [e.name, { value: e.value, disabled: e.disabled,
    text: e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text : undefined }])));
async function closeModal(page) {
    const m = modal(page);
    const close = m.locator('button.btn-close, button[aria-label=Close]').first();
    if (await close.isVisible().catch(() => false)) await close.click();
    else { const b = page.getByRole('button', { name: /^Close$/ }); if (await b.isVisible().catch(() => false)) await b.click(); else await page.keyboard.press('Escape'); }
    await expect(m).toBeHidden({ timeout: 15000 });
}

module.exports = {
    GMAIL, isGmail, gmailFetch,
    H, G, C, T: C.T, KD: C.KD, expect, RZ_MOBILE, IN_PHONE, US_PHONE, AR_CARD, US_CARD, US_DECLINE_ZIP, testEmail, waitHost, MAG_HOST, SMQ_HOST, trackRazorpayKey, expectTestKey,
    openPrint, pf, fld, country, setGift, phone, errors, formText, fillPrint, submitBtn, confirmDialog, MEMBER_API, blockSubscription, sentData, submitPrintToPayment,
    arDetails, rz, payOnce, payMandate, magResult, openSmq, smqSubmit, smqTotal, smqQty, smqState, fillSmq, smqErrors,
    recordPaid, readPaid, evidence, inboxRows, mails, mailCount, mlList, mlGet, OTP_RE, openLogin, requestOtp, readOtp, enterOtp, login, openProfile, modal, profileText, modalFields, closeModal,
};
