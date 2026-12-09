// HFN Magazine | 02 Print subscription payments - TEST mode only. India: Razorpay (key rzp_test_) netbanking success / failure, 2-year plan,
// gift; auto-renewal (Razorpay subscription / card mandate) success / failure and its listing in My Subscription. United States: the sandbox
// card gateway (success, decline, invalid card). The confirmation e-mails (Mailinator). Each payment creates a QA subscription on staging.
// The groups run in parallel; the e-mail scenario reads what the others paid from data/HFN_Magazine/paid/.
const { expect } = require('@playwright/test');
const M = require('./mag');
const { H, C, T } = M;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Magazine | 02 Print payments');
test.use({ actionTimeout: 20000 });

const body = (page) => page.locator('body');
const fmtINR = (n) => n.toLocaleString('en-IN');

/** India one-time payment (auto-renewal off): fill, submit, check the payment page, pay, check the result page. */
async function payIndia(page, id, form, outcome) {
    test.setTimeout(420000);
    await M.openPrint(page);
    const d = await M.fillPrint(page, { country: 'India', autoRenew: false, ...form });
    const q = await M.submitPrintToPayment(page);
    expect(new URL(page.url()).hostname, 'payment page').toMatch(/^payments\./);
    expect(q.account_id).toBe('razorpay_het_hfn_magazine');
    expect(Number(q.amount), 'amount on the payment page').toBe(d.amount);
    expect(q.auto_renewal, 'auto renewal off').toBe('0');
    expect(q.client_reference_id, 'reference id').toMatch(/^HFNMAG\d+$/);
    await M.G.rzOpen(page);
    M.expectTestKey(page);
    await expect(M.rz(page).locator('body'), 'amount in the checkout').toContainText(`₹${fmtINR(d.amount)}`, { timeout: 30000 });
    await M.payOnce(page, outcome);
    const r = await M.magResult(page);
    expect(r.url).toMatch(/\/subscribe\/print-subscription-confirmation/);
    expect(r.q.client_reference_id || r.text, 'same reference id').toContain(q.client_reference_id);
    M.recordPaid(id, { email: d.email, ref: q.client_reference_id, amount: d.amount, success: outcome === 'Success', gift: d.gift || null });
    return { d, q, r };
}

async function INF({ page }) {
    const { q, r } = await payIndia(page, 'MAG-PAY-IN-F', { lang: 'Hindi', copies: 1, email: M.testEmail('in-f') }, 'Failure');
    expect(r.q.status).toBe('failed');
    expect(r.text).toContain('Payment Failed!');
    expect(r.text).toContain(`Payment for reference ID ${q.client_reference_id} could not be`);
    expect(r.text).not.toContain('is successful');
    H.knownDefect(test, ...C.KD('DEF-MAG-TXT-1'));
    expect(r.text).toContain('could not be processed');
}

test.describe('India payments - success / failure', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('MAG-PAY-IN-S'), async ({ page }) => {
        const { q, r } = await payIndia(page, 'MAG-PAY-IN-S', { lang: 'Tamil', copies: 2, email: M.testEmail('in-s') }, 'Success');
        expect(r.q.status).toBe('successful');
        expect(r.text).toContain(`Thank you for subscribing to Heartfulness Magazine. Payment for reference ID ${q.client_reference_id} is successful.`);
        await expect(page.getByText(/^Create Subscription$/).first(), 'My Subscription button').toBeVisible();
    });

    test(T('MAG-PAY-IN-F'), INF);
});

// second group runs in parallel with the first; its e-mail scenario waits for the records of the other groups
test.describe('India payments - 2 years and gift', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('MAG-PAY-IN2-S'), async ({ page }) => {
        const { q, r } = await payIndia(page, 'MAG-PAY-IN2-S', { lang: 'English', copies: 1, years: 2, email: M.testEmail('in2-s') }, 'Success');
        expect(Number(q.amount)).toBe(2900);
        expect(r.q.status).toBe('successful');
        expect(r.text).toContain(`Payment for reference ID ${q.client_reference_id} is successful.`);
    });

    test(T('MAG-PAY-GIFT-S'), async ({ page }) => {
        const email = M.testEmail('gift-s');
        const { d, q, r } = await payIndia(page, 'MAG-PAY-GIFT-S', { lang: 'Tamil', copies: 2, email, gift: { email: email.replace('@', '-r@') } }, 'Success');
        expect(Number(q.amount), 'gift price 800 × 2').toBe(1600);
        expect(d.gift.email, 'receiver e-mail').toMatch(/-r@/);
        expect(r.q.status).toBe('successful');
        expect(r.text).toContain(`Payment for reference ID ${q.client_reference_id} is successful.`);
    });
});

test.describe('Auto-renewal payments', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });
    let arEmail = null;

    async function payAR(page, id, outcome) {
        test.setTimeout(480000);
        await M.openPrint(page);
        const d = await M.fillPrint(page, { country: 'India', lang: 'Tamil', copies: 2, autoRenew: true, email: M.testEmail('ar-' + outcome[0].toLowerCase(), { login: true }) }); // Mailinator: the subscription checkout never opens for a "+" address; AR-S also logs in (AR-LIST)
        await expect(M.fld(page, 'is_auto_renewal')).toBeChecked();
        const q = await M.submitPrintToPayment(page, { autoRenew: true });
        expect(q.auto_renewal, 'auto renewal on').toBe('1');
        const ad = M.arDetails(q);
        expect(ad.amount, 'yearly amount').toBe(3000);
        expect(ad.currency).toBe('INR');
        expect(ad.frequency).toBe('YEARLY');
        expect(ad.email).toBe(d.email);
        expect(ad.ref).toMatch(/^HFNMAG\d+$/);
        q.client_reference_id = ad.ref;
        const checkout = await M.payMandate(page, outcome);
        expect(checkout, 'refundable ₹5 now').toMatch(/refundable amount of ₹\s?5/);
        expect(checkout, 'yearly amount').toContain('₹3,000');
        const r = await M.magResult(page);
        expect(r.q.renewal).toBe('1');
        expect(r.text).toContain(`Payment for reference ID ${q.client_reference_id}`);
        M.recordPaid(id, { email: d.email, ref: q.client_reference_id, success: outcome === 'Success' });
        return { d, q, r };
    }

    test(T('MAG-PAY-AR-S'), async ({ page }) => {
        const { d, r } = await payAR(page, 'MAG-PAY-AR-S', 'Success');
        expect(r.q.subscription_status).toBe('INITIATED');
        expect(r.text).toMatch(/is successful/);
        expect(r.text).toContain('auto-renewal enabled');
        arEmail = d.email;
        if (r.text.includes('Thank you for renewing')) await M.evidence(page, 'DEF-MAG-AR-2', 'NEW subscription with auto-renewal - result page says "Thank you for renewing … has been renewed"');
        H.knownDefect(test, ...C.KD('DEF-MAG-AR-2'));
        expect(r.text, 'new-subscription wording').not.toContain('Thank you for renewing');
    });

    test(T('MAG-PAY-AR-LIST'), async ({ page }) => {
        test.setTimeout(480000);
        expect(arEmail, 'MAG-PAY-AR-S paid').toBeTruthy();
        await M.login(page, arEmail);
        const txt = await M.profileText(page);
        expect(txt).toContain('Your active subscriptions');
        if (txt.includes('No active Subscriptions for your account')) await M.evidence(page, 'DEF-MAG-AR-3', `Logged in as ${arEmail} right after the auto-renewal subscription was paid: "No active Subscriptions for your account"`, page.getByText('No active Subscriptions').first());
        H.knownDefect(test, ...C.KD('DEF-MAG-AR-3'));
        expect(txt, 'the new subscription listed').not.toContain('No active Subscriptions for your account');
        expect(txt).toContain('Auto Renewal Enabled');
    });

    test(T('MAG-PAY-AR-F'), async ({ page }) => {
        const { r } = await payAR(page, 'MAG-PAY-AR-F', 'Failure');
        expect(r.q.subscription_status).toBe('FAILED');
        expect(r.text).toContain('Payment Failed');
        expect(r.text).not.toMatch(/is successful/);
        H.knownDefect(test, ...C.KD('DEF-MAG-TXT-1'));
        expect(r.text).toContain('could not be processed');
    });

    test(T('MAG-PAY-AR-PLUS'), async ({ page }) => {
        test.setTimeout(300000);
        await M.openPrint(page);
        const email = `mag-plus+ar${Date.now().toString(36).slice(-5)}@mailinator.com`; // public test inbox: no real address in the evidence
        await M.fillPrint(page, { country: 'India', lang: 'Tamil', copies: 2, autoRenew: true, email });
        const pre = page.waitForResponse((r) => /subscription\/preSubscribe/.test(r.url()), { timeout: 150000 })
            .then(async (r) => ({ status: r.status(), body: (await r.text().catch(() => '')).slice(0, 300), sent: r.request().postData() || '' }));
        const q = await M.submitPrintToPayment(page, { autoRenew: true });
        expect(M.arDetails(q).email, 'the "+" e-mail reaches the payment page').toBe(email);
        const a = await pre;
        if (a.status !== 200) {
            await page.waitForTimeout(3000);
            const shown = (a.sent.match(/"email":"([^"]*)"/) || [])[1] || '?';
            await M.evidence(page, 'DEF-MAG-PLUS-2', `Auto-renewal for ${email}: preSubscribe sent "${shown}" and answered ${a.status} ${(a.body.match(/"message":"([^"]*)"/) || [])[1] || ''} - the checkout never opens`);
        }
        H.knownDefect(test, ...C.KD('DEF-MAG-PLUS-2'));
        expect(a.status, `preSubscribe answer (${a.body})`).toBe(200);
    });
});

test.describe('United States payments', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });
    const apiAnswer = (page) => page.waitForResponse((r) => M.MEMBER_API.test(r.url()), { timeout: 120000 }).then(async (r) => { try { return await r.json(); } catch (e) { return { raw: await r.text().catch(() => '') }; } });

    test(T('MAG-PAY-US-S'), async ({ page }) => {
        test.setTimeout(300000);
        await M.openPrint(page);
        const d = await M.fillPrint(page, { country: 'United States', email: M.testEmail('us-s') });
        const ans = apiAnswer(page);
        await M.submitBtn(page).click();
        const a = await ans;
        expect(a.message, `gateway answer ${JSON.stringify(a)}`).toBe('success');
        expect(Number(a.amount)).toBe(65);
        expect(String(a.invoice_id)).toMatch(/^HFNMAG\d+$/);
        await page.waitForURL(/print-subscription-confirmation/, { timeout: 90000 });
        const q = Object.fromEntries(new URL(page.url()).searchParams);
        expect(q.payment_status).toBe('completed');
        M.recordPaid('MAG-PAY-US-S', { email: d.email, ref: String(a.payment_request_id), invoice: a.invoice_id, success: true });
        expect([String(a.payment_request_id), String(a.invoice_id)], 'reference in the URL').toContain(q.payment_request_id);
        await expect(body(page)).toContainText('Thank you for subscribing to Heartfulness Magazine', { timeout: 60000 });
        await expect(body(page)).toContainText('is successful');
    });

    test(T('MAG-PAY-US-F'), async ({ page }) => {
        test.setTimeout(300000);
        await M.openPrint(page);
        await M.fillPrint(page, { country: 'United States', email: M.testEmail('us-f'), billingZip: M.US_DECLINE_ZIP });
        const ans = apiAnswer(page);
        await M.submitBtn(page).click();
        const a = await ans;
        expect(a.message, `gateway answer ${JSON.stringify(a)}`).not.toBe('success');
        const msg = page.getByText(/This Transaction Has Been Declined/i).first();
        await expect(msg).toBeVisible({ timeout: 30000 });
        await page.waitForTimeout(3000);
        await expect(page, 'no confirmation page').toHaveURL(/\/print-subscription$/);
        const shown = (await msg.innerText()).trim();
        if (/^\d+\s/.test(shown)) await M.evidence(page, 'DEF-MAG-US-1', `US card declined (sandbox ZIP 46282): the subscriber sees "${shown}"`, msg);
        H.knownDefect(test, ...C.KD('DEF-MAG-US-1'));
        expect(shown, 'readable message without the gateway code').not.toMatch(/^\d+\s/);
    });

    test(T('MAG-PAY-US-CARD'), async ({ page }) => {
        test.setTimeout(240000);
        await M.openPrint(page);
        await M.fillPrint(page, { country: 'United States', email: M.testEmail('us-card'), card: '4111111111111112' });
        const ans = apiAnswer(page);
        await M.submitBtn(page).click();
        const a = await ans;
        expect(JSON.stringify(a)).toContain('Please enter a valid Card Number');
        await expect(page.getByText('Please enter a valid Card Number').first()).toBeVisible({ timeout: 30000 });
        await page.waitForTimeout(2000);
        await expect(page).toHaveURL(/\/print-subscription$/);
    });
});

// LAST group: with --workers=1 every payment group has run before it (a check inside an earlier group would wait for a
// payment that cannot start until it ends); with several workers it waits for the records (max 10 min, below its timeout).
test.describe('Payment e-mails', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('MAG-PAY-MAIL'), async ({ context }) => {
        test.setTimeout(1500000);
        const problems = [];
        const check = async (id, fn) => {
            const p = await M.readPaid(id, { wait: 600000 }); // with several workers the payment groups may still be running
            if (!p) { problems.push(`${id}: no payment record from this run`); return; }
            await fn(p);
        };
        // the inboxes are independent: check them in parallel (each check opens its own Mailinator tab), open only the mails needed
        let usText = null;
        await Promise.all([
        check('MAG-PAY-IN-S', async (p) => {
            const list = await M.mails(context, p.email, { min: 1, wait: 240000, open: /Print Subscription/ });
            const m = list.find((x) => /Print Subscription/.test(x.row));
            if (!m) problems.push(`India: no "Heartfulness Magazine Print Subscription" e-mail in ${p.email}`);
            else if (!/INR\s*3,?000/.test(m.text) || !/Qa Tester/.test(m.text)) problems.push(`India e-mail without the amount / name: ${m.text.slice(0, 200)}`);
        }),
        check('MAG-PAY-GIFT-S', async (p) => {
            const donor = await M.mails(context, p.email, { min: 1, wait: 240000, open: /Gift Subscription/ });
            const dm = donor.find((x) => /Gift Subscription/.test(x.row));
            if (!dm) problems.push(`Gift: no donor e-mail in ${p.email}`);
            else if (!/Thank you for gifting/.test(dm.text) || !/INR\s*1,?600/.test(dm.text)) problems.push(`Gift donor e-mail text: ${dm.text.slice(0, 200)}`);
            const rec = await M.mails(context, p.gift.email, { min: 1, wait: 300000, open: /Gift Subscription/ });
            const rm = rec.find((x) => /Gift Subscription/.test(x.row));
            if (!rm) problems.push(`Gift: no receiver e-mail in ${p.gift.email}`);
            else if (!rm.text.includes(p.gift.note) || !/has gifted you a subscription/.test(rm.text)) problems.push(`Gift receiver e-mail without the gift note: ${rm.text.slice(0, 200)}`);
        }),
        check('MAG-PAY-IN-F', async (p) => {
            const wait = p.at + 90000 - Date.now();
            if (wait > 0) await new Promise((res) => setTimeout(res, wait));
            const list = await M.mails(context, p.email, { min: 0, wait: 0, attempts: 2, open: /$^/ }); // should stay empty: no long retries
            if (list.length) problems.push(`failed payment ${p.ref} received ${list.length} e-mail(s): ${list.map((x) => x.row).join(' | ')}`);
        }),
        check('MAG-PAY-US-S', async (p) => {
            const list = await M.mails(context, p.email, { min: 1, wait: 240000, open: /Receipt/ });
            const m = list.find((x) => /Print Subscription Receipt/.test(x.row));
            if (!m) problems.push(`US: no "Print Subscription Receipt" e-mail in ${p.email}`);
            else { usText = m.text; if (!/Amount USD 65/.test(m.text) || !m.text.includes(p.ref)) problems.push(`US receipt without USD 65 / transaction ${p.ref}: ${m.text.slice(0, 200)}`); }
        }),
        ]);
        expect(problems, `e-mail problems: ${problems.join(' || ')}`).toEqual([]);
        if (usText) {
            // evidence: scripts/Heartfulness.org/capture_mag_defect_evidence.js renders this e-mail with both phrases highlighted
            H.knownDefect(test, ...C.KD('DEF-MAG-MAIL-1'));
            expect(/enabling auto-renewal/.test(usText) && /Auto renewal Disabled/i.test(usText), 'US receipt (auto-renewal off) says "enabling auto-renewal" AND "Auto renewal Disabled"').toBe(false);
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
