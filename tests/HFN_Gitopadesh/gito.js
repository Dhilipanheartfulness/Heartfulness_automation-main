// Helpers for the HFN Gitopadesh suite: registration forms (jQuery, WordPress), Razorpay TEST checkout, Mailinator inbox.
// Probed on awsstaging 07-Dec-2026 - see catalogue.js for the agreed scope.
const { expect } = require('@playwright/test');
const H = require('../Heartfulness.org/_shared/hfn');
const BK = require('../Heartfulness.org/_shared/link_helpers');
const C = require('./catalogue');

// ------------------------------------------------------------------ test data
/** Names accept letters only: turn a number into letters so every registration has its own names. */
const letters = (n) => String(n).split('').map((d) => 'ABCDEFGHIJ'[+d]).join('');
/** A unique Mailinator address (public inbox) - the local part is the inbox name. */
function testEmail(tag) {
    const stamp = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    return `hfngito-${String(tag).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}@mailinator.com`;
}
const PHONE = { India: { code: /\+91 \(India\)/, number: '9876543210' }, 'United States': { code: /\+1 \(United States\)/, number: '2015550123' } };
const RZ_MOBILE = '9123456789';

// ------------------------------------------------------------------ page / form
/**
 * Open a course registration page. Validation scenarios BLOCK the final submit: the registration POST to admin-ajax
 * (multipart with p_type) and the order-management call are aborted and recorded in page.__gito.sent, so nothing is
 * created in QA. The e-mail-registered lookup (also admin-ajax) is let through. Payment scenarios pass block: false.
 */
async function openForm(page, c, { block = true } = {}) {
    if (!page.__gito) {
        page.__gito = { block, sent: [] };
        await page.route(/admin-ajax\.php|order-management-service/, (route) => {
            const r = route.request();
            const isSubmit = r.method() === 'POST' && (/order-management-service/.test(r.url()) || /name="p_type"/.test(r.postData() || ''));
            if (isSubmit && page.__gito.block) { page.__gito.sent.push(r.url()); return route.abort(); }
            return route.continue();
        });
    }
    page.__gito.block = block;
    page.__gito.sent = [];
    const res = await H.gotoWithRetry(page, c.url);
    await page.locator('#gitopdesh-form').waitFor({ timeout: 60000 });
    // the form script binds its handlers in jQuery(document).ready and sets defaults 100 ms later (language = English)
    await page.waitForFunction(() => window.jQuery && jQuery._data(document, 'events') && jQuery._data(document, 'events').change, null, { timeout: 30000 });
    if (c.languages) await expect(page.locator('input[name=language]:checked')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(500);
    return res;
}

const err = (page, id) => page.locator(`#${id}_error`);
const errText = async (page, id) => ((await err(page, id).textContent().catch(() => '')) || '').trim();

/** Type like a user (the form validates on blur / change) and leave the field. */
async function type(page, sel, value) {
    const f = page.locator(sel);
    await f.click();
    await f.fill('');
    if (value) await f.pressSequentially(String(value), { delay: 15 });
    await f.press('Tab');
}

/** Searchable list (country / country code): type, then click the matching entry. */
async function pickSearchable(page, sel, typed, match) {
    await expect(async () => {
        await page.locator(sel).click();
        await page.locator(sel).fill('');
        await page.locator(sel).pressSequentially(typed, { delay: 20 }); // the list filters on key strokes
        await page.locator('.searchable ul li').filter({ visible: true }).filter({ hasText: match }).first().click({ timeout: 4000 });
    }).toPass({ timeout: 30000 });
    await page.waitForTimeout(300);
}

/** Custom radio: clicking the label span triggers the input. Retries until checked. */
async function radio(page, id) {
    await expect(async () => {
        const input = page.locator('#' + id);
        if (await input.isChecked()) return;
        const span = page.locator(`#${id}_span`);
        if (await span.isVisible().catch(() => false)) await span.click({ timeout: 4000 });
        else await input.evaluate((e) => e.click());
        await expect(input).toBeChecked({ timeout: 2000 });
    }).toPass({ timeout: 20000 });
}

/** "Are you a Heartfulness practitioner": Yes shows ID Number / Years of Practice, No hides them. */
async function practitioner(page, yes) {
    await expect(async () => {
        await page.locator(`#are_you_a_hf-${yes ? 0 : 1}_span`).click({ timeout: 4000 });
        if (yes) await expect(page.locator('#if_yes_hfn')).toBeVisible({ timeout: 2000 });
        else await expect(page.locator('#if_yes_hfn')).toBeHidden({ timeout: 2000 });
    }).toPass({ timeout: 25000 });
}

async function selectLanguage(page, lang) {
    const input = page.locator(`input[name=language][value="${lang}"]`);
    await expect(async () => {
        await input.evaluate((e) => e.click());
        await expect(input).toBeChecked({ timeout: 2000 });
    }).toPass({ timeout: 15000 });
    await page.waitForTimeout(400);
}

/** Enabled, visible <option> values of a select. */
const options = (page, sel) => page.locator(`${sel} option`).evaluateAll((os) => os.filter((o) => o.value && !o.disabled && !o.hidden).map((o) => o.value));

/** Visible radios of a group: [{id, value, checked}]. */
const visibleRadios = (page, name) => page.locator(`input[name="${name}"]`).evaluateAll((es) => es
    .filter((e) => e.style.display !== 'none' && getComputedStyle(e).display !== 'none' && (!e.nextElementSibling || getComputedStyle(e.nextElementSibling).display !== 'none'))
    .map((e) => ({ id: e.id, value: e.value, checked: e.checked })));

/** Age -> batch -> course schedule -> time, as a user would (each choice drives the next list). */
async function chooseSchedule(page, c, { age, batch } = {}) {
    await page.locator('#age').selectOption(age || c.ages[0]);
    await page.waitForTimeout(300);
    if (!c.batch) return {};
    const batches = await options(page, '#batch');
    expect(batches.length, 'batch options').toBeGreaterThan(0);
    const b = batch || batches[0];
    await page.locator('#batch').selectOption(b);
    await page.waitForTimeout(300);
    const schedules = await visibleRadios(page, 'class_schedule');
    expect(schedules.length, `class schedule options for age ${age || c.ages[0]} / batch ${b}`).toBeGreaterThan(0);
    const s = schedules.find((x) => x.checked) || schedules[0];
    await page.locator('#' + s.id).evaluate((e) => { if (!e.checked) e.click(); else e.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(300);
    const slots = await visibleRadios(page, 'timeslot');
    expect(slots.length, `time options for ${s.value}`).toBeGreaterThan(0);
    const t = slots.find((x) => x.checked) || slots[0];
    if (!t.checked) await page.locator('#' + t.id).evaluate((e) => e.click());
    return { batch: b, schedule: s.value, time: t.value };
}

const CONSENTS = ['agree', 'understand', 'read_course_model', 'legal_action'];
async function tickConsents(page, on = true) {
    for (const id of CONSENTS) await page.locator('#' + id).evaluate((e, want) => { if (e.checked !== want) e.click(); }, on);
}

/**
 * Fill the whole form validly. Returns what was entered (names are shown upper-case by the site).
 * o: { email, lang, level (radio id), country ('India' | 'United States'), hfn: {id, years} | null, age }
 */
async function fillValid(page, c, o = {}) {
    const tag = letters(Date.now() % 1e6);
    const data = { parent: `QAPARENT ${tag}`, child: `QACHILD ${tag}`, email: o.email || testEmail(`${c.code}-form`), country: o.country || 'India' };
    if (c.languages) await selectLanguage(page, o.lang || 'English');
    if (c.parent) { await type(page, '#first_name_parent', 'QAPARENT'); await type(page, '#last_name_parent', tag); }
    const ph = PHONE[data.country];
    await pickSearchable(page, '#country_code', data.country, ph.code);
    await type(page, '#whatsapp_number', ph.number);
    await type(page, '#email', data.email);
    await expect(err(page, 'email')).toHaveText('', { timeout: 15000 }); // waits for the "already registered" lookup
    await pickSearchable(page, '#country', data.country, new RegExp('^' + H.esc(data.country) + '$'));
    await type(page, '#state', data.country === 'India' ? 'Telangana' : 'California');
    await type(page, '#city', data.country === 'India' ? 'Hyderabad' : 'Fremont');
    if (o.hfn) { await practitioner(page, true); await type(page, '#if_yes_hfn', o.hfn.id); await type(page, '#if_yes_hfn2', o.hfn.years); }
    else await practitioner(page, false);
    await type(page, '#first_name', 'QACHILD');
    await type(page, '#last_name', tag);
    if (!c.parent) data.child = data.parent = `QACHILD ${tag}`;
    await radio(page, 'gender-0');
    if (o.level) await radio(page, o.level);
    else if (!(await page.locator('input[name=level]:checked').count())) await radio(page, 'level-0');
    data.sched = await chooseSchedule(page, c, { age: o.age });
    await tickConsents(page, true);
    return data;
}

/** All error messages currently shown under fields: {fieldId: text}. */
const shownErrors = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[id$="_error"]')]
    .map((e) => [e.id.replace(/_error$/, ''), e.textContent.trim()]).filter(([, t]) => t)));

async function submit(page) {
    await page.locator('#submit_gita').click();
    await page.waitForTimeout(1200);
}

/**
 * Broken images: anything broken fails at once, EXCEPT the images on the write-node host (DEF-GITO-IMG-1), which are
 * checked last as the known defect - so a new broken image is never hidden behind it.
 */
async function expectImages(page, test) {
    const bad = await BK.brokenImages(page);
    const writeNode = (u) => /prodeduwritenode\.heartfulness\.org/.test(u);
    expect(bad.filter((u) => !writeNode(u)), 'broken images').toEqual([]);
    if (bad.some(writeNode)) {
        H.knownDefect(test, ...C.KD('DEF-GITO-IMG-1'));
        expect(bad, 'broken images (prodeduwritenode host)').toEqual([]);
    }
}

// ------------------------------------------------------------------ payment page / Razorpay (TEST mode)
const PAY_URL = /payments\.staging\.heartfulness\.org/;

/** Submit a valid form and wait for the payment page. Returns its query parameters. */
async function submitToPayment(page) {
    page.__rzKeys = [];
    if (!page.__rzListener) {
        page.__rzListener = true;
        page.context().on('request', (r) => {
            const m = /key_id=(rzp_[a-z]+_[A-Za-z0-9]+)/.exec(r.url() + ' ' + (r.postData() || ''));
            if (m && page.__rzKeys && !page.__rzKeys.includes(m[1])) page.__rzKeys.push(m[1]);
        });
    }
    await page.locator('#submit_gita').click();
    await page.waitForURL(PAY_URL, { timeout: 120000 });
    const q = Object.fromEntries(new URL(page.url()).searchParams);
    return q;
}

const rz = (page) => page.frameLocator('iframe[src*="api.razorpay.com"]').first();

/** Wait for the Razorpay checkout (test mode), enter the contact mobile when it is asked again. Returns the checkout text. */
async function rzOpen(page) {
    const f = rz(page);
    const mob = f.getByPlaceholder(/Mobile number/i);
    // the checkout opens on its payment options OR on a "Contact details" screen that asks the mobile first
    const opened = (timeout) => expect.poll(async () => {
        const body = await f.locator('body').innerText({ timeout: 2000 }).catch(() => '');
        return /Netbanking|Cards|UPI|Contact details/i.test(body) || await mob.isVisible().catch(() => false);
    }, { message: 'Razorpay checkout open (payment options or contact details)', timeout, intervals: [1000] }).toBe(true);
    try {
        await opened(60000);
    } catch {
        // seen when several payments run at once: the checkout stays half-loaded. A user refreshes the payment page -> do the same once.
        const shot = require('path').join('test-results', `razorpay-not-open-${Date.now()}.png`);
        await page.screenshot({ path: shot }).catch(() => {});
        console.log(`   Razorpay checkout not open after 60 s - reloading the payment page once (screenshot ${shot})`);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await opened(90000);
    }
    const text = (await f.locator('body').innerText()).replace(/\s+/g, ' ');
    // TEST mode: the checkout's own requests carry the Razorpay key - it must be a test key (the "Test Mode" ribbon is drawn, not text)
    expect((page.__rzKeys || []).join(' '), 'Razorpay key seen in the checkout requests').toMatch(/rzp_(test|live)_/);
    expect(page.__rzKeys.every((k) => k.startsWith('rzp_test_')), `Razorpay TEST key only - never a live payment (${page.__rzKeys.join(', ')})`).toBe(true);
    // Razorpay may ask for the mobile again ("Contact details"), sometimes a moment after the checkout shows.
    // While the checkout is still rendering it can drop keystrokes (seen: only "9123" typed) -> check the value, type again.
    await mob.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    for (let i = 1; i <= 3 && await mob.isVisible().catch(() => false); i++) {
        await mob.click();
        await mob.press('Control+A');
        await mob.press('Backspace');
        await mob.pressSequentially(RZ_MOBILE, { delay: 80 }); // fill() is not accepted by the checkout
        const typed = (await mob.inputValue().catch(() => '')).replace(/\D/g, '');
        if (!typed.endsWith(RZ_MOBILE)) { console.log(`   Razorpay mobile typed as "${typed}" - typing again`); continue; }
        await f.getByRole('button', { name: /^Continue/i }).click();
        await mob.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    }
    await expect(mob, 'Razorpay contact details accepted').toBeHidden({ timeout: 5000 });
    await expect(f.getByText(/^Netbanking$/).first()).toBeVisible({ timeout: 30000 });
    return text;
}

/** In Razorpay's demo bank window click Success / Failure. `start` performs the click that opens the window. */
async function demoBank(page, start, outcome) {
    const popupP = page.context().waitForEvent('page', { timeout: 45000 });
    await start();
    const bank = await popupP;
    await bank.waitForLoadState('load', { timeout: 60000 }).catch(() => {});
    // the demo bank page can be slow to draw its buttons when the PC / Razorpay is busy
    await bank.getByRole('button', { name: new RegExp('^' + outcome, 'i') }).first().click({ timeout: 60000 });
}

async function payNetbanking(page, outcome) {
    const f = rz(page);
    await f.getByText(/^Netbanking$/).first().click({ timeout: 45000 });
    const sbi = f.getByText(/^State Bank of India$/).first();
    await sbi.waitFor({ state: 'visible', timeout: 45000 });
    await demoBank(page, () => sbi.click(), outcome);
}

async function payCard(page, outcome) {
    const f = rz(page);
    await f.getByText(/^Cards$/).first().click();
    await f.locator('input[name="card.number"]').pressSequentially('4111111111111111', { delay: 30 });
    await f.locator('input[name="card.expiry"]').pressSequentially('1230', { delay: 30 });
    await f.locator('input[name="card.cvv"]').pressSequentially('123', { delay: 30 });
    const name = f.locator('input[name="card.name"]');
    if (await name.isVisible().catch(() => false)) await name.fill('QA TEST');
    await demoBank(page, async () => {
        await f.getByRole('button', { name: /^(Continue|Pay)/i }).last().click();
        const later = f.getByRole('button', { name: /maybe later|skip|not now/i }).first();
        if (await later.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) await later.click();
    }, outcome);
}

/** After a declined payment: Razorpay's failure message, close it, close the checkout and confirm the exit. */
async function failAndExit(page, c) {
    const f = rz(page);
    const atFailurePage = () => !!c && new URL(page.url()).pathname.replace(/\/?$/, '/') === c.failure;
    await expect(f.getByText(/Payment could not be completed/i).first()).toBeVisible({ timeout: 90000 });
    await expect(async () => {
        // Razorpay / the site sometimes closes the checkout by itself after the failure - nothing left to close then
        if (atFailurePage() || !(await page.locator('iframe[src*="api.razorpay.com"]').count())) return;
        const close = f.getByRole('button', { name: 'Close', exact: true });
        if (await close.count()) await close.last().click({ timeout: 3000 }).catch(() => {});
        await f.locator('[data-testid="checkout-close"]').click({ timeout: 5000 });
        await f.getByRole('button', { name: /Yes,? exit/i }).click({ timeout: 5000 });
    }).toPass({ timeout: 60000 });
}

/** The site's result page after the payment: checks status, amount, currency and pnr. Returns the registration number. */
async function expectResult(page, c, { success, amount, currency = 'INR' }) {
    const path = success ? c.success : c.failure;
    await page.waitForURL((u) => u.pathname.replace(/\/?$/, '/') === path, { timeout: 120000 });
    const q = Object.fromEntries(new URL(page.url()).searchParams);
    if (success) {
        expect(q.status, 'status after a successful payment').toBe('PAYMENT_COMPLETED');
        await expect(page.getByText(/Payment Successful/i).first()).toBeVisible({ timeout: 30000 });
    } else {
        await expect(page.getByText(/Payment Failed/i).first()).toBeVisible({ timeout: 30000 });
        await expect(page.locator('body')).toContainText(/do the registration again/i);
    }
    expect(Number(q.amount), 'amount on the result page').toBe(amount);
    expect(q.currency, 'currency on the result page').toBe(currency);
    expect(q.pnr || '', 'registration number prefix').toMatch(new RegExp('^' + c.pnr + '\\d+$'));
    return q.pnr.replace(c.pnr, '');
}

const money = (n, currency) => (currency === 'INR' ? '₹' + Number(n).toLocaleString('en-IN') : '$' + n);

// ------------------------------------------------------------------ Mailinator (public inbox)
const SUBJECT = /Registration Confirmation for Gitopadesh course/i;

/**
 * The text of the mail in an inbox row. Read straight from Mailinator's message data (fetch_public?msgid=<row id>,
 * the same request its viewer makes), because the viewer itself sometimes stays blank. Falls back to the viewer.
 */
async function mailText(p, row) {
    const id = String(await row.getAttribute('id')).replace(/^row_/, '');
    for (let tryNo = 1; tryNo <= 3; tryNo++) {
        const res = await p.request.get(`https://www.mailinator.com/fetch_public?msgid=${encodeURIComponent(id)}`, { timeout: 30000 }).catch(() => null);
        const json = res && res.ok() ? await res.json().catch(() => null) : null;
        const part = ((json && json.data && json.data.parts) || []).find((x) => /text\/(html|plain)/i.test(JSON.stringify(x.headers || {})) && /\w/.test(x.body || '') && x.body !== 'attachment removed');
        if (part) {
            const text = await p.evaluate((html) => {
                const d = new DOMParser().parseFromString(html, 'text/html');
                d.querySelectorAll('br, p, div, tr, li, h1, h2, h3, td').forEach((el) => el.append(' '));
                return d.body ? d.body.textContent : html;
            }, part.body);
            if (/\w/.test(text)) return text.replace(/\s+/g, ' ');
        }
        await p.waitForTimeout(5000);
    }
    // fallback: Mailinator's viewer (reload and open the mail again when it stays blank)
    await row.click();
    const body = p.frameLocator('#html_msg_body').locator('body');
    for (let tryNo = 1; ; tryNo++) {
        if (await expect(body).toContainText(/\w/, { timeout: 30000 }).then(() => true, () => false)) break;
        if (tryNo >= 3) await expect(body, 'Mailinator message body').toContainText(/\w/, { timeout: 5000 });
        await p.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
        await p.locator('tr[id^="row_"]').filter({ hasText: SUBJECT }).first().click({ timeout: 30000 }).catch(() => {});
    }
    return (await body.innerText()).replace(/\s+/g, ' ');
}

/**
 * Open the public inbox in a new tab; returns the confirmation mail text, or null when none arrived within `wait` ms
 * (wait 0 = one look). Mailinator fills the inbox list over a websocket some seconds AFTER the page loads, so each
 * look gives the list 30 s to appear.
 */
async function confirmationMail(context, email, { wait = 240000 } = {}) {
    const inbox = email.split('@')[0];
    const p = await context.newPage();
    try {
        const deadline = Date.now() + wait;
        for (;;) {
            await p.goto(`https://www.mailinator.com/v4/public/inboxes.jsp?to=${inbox}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
            const row = p.locator('tr[id^="row_"]').filter({ hasText: SUBJECT }).first();
            if (await row.waitFor({ timeout: 30000 }).then(() => true, () => false)) return await mailText(p, row);
            if (Date.now() > deadline) return null;
            await p.waitForTimeout(10000);
        }
    } finally {
        await p.close().catch(() => {});
    }
}

module.exports = {
    H, BK, C, T: C.T, KD: C.KD, expectImages, letters, testEmail, PHONE, openForm, err, errText, type, pickSearchable, radio, practitioner, selectLanguage,
    options, visibleRadios, chooseSchedule, tickConsents, CONSENTS, fillValid, shownErrors, submit, submitToPayment, PAY_URL, rz, rzOpen,
    payNetbanking, payCard, failAndExit, expectResult, money, confirmationMail, SUBJECT,
};
