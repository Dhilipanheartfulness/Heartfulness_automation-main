// HFN Gitopadesh | 03 Payments - real registrations on QA paid in Razorpay TEST mode (demo bank Success / Failure).
// Viśva-sākṣī covers every payment mode (netbanking, card, UPI offered); the other courses pay by netbanking, one language
// per course is the FAILURE scenario and every other language a SUCCESS scenario. Never a live payment, never a donation.
//
// Speed: a payment scenario does NOT wait for its confirmation e-mail. It records its Mailinator inbox, and the LAST
// scenario of its group (GITO-<course>-MAIL-n) checks every inbox of the group together - by then the mails have arrived.
// The groups (catalogue.PAY_GROUPS) are separate parts, so they run in parallel on different workers.
const { expect } = require('@playwright/test');
const G = require('./gito');
const { C, T } = G;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Gitopadesh | 03 Payments');
test.use({ actionTimeout: 20000 });

const PAY_TIMEOUT = 300000; // form + checkout + demo bank + result page
const MAIL_WAIT = 600000; // a successful payment's confirmation mail must arrive within 10 min (17-Dec: arrived 4-6 min after payment)
const NO_MAIL_WAIT = 60000; // a failed payment's inbox is checked at least this long after the failure

/** Registrations made by the payment scenarios of one group, checked by the group's MAIL scenario. */
const inboxes = new Map(); // scenario id -> { email, success, pnr, data, at }

/** Fill the form, go to the payment page and check the amount there and in the Razorpay checkout (test key). */
async function toCheckout(page, c, { lang, lvl, hfn, email }) {
    await G.openForm(page, c, { block: false });
    const data = await G.fillValid(page, c, { email, lang, level: lvl.id, hfn });
    const q = await G.submitToPayment(page);
    expect(q.amount, 'amount sent to the payment page').toBe(lvl.inr.toFixed(2));
    expect(q.currency_code, 'currency sent to the payment page').toBe('INR');
    await G.rzOpen(page);
    // the price summary is filled in a moment after the checkout opens - wait for it
    await expect(G.rz(page).locator('body'), 'amount in the Razorpay checkout').toContainText(G.money(lvl.inr, 'INR'), { timeout: 30000 });
    return data;
}

/** One complete netbanking (or card) registration; records the inbox for the group's e-mail check. */
async function pay(page, id, c, { lang = 'English', outcome, hfn, mode = 'netbanking' }) {
    test.setTimeout(PAY_TIMEOUT);
    const lvl = C.paidLevel(c, lang);
    const email = G.testEmail(`${c.code}-${lang.slice(0, 3)}-${mode === 'card' ? 'card' : outcome[0]}`);
    const data = await toCheckout(page, c, { lang, lvl, hfn, email });
    if (mode === 'card') await G.payCard(page, outcome);
    else await G.payNetbanking(page, outcome);
    if (outcome === 'Success') {
        const pnr = await G.expectResult(page, c, { success: true, amount: lvl.inr });
        inboxes.set(id, { email, success: true, pnr, data, at: Date.now() });
        return email;
    }
    await G.failAndExit(page, c);
    await G.expectResult(page, c, { success: false, amount: lvl.inr });
    inboxes.set(id, { email, success: false, at: Date.now() });
    return email;
}

/** Registration from the United States: the payment page / checkout must be in USD. No payment is made. */
async function usdAmount(page, c) {
    test.setTimeout(240000);
    const lvl = c.paid;
    await G.openForm(page, c, { block: false });
    await G.fillValid(page, c, { country: 'United States', level: lvl.id, email: G.testEmail(`${c.code}-usd`) });
    await expect(page.locator('#currency-1'), 'USD selected').toBeChecked();
    const q = await G.submitToPayment(page);
    expect(q.amount, 'amount sent to the payment page').toBe(lvl.usd.toFixed(2));
    expect(q.currency_code, 'currency sent to the payment page').toBe('USD');
    await expect(G.rz(page).locator('body'), 'USD amount in the Razorpay checkout').toContainText(new RegExp('\\$\\s?' + lvl.usd + '\\b'), { timeout: 90000 });
}

/** The group's e-mail check: every success has its confirmation (registration number + names), every failure none. */
async function checkMails(context, ids) {
    test.setTimeout(MAIL_WAIT + 360000);
    const problems = [];
    const notRun = ids.filter((id) => !inboxes.has(id));
    const records = ids.filter((id) => inboxes.has(id)).map((id) => ({ id, ...inboxes.get(id) }));
    expect(records.length, `registrations to check (payment scenarios that did not finish: ${notRun.join(', ') || 'none'})`).toBeGreaterThan(0);
    const mailProblems = (r, mail) => {
        if (!mail) return [`${r.id}: no confirmation e-mail in ${r.email}`];
        const p = [];
        if (!new RegExp('Registration number\\s*:?\\s*' + r.pnr + '\\b', 'i').test(mail)) p.push(`${r.id}: e-mail without registration number ${r.pnr}`);
        if (!mail.toUpperCase().includes(r.data.child.toUpperCase())) p.push(`${r.id}: e-mail does not name the student ${r.data.child}`);
        if (!mail.toUpperCase().includes(r.data.parent.toUpperCase())) p.push(`${r.id}: e-mail does not address ${r.data.parent}`);
        return p;
    };
    // rounds over all inboxes still waiting: a mail counts as missing only when it is not there MAIL_WAIT after its payment
    let pending = records.filter((x) => x.success);
    for (let round = 1; pending.length; round++) {
        const again = [];
        for (const r of pending) {
            const mail = await G.confirmationMail(context, r.email, { wait: 0 });
            if (mail) problems.push(...mailProblems(r, mail));
            else if (Date.now() > r.at + MAIL_WAIT) problems.push(`${r.id}: no confirmation e-mail in ${r.email} within ${MAIL_WAIT / 60000} min of the payment`);
            else again.push(r);
        }
        pending = again;
        if (pending.length) {
            if (round === 1) console.log(`   e-mail check: not arrived yet (waiting up to ${MAIL_WAIT / 60000} min after each payment): ${pending.map((r) => r.id).join(', ')}`);
            await new Promise((res) => setTimeout(res, 20000));
        }
    }
    for (const r of records.filter((x) => !x.success)) {
        const wait = r.at + NO_MAIL_WAIT - Date.now();
        if (wait > 0) await new Promise((res) => setTimeout(res, wait));
        if (await G.confirmationMail(context, r.email, { wait: 0 })) problems.push(`${r.id}: a confirmation e-mail arrived for a FAILED payment (${r.email})`);
    }
    if (notRun.length) console.log(`   e-mail check skipped for ${notRun.join(', ')} (payment scenario did not finish)`);
    if (problems.length) console.log(`   e-mail problems: ${problems.join(' | ')}`);
    expect(problems, 'confirmation e-mail problems').toEqual([]);
}

// ---------------------------------------------------------------- scenario bodies by id
const VS = C.course('VS');
const PR = C.course('PR');
const BODIES = {
    'GITO-VS-PAY-NB-S': async ({ page }, id) => {
        const email = await pay(page, id, VS, { outcome: 'Success', hfn: { id: 'CVCVCV111', years: '5' } });
        // the paid e-mail cannot register a second time
        await G.openForm(page, VS);
        await G.type(page, '#email', email);
        await expect(G.err(page, 'email')).toHaveText(/Email id already registered/i, { timeout: 20000 });
    },
    'GITO-VS-PAY-CARD-S': async ({ page }, id) => { await pay(page, id, VS, { outcome: 'Success', mode: 'card' }); },
    'GITO-VS-PAY-UPI': async ({ page }) => {
        test.setTimeout(PAY_TIMEOUT);
        await toCheckout(page, VS, { lvl: VS.paid, email: G.testEmail('VS-upi') });
        const f = G.rz(page);
        await f.getByText(/^UPI$/).first().click();
        await expect(f.locator('body'), 'UPI QR offered').toContainText(/QR/i, { timeout: 30000 });
        // a test-mode UPI QR cannot be paid by a script (OBS-GITO-2) - the payment is not completed
    },
    'GITO-PR-PAY-FREE': async ({ page }) => {
        test.setTimeout(240000);
        // the free module hands over to the PRODUCTION donation site: record the hand-over, never load it (nothing is donated)
        let donation = null;
        await page.route(/donations\.heartfulness\.org/, (route) => { if (!donation) donation = route.request().url(); return route.abort(); });
        try {
            await G.openForm(page, PR, { block: false });
            await G.fillValid(page, PR, { level: 'level-0', email: G.testEmail('PR-free') });
            await expect(page.locator('#submit_gita')).toHaveValue('Register & Donate');
            await page.locator('#submit_gita').click();
            await expect.poll(() => donation, { message: 'hand-over to the donation page', timeout: 120000 }).toMatch(/^https:\/\/donations\.heartfulness\.org\/gitopadesh\/?/);
        } finally {
            await page.unroute(/donations\.heartfulness\.org/);
        }
    },
};
/** Body for a language / USD scenario id: GITO-<code>-PAY-<LAN>-<S|F> or GITO-<code>-PAY-USD. */
function bodyFor(id) {
    if (BODIES[id]) return BODIES[id];
    const m = /^GITO-(\w+)-PAY-(\w+?)(?:-(S|F))?$/.exec(id);
    const c = C.course(m[1]);
    if (m[2] === 'USD') return async ({ page }) => { await usdAmount(page, c); };
    const lang = (c.languages || ['English']).find((l) => l.slice(0, 3).toUpperCase() === m[2]);
    if (!lang) throw new Error(`no language for ${id}`);
    return async ({ page }) => { await pay(page, id, c, { lang, outcome: m[3] === 'F' ? 'Failure' : 'Success' }); };
}

for (const g of C.PAY_GROUPS) {
    test.describe(g.name, () => {
        test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });
        for (const id of g.ids) {
            const body = bodyFor(id);
            test(T(id), async (fixtures) => { await body(fixtures, id); });
        }
        if (g.mail) test(T(g.mail), async ({ context }) => { await checkMails(context, g.ids.filter((id) => /-(S|F)$/.test(id))); });
    });
}

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
