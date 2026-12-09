// HFN Magazine | 01 My Subscription - the NON auto-renewal flow end to end (TEST mode):
// India subscription paid with auto-renewal OFF -> My Subscription link -> Existing Customers login with the e-mail OTP (Mailinator)
// -> subscription details -> auto renewal (available at once) -> Edit Address validation + UPDATE
// -> Create Auto Renewal with the updated address -> mandate payment FAILURE, then SUCCESS -> "Auto Renewal Enabled" -> tabs -> logout -> e-mail.
// One sequential part: every scenario continues on the same page and subscriber.
const { expect } = require('@playwright/test');
const M = require('./mag');
const { H, C, T } = M;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Magazine | 01 My Subscription');
test.use({ actionTimeout: 20000 });

const S = { email: null, ref: null, otpBefore: 0, newAddr: null, apiUrls: [] };
const body = (page) => page.locator('body');
const arBtn = (page) => page.locator('button', { hasText: /^Create Auto Renewal$/i }).filter({ visible: true }).first();
const editBtn = (page) => page.locator('button', { hasText: /^Edit Address$/i }).filter({ visible: true }).first();
const closeBtn = (page) => page.getByRole('button', { name: 'Close', exact: true }).filter({ visible: true }).first();
// the flow runs at most 12 scenarios per part and Playwright restarts the worker after a failure: keep the subscriber on disk
const saveState = () => M.recordPaid('SUB-FLOW', { ...S, apiUrls: [] });
async function loadState() { if (!S.email) { const r = await M.readPaid('SUB-FLOW'); if (r) Object.assign(S, r, { apiUrls: [] }); } }
/** The site keeps the login in localStorage (userData / userRefData): saved after the OTP login ... */
async function saveSession(page) {
    S.session = await page.evaluate(() => ({ userData: localStorage.getItem('userData'), userRefData: localStorage.getItem('userRefData') })).catch(() => null);
    saveState();
}
/** ... and put back ONCE in a new part's fresh page, so it does not need another OTP login (the OTP e-mail can take minutes). */
async function restoreSession(page) {
    if (!S.session || !S.session.userData || page.__restored) return;
    page.__restored = true;
    await page.context().addInitScript((ss) => {
        if (location.hostname.endsWith('heartfulness.org') && !sessionStorage.getItem('__magRestored')) {
            sessionStorage.setItem('__magRestored', '1');
            for (const [k, v] of Object.entries(ss)) if (v) localStorage.setItem(k, v);
        }
    }, S.session);
}

async function onProfile(page) {
    if (!/\/subscribe\/user-profile/.test(page.url())) await M.openProfile(page, S.email);
    await expect(body(page)).toContainText(S.email, { timeout: 60000 });
}
async function openArModal(page) {
    await onProfile(page);
    await arBtn(page).click();
    const m = M.modal(page);
    await expect(m).toBeVisible({ timeout: 20000 });
    await expect(m).toContainText('Create Auto Renewal');
    return m;
}
/** Create Auto Renewal > SUBMIT > Razorpay subscription checkout > mandate outcome; returns { checkout, r, q }. */
async function autoRenewalPayment(page, outcome) {
    test.setTimeout(480000);
    M.trackRazorpayKey(page);
    const m = await openArModal(page);
    await m.getByRole('button', { name: /^SUBMIT$/i }).or(m.locator('input[type=submit]')).first().click();
    await M.waitHost(page, (h) => h !== M.MAG_HOST, 120000);
    const q = Object.fromEntries(new URL(page.url()).searchParams);
    expect(q.auto_renewal, 'auto renewal payment').toBe('1');
    const ad = M.arDetails(q);
    expect(ad.ref || '', 'reference').toMatch(/^HFNMAG\d+/);
    expect(ad.amount, 'yearly amount').toBe(3000);
    expect(ad.email).toBe(S.email);
    const checkout = await M.payMandate(page, outcome);
    expect(checkout, 'refundable ₹5 now').toMatch(/refundable amount of ₹\s?5/);
    expect(checkout, 'yearly amount').toContain('₹3,000');
    const r = await M.magResult(page);
    expect(r.q.renewal).toBe('1');
    return { checkout, r, q };
}

// NO beforeEach: the flow runner keeps a section without one as ONE part, in order (a beforeEach would split it into
// parallel chunks - a second chunk would then log in with the same e-mail at the same time and invalidate the OTP).
const sub = (id, fn) => test(T(id), async (fx, ...rest) => {
    await loadState();
    if (fx.page) {
        await restoreSession(fx.page);
        if (!fx.page.__apiTrack) { fx.page.__apiTrack = true; fx.page.on('request', (r) => { if (/api_key=|[?&]otp=/.test(r.url())) S.apiUrls.push(r.url()); }); }
    }
    return fn(fx, ...rest);
});

test.describe('My Subscription flow', () => {
    sub('MAG-SUB-001', async ({ page }) => {
        test.setTimeout(420000);
        S.email = M.testEmail('sub', { login: true }); // logs in with the OTP: Mailinator (a "+" Gmail address cannot log in, DEF-MAG-PLUS-1)
        await M.openPrint(page);
        const d = await M.fillPrint(page, { country: 'India', lang: 'Tamil', copies: 2, autoRenew: false, email: S.email });
        S.data = d;
        const q = await M.submitPrintToPayment(page);
        expect(q.auto_renewal).toBe('0');
        expect(Number(q.amount)).toBe(3000);
        S.ref = q.client_reference_id;
        saveState();
        await M.payOnce(page, 'Success');
        const r = await M.magResult(page);
        expect(r.q.status).toBe('successful');
        expect(r.text).toContain(`Payment for reference ID ${S.ref} is successful.`);
        const btn = page.getByText(/^Create Subscription$|^My Subscriptions?$/).first();
        await expect(btn, 'My Subscription button').toBeVisible();
        await btn.click();
        await page.waitForURL((u) => !/print-subscription-confirmation/.test(u.pathname), { timeout: 45000 });
        await page.waitForTimeout(4000);
        expect(page.url(), 'a subscription page').toMatch(/\/subscribe\/(existing-customers|print-subscription|user-profile)/);
        H.knownDefect(test, ...C.KD('DEF-MAG-AUTH-2'));
        expect(page.url(), 'the login page').toMatch(/\/subscribe\/existing-customers/);
    });

    sub('MAG-SUB-002', async ({ page }) => {
        test.setTimeout(240000);
        expect(S.email, 'MAG-SUB-001 paid').toBeTruthy();
        S.otpBefore = await M.requestOtp(page, S.email); // asserts "One Time Passcode has been sent to your email(<e-mail>)"
        await M.enterOtp(page, '000000');
        await expect(page.getByText('Given OTP is not matching with email or mobile number').first()).toBeVisible({ timeout: 30000 });
        await expect(page).toHaveURL(/\/subscribe\/existing-customers/);
    });

    sub('MAG-SUB-003', async ({ page }) => {
        test.setTimeout(2400000); // includes waiting up to 30 min for staging to list the new subscription
        // a re-run of this scenario finds the OTP of attempt 1 already used: ask a new one when the OTP box is gone
        if (!(await page.locator('input[name=otp]').isVisible().catch(() => false)) || page.__otpUsed) S.otpBefore = await M.requestOtp(page, S.email);
        const otp = await M.readOtp(page, S.email, S.otpBefore);
        expect(otp).toMatch(/^\d{4,8}$/);
        page.__otpUsed = true;
        await M.enterOtp(page, otp);
        await page.waitForURL(/\/subscribe\/user-profile/, { timeout: 60000 });
        await expect(body(page)).toContainText(/Your active subscriptions/i, { timeout: 60000 });
        // Staging lists the new subscription anywhere from seconds to ~20 min after the payment (OBS-MAG-12); until then the page
        // shows "No active Subscriptions for your account". The card renders a moment AFTER the "Your active subscriptions" heading,
        // so never judge the page right after a load: WATCH it for up to 20 s (moves on the instant the card appears), and only
        // when it is still empty reload to ask the server again. Gives up after 30 minutes.
        const t0 = Date.now();
        const card = () => expect(body(page)).toContainText(/Deliver(y)? At/i, { timeout: 20000 }).then(() => true, () => false);
        while (!(await card()) && Date.now() - t0 < 1800000) {
            await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
            await expect(body(page)).toContainText(/Your active subscriptions/i, { timeout: 60000 }).catch(() => {});
        }
        console.log(`   i MAG-SUB-003: subscription listed ${Math.round((Date.now() - t0) / 1000)} s after the login`);
        await expect(body(page), 'subscriber name').toContainText('Qa Tester', { timeout: 30000 });
        await expect(body(page), 'subscription loaded').toContainText('Delivery At', { timeout: 30000 });
        await saveSession(page);
        const t = await M.profileText(page);
        for (const v of ['Qa Tester', S.email, 'ACTIVE SUBSCRIPTION', 'EXPIRED SUBSCRIPTION', 'CREATE SUBSCRIPTION', 'Subscription Type', 'No.of Copies', 'Subscription Start Date', 'Next Renewal Date', 'Amount', 'Address', 'Delivery At', S.data.addr1, 'Chennai'])
            expect(t, v).toContain(v);
        expect(t, 'Tamil subscription').toMatch(/Tamil/i);
        expect(t, '2 copies').toMatch(/No\.of Copies\s*:?\s*2/);
        expect(t, 'amount').toMatch(/3,?000/);
        await expect(page.locator('input[value=logout]'), 'LOGOUT').toBeVisible();
        await expect(editBtn(page)).toBeVisible();
        if (S.apiUrls.length) await M.evidence(page, 'DEF-MAG-SEC-2', `Browser requests with the API key / OTP in the URL, e.g. ${S.apiUrls[0].replace(/(api_key|otp)=[^&]+/g, '$1=***').replace(/^https:\/\//, '').slice(0, 150)}`);
        H.knownDefect(test, ...C.KD('DEF-MAG-SEC-2'));
        expect(S.apiUrls.map((u) => u.replace(/(api_key|otp)=[^&]+/g, '$1=***').slice(0, 120)), 'API key / OTP in browser request URLs').toEqual([]);
    });

    sub('MAG-SUB-004', async ({ page }) => {
        await onProfile(page);
        await expect(body(page)).toContainText('Delivery At', { timeout: 30000 });
        await page.waitForTimeout(5000); // judge the settled page, not a loading state
        await expect(arBtn(page), 'Create Auto Renewal shown').toBeVisible();
        expect(await M.profileText(page)).not.toContain('Auto Renewal Enabled');
        await expect(arBtn(page), 'Create Auto Renewal enabled (no address edit needed - confirmed rule)').toBeEnabled();
    });

    sub('MAG-SUB-005', async ({ page }) => {
        const m = await openArModal(page);
        const f = await M.modalFields(page);
        for (const n of ['country', 'first_name', 'last_name', 'email', 'street_address_1', 'postal_code', 'city', 'state']) {
            expect(f[n], `${n} in the pop-up`).toBeTruthy();
            expect(f[n].disabled, `${n} read-only`).toBe(true);
        }
        expect(f.first_name.value).toBe('Qa');
        expect(f.last_name.value).toBe('Tester');
        expect(f.email.value).toBe(S.email);
        expect(f.street_address_1.value).toBe(S.data.addr1);
        expect(f.postal_code.value).toBe(S.data.zip);
        await expect(m.getByRole('button', { name: /^SUBMIT$/i }).or(m.locator('input[type=submit]')).first()).toBeVisible();
        await M.closeModal(page);
    });

    sub('MAG-SUB-006', async ({ page }) => {
        await onProfile(page);
        await editBtn(page).click();
        const m = M.modal(page);
        await expect(m).toContainText('Update Contact details', { timeout: 20000 });
        const f = await M.modalFields(page);
        for (const n of ['country', 'language', 'first_name', 'last_name', 'email', 'mobile', 'street_address_1', 'supplemental_address_1', 'postal_code', 'city', 'state']) {
            expect(f[n], `${n} in the pop-up`).toBeTruthy();
            expect(f[n].disabled, `${n} editable`).toBe(false);
        }
        expect(f.no_of_copies && f.no_of_copies.disabled, 'copies read-only').toBe(true);
        expect(f.street_address_1.value).toBe(S.data.addr1);
        await m.locator('[name=street_address_1]').fill('');
        await m.getByRole('button', { name: /^UPDATE$/i }).or(m.locator('input[value="UPDATE" i]')).first().click();
        await expect(m.getByText('Address Line1 is required').first()).toBeVisible({ timeout: 15000 });
        await expect(page.getByText('Contact details have been updated successfully')).toHaveCount(0);
    });

    sub('MAG-SUB-007', async ({ page }) => {
        const m = M.modal(page);
        if (!(await m.isVisible().catch(() => false))) { await onProfile(page); await editBtn(page).click(); await expect(m).toContainText('Update Contact details', { timeout: 20000 }); }
        S.newAddr = `45 Updated Street ${Date.now().toString().slice(-4)}`;
        await m.locator('[name=street_address_1]').fill(S.newAddr);
        await m.getByRole('button', { name: /^UPDATE$/i }).or(m.locator('input[value="UPDATE" i]')).first().click();
        const ok = page.getByText('Contact details have been updated successfully').first();
        await expect(ok).toBeVisible({ timeout: 30000 });
        await closeBtn(page).click();
        await expect(ok).toBeHidden({ timeout: 15000 });
        await expect(body(page), 'new address on the subscription').toContainText(S.newAddr, { timeout: 30000 });
        saveState();
    });

    sub('MAG-SUB-008', async ({ page }) => {
        expect(S.newAddr, 'address updated in MAG-SUB-007').toBeTruthy();
        await onProfile(page);
        await expect(arBtn(page)).toBeEnabled();
        await openArModal(page);
        const f = await M.modalFields(page);
        expect(f.street_address_1.value, 'updated address in the auto renewal pop-up').toBe(S.newAddr);
        await M.closeModal(page);
    });

    sub('MAG-SUB-009', async ({ page }) => {
        const { r } = await autoRenewalPayment(page, 'Failure');
        expect(r.q.subscription_status).toBe('FAILED');
        expect(r.text).toContain('Payment Failed');
        expect(r.text).not.toMatch(/is successful/);
        await M.openProfile(page, S.email);
        expect(await M.profileText(page), 'auto renewal still off').not.toContain('Auto Renewal Enabled');
        await expect(arBtn(page), 'Create Auto Renewal still offered').toBeVisible();
        H.knownDefect(test, ...C.KD('DEF-MAG-TXT-1'));
        expect(r.text).toContain('could not be processed');
    });

    sub('MAG-SUB-010', async ({ page }) => {
        const { r } = await autoRenewalPayment(page, 'Success');
        expect(r.q.subscription_status).toBe('INITIATED');
        expect(r.text).toMatch(new RegExp(`Payment for reference ID ${S.ref}(-\\d+)? is successful`));
        expect(r.text).toContain('auto-renewal enabled');
        await expect(page.getByText(/^My Subscriptions?$/).first(), 'My Subscriptions button').toBeVisible();
    });

    sub('MAG-SUB-014', async ({ context }) => {
        test.setTimeout(600000);
        // the public inbox keeps only the newest few mails (OTP mails push older ones out) - the subscription e-mail itself is checked in MAG-PAY-MAIL
        const list = await M.mails(context, S.email, { min: 1, wait: 300000, open: /Auto-renewal Subscription Notification/i });
        const ar = list.find((x) => /Auto-renewal Subscription Notification/i.test(x.row));
        expect(ar, `auto-renewal e-mail (${list.map((x) => x.row).join(' | ')})`).toBeTruthy();
        expect(ar.text).toContain('Dear Qa Tester');
        expect(ar.text).toMatch(/auto-renewal every 1 year\(s\) has been subscribed successfully/);
        expect(ar.text).toMatch(/Subscription Id # sub_\w+/);
    });
    sub('MAG-SUB-011', async ({ page }) => {
        test.setTimeout(360000);
        await M.openProfile(page, S.email);
        await expect(body(page)).toContainText('Auto Renewal Enabled', { timeout: 30000 });
        await expect(page.getByText(/^Create Auto Renewal$/i).filter({ visible: true }), 'no Create Auto Renewal any more').toHaveCount(0);
        await expect(page.getByText(/^Auto Renewal$/).filter({ visible: true }).first(), '"Auto Renewal" control').toBeVisible();
        await expect(body(page)).toContainText(S.newAddr);
    });

    sub('MAG-SUB-012', async ({ page }) => {
        await onProfile(page);
        await page.getByText(/^EXPIRED SUBSCRIPTION$/i).first().click();
        await page.waitForTimeout(2500);
        const t = await M.profileText(page);
        expect(t, 'expired list or empty message').toMatch(/expired/i);
        expect(t, 'the active subscription is not listed as expired').not.toContain('Auto Renewal Enabled');
        await page.getByText(/^CREATE SUBSCRIPTION$/i).first().click();
        await expect(page).toHaveURL(/\/subscribe\/print-subscription/, { timeout: 45000 });
        await expect(page.locator('form select[name=country]')).toBeVisible({ timeout: 45000 });
    });

    sub('MAG-SUB-013', async ({ page }) => {
        test.setTimeout(720000); // a new part logs in again (OTP e-mail via Mailinator can take minutes)
        await M.openProfile(page, S.email);
        await page.locator('input[value=logout]').filter({ visible: true }).first().click();
        await page.waitForURL((u) => !/user-profile/.test(u.pathname), { timeout: 30000 }).catch(() => {}); // logout goes to the print form
        await expect(page.locator('input[value=logout]').filter({ visible: true }), 'logged out').toHaveCount(0, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(3000);
        await H.gotoWithRetry(page, C.PROFILE, 90000);
        await page.waitForTimeout(6000);
        expect(await M.profileText(page), 'subscriber data after logout').not.toContain(S.email);
        H.knownDefect(test, ...C.KD('DEF-MAG-AUTH-1'));
        expect(page.url(), 'login page').toMatch(/\/subscribe\/existing-customers/);
    });

});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
