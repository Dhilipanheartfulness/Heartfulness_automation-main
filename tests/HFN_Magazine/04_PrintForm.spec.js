// HFN Magazine | 04 Print subscription form (awsstaging.heartfulness.org/magazine/subscribe/print-subscription): India / United States
// fields, prices, copies, "Give as a gift" toggle, same-as-donor / same-as-billing, every field validation, Terms, auto-renewal dialog,
// the request sent, the Existing Customers login form. The subscription request is INTERCEPTED in every scenario - nothing is created.
const { expect } = require('@playwright/test');
const M = require('./mag');
const { H, C, T } = M;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Magazine | 04 Print form');
test.use({ actionTimeout: 20000 });

const REQUIRED_MSGS = ['Language is required', 'Number of copies is required', 'First name is required', 'Last name is required', 'E-mail is required',
    'Phone number is required', 'Shipping Address Line 1 is required', 'Shipping Address Line 2 is required', 'Pincode is required', 'City is required',
    'State is required', 'Accept Terms & Conditions is required'];
const plans = (page) => M.pf(page).locator('input[name=subscriptions]').evaluateAll((rs) => rs.map((r) => (r.closest('label, div')?.parentElement?.innerText || '').replace(/\s+/g, ' ').trim()));
const states = (page, name = 'state') => M.fld(page, name).locator('option').allInnerTexts();
const code = (page, name = 'mobile') => M.fld(page, name).locator('xpath=..').innerText().then((t) => t.replace(/\s+/g, ' '));
const vis = (page, name) => M.fld(page, name).isVisible().catch(() => false);

/** Fill validly, change one field, SUBMIT: returns the visible errors; the request must not be sent. */
async function invalid(page, sent, field, value) {
    await M.openPrint(page);
    await M.fillPrint(page, { country: 'India' });
    sent.length = 0;
    if (field === 'mobile') await M.phone(M.fld(page, 'mobile'), value);
    else await M.fld(page, field).fill(value);
    await M.submitBtn(page).click();
    await page.waitForTimeout(2000);
    return { errors: await M.errors(page), sent: sent.length, dialog: await M.confirmDialog(page).count() };
}

test.describe('Print form - fields', () => {
    let sent;
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); sent = await M.blockSubscription(page); });

    test(T('MAG-PRT-001'), async ({ page }) => {
        const res = await M.openPrint(page);
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness Magazine Print Subscription/);
        for (const name of ['Existing Customers', 'Print Subscription', 'Digital Subscription']) await expect(page.getByRole('link', { name, exact: true }).filter({ visible: true }).first(), name).toBeVisible();
        await expect(M.fld(page, 'gift'), 'gift toggle off').not.toBeChecked();
        expect((await M.fld(page, 'country').locator('option').allInnerTexts()).map((t) => t.trim())).toEqual(expect.arrayContaining(['India', 'United States']));
        for (const n of ['language', 'no_of_copies', 'first_name', 'last_name', 'email', 'mobile', 'street_address_1', 'supplemental_address_1', 'postal_code', 'city', 'state', 'agree']) await expect(M.fld(page, n), n).toBeAttached();
        await expect(M.submitBtn(page)).toBeVisible();
    });

    test(T('MAG-PRT-002'), async ({ page }) => {
        await M.openPrint(page);
        await M.submitBtn(page).click();
        await page.waitForTimeout(1500);
        const e = await M.errors(page);
        expect(REQUIRED_MSGS.filter((t) => !e.includes(t)), `missing messages (shown: ${e.join(' | ')})`).toEqual([]);
        expect(sent, 'nothing sent').toEqual([]);
        await expect(page).toHaveURL(/\/print-subscription/);
    });

    test(T('MAG-PRT-003'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'India');
        expect((await M.fld(page, 'language').locator('option').allInnerTexts()).map((t) => t.trim()).filter((t) => !/Select/.test(t))).toEqual(C.PRICE.India.langs);
        expect(await code(page), 'country code').toContain('+91');
        expect(await states(page)).toEqual(expect.arrayContaining(['Tamil Nadu', 'Karnataka', 'West Bengal']));
        const pl = await plans(page);
        expect(pl[0]).toContain('Price - 1500.00'); expect(pl[0]).toContain('Total Payable INR 1500.00');
        expect(pl[1]).toContain('Price - 2900.00'); expect(pl[1]).toContain('Total Payable INR 2900.00');
        await expect(M.pf(page)).toContainText('Pickup at your nearest Heartspot Meditation Center');
        await expect(M.fld(page, 'is_auto_renewal'), 'auto-renewal ticked by default').toBeChecked();
        expect(await vis(page, 'credit_card_number'), 'no card fields for India').toBe(false);
    });

    test(T('MAG-PRT-004'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'United States');
        expect((await M.fld(page, 'language').locator('option').allInnerTexts()).map((t) => t.trim()).filter((t) => !/Select/.test(t))).toEqual(['English']);
        expect(await code(page), 'country code').toContain('+1');
        expect(await states(page)).toEqual(expect.arrayContaining(['California', 'New York', 'Texas']));
        expect(await states(page)).not.toContain('Tamil Nadu');
        for (const n of ['credit_card_number', 'cvv2', 'credit_card_exp_month', 'credit_card_exp_year', 'sameBillingaddress', 'billing_first_name', 'billing_last_name', 'billing_street_address', 'billing_city', 'billing_state', 'billing_postal_code', 'coupon_code']) await expect(M.fld(page, n), n).toBeVisible();
        await expect(M.pf(page).getByText(/^APPLY$/i).first()).toBeVisible();
        const pl = await plans(page);
        expect(pl[0]).toContain('Total Payable USD 65.00');
        expect(pl[1]).toContain('Total Payable USD 120.00');
        await expect(M.pf(page).getByText('Pickup at your nearest Heartspot').filter({ visible: true }), 'no pickup option').toHaveCount(0);
        await expect(M.pf(page).locator('input[name=deliver_at]').filter({ visible: true }), 'only "Deliver to address given"').toHaveCount(1);
    });

    test(T('MAG-PRT-005'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'India');
        await M.fld(page, 'no_of_copies').fill('2');
        await expect.poll(() => plans(page)).toEqual([expect.stringContaining('No of Copies - 2 Total Payable INR 3000.00'), expect.stringContaining('No of Copies - 2 Total Payable INR 5800.00')]);
        await M.country(page, 'United States');
        await M.fld(page, 'no_of_copies').fill('3');
        await expect.poll(() => plans(page)).toEqual([expect.stringContaining('No of Copies - 3 Total Payable USD 195.00'), expect.stringContaining('No of Copies - 3 Total Payable USD 360.00')]);
    });

    test(T('MAG-PRT-006'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'India');
        await M.setGift(page, true);
        const txt = await M.formText(page);
        for (const t of ['Donor Address line 1', 'Donor Address line 2', 'Gift Note', 'Same as Donor Address']) expect(txt, t).toContain(t);
        for (const n of ['giftNote', 'receiver_country', 'receiver_first_name', 'receiver_last_name', 'receiver_email', 'receiver_phone', 'receiver_street_address_1', 'receiver_supplemental_address_1', 'receiver_postal_code', 'receiver_city', 'receiver_state']) await expect(M.fld(page, n), n).toBeVisible();
        const pl = await plans(page);
        expect(pl.length, 'only the 1-year gift plan').toBe(1);
        expect(pl[0]).toContain('Total Payable INR 800.00');
        expect(await vis(page, 'is_auto_renewal'), 'no auto-renewal for a gift').toBe(false);
        await M.setGift(page, false);
        await expect(M.fld(page, 'receiver_first_name')).toBeHidden();
        expect(await M.formText(page)).toContain('Shipping Address line 1');
        expect((await plans(page)).length, 'both plans back').toBe(2);
        await expect(M.fld(page, 'is_auto_renewal')).toBeVisible();
    });

    test(T('MAG-PRT-007'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'United States');
        await M.setGift(page, true);
        for (const n of ['giftNote', 'receiver_first_name', 'receiver_phone', 'receiver_state', 'credit_card_number', 'cvv2', 'billing_first_name']) await expect(M.fld(page, n), n).toBeVisible();
        expect(await code(page, 'receiver_phone'), 'receiver country code').toContain('+1');
        expect(await states(page, 'receiver_state')).toEqual(expect.arrayContaining(['California', 'New York']));
        expect(await vis(page, 'is_auto_renewal'), 'no auto-renewal for a gift').toBe(false);
        expect((await plans(page)).join(' ')).toContain('USD 65.00');
    });

    test(T('MAG-PRT-008'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'India');
        await M.setGift(page, true);
        const v = { first_name: 'Qa', last_name: 'Tester', street_address_1: '12 Test Street', supplemental_address_1: 'Test Nagar', postal_code: '600001', city: 'Chennai' };
        for (const [k, x] of Object.entries(v)) await M.fld(page, k).fill(x);
        await M.fld(page, 'state').selectOption({ label: 'Tamil Nadu' });
        await M.fld(page, 'sameReceiveraddress').check();
        for (const [k, x] of Object.entries(v)) await expect(M.fld(page, 'receiver_' + k), 'receiver_' + k).toHaveValue(x);
        expect(await M.fld(page, 'receiver_state').inputValue()).toBe(await M.fld(page, 'state').inputValue());
        expect(await M.fld(page, 'receiver_country').inputValue()).toBe(await M.fld(page, 'country').inputValue());
    });

    test(T('MAG-PRT-009'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'United States');
        const v = { first_name: 'Qa', last_name: 'Tester', street_address_1: '100 Test Ave', postal_code: '10001', city: 'New York' };
        for (const [k, x] of Object.entries(v)) await M.fld(page, k).fill(x);
        await M.fld(page, 'state').selectOption({ label: 'New York' });
        await expect(M.fld(page, 'billing_first_name')).toHaveValue('');
        await M.fld(page, 'sameBillingaddress').check();
        const map = { billing_first_name: 'Qa', billing_last_name: 'Tester', billing_street_address: '100 Test Ave', billing_city: 'New York', billing_postal_code: '10001' };
        for (const [k, x] of Object.entries(map)) await expect(M.fld(page, k), k).toHaveValue(x);
        expect(await M.fld(page, 'billing_state').inputValue(), 'billing state').toBe(await M.fld(page, 'state').inputValue());
    });

    test(T('MAG-PRT-016'), async ({ page }) => {
        await M.openPrint(page);
        await M.country(page, 'India');
        await M.fld(page, 'state').selectOption({ label: 'Tamil Nadu' });
        await M.country(page, 'United States');
        await expect.poll(() => states(page), { message: 'US states', timeout: 20000 }).toContain('California');
        expect(await states(page)).not.toContain('Tamil Nadu');
        expect(await M.fld(page, 'state').inputValue(), 'state emptied').not.toBe('1223'); // 1223 = Tamil Nadu
        expect((await plans(page)).join(' ')).toContain('USD 65.00');
        await M.country(page, 'India');
        await expect.poll(() => states(page), { message: 'Indian states', timeout: 20000 }).toContain('Tamil Nadu');
        expect((await plans(page)).join(' ')).toContain('INR 1500.00');
    });
});

test.describe('Print form - validation and sending', () => {
    let sent;
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); sent = await M.blockSubscription(page); });

    test(T('MAG-PRT-010'), async ({ page }) => {
        test.setTimeout(300000);
        const cases = [['email', 'abc@', 'Field should contain a valid e-mail'], ['mobile', '12345', 'Phone number is not valid'],
            ['postal_code', '12', 'Pincode is not valid'], ['postal_code', 'abcdef', 'Pincode is not valid'],
            ['no_of_copies', '0', /Number of copies should not be zero/], ['no_of_copies', 'abc', /Number of copies/]];
        const wrong = [];
        for (const [f, v, msg] of cases) {
            const r = await invalid(page, sent, f, v);
            const ok = r.errors.some((t) => (msg instanceof RegExp ? msg.test(t) : t === msg));
            if (!ok || r.sent || r.dialog) wrong.push(`${f}=${v}: ${JSON.stringify(r)}`);
        }
        expect(wrong, 'invalid values accepted / without their message').toEqual([]);
    });

    test(T('MAG-PRT-011'), async ({ page }) => {
        test.setTimeout(240000);
        const cases = [['first_name', '12345', 'Invalid first name.'], ['city', '@@@', 'Invalid City.'], ['street_address_1', '@@@', 'Invalid Shipping address line 1.']];
        const wrong = [];
        for (const [f, v, msg] of cases) {
            const r = await invalid(page, sent, f, v);
            if (!r.errors.includes(msg) || r.sent || r.dialog) wrong.push(`${f}=${v}: ${JSON.stringify(r)}`);
        }
        expect(wrong, 'invalid values accepted / without their message').toEqual([]);
    });

    test(T('MAG-PRT-012'), async ({ page }) => {
        await M.openPrint(page);
        await M.fillPrint(page, { country: 'India' });
        await M.fld(page, 'agree').uncheck();
        await expect(M.fld(page, 'receive_updates'), 'updates optional (unticked)').not.toBeChecked();
        await expect(M.fld(page, 'receive_promotional'), 'promotional optional (unticked)').not.toBeChecked();
        await M.submitBtn(page).click();
        await page.waitForTimeout(1500);
        const e = (await M.errors(page)).filter((t) => /required|valid|Invalid/.test(t)); // the Terms label also turns red (span.error)
        expect(e, `errors (${e.join(' | ')})`).toEqual(['Accept Terms & Conditions is required']);
        expect(sent).toEqual([]);
    });

    test(T('MAG-PRT-013'), async ({ page }) => {
        await M.openPrint(page);
        await M.fillPrint(page, { country: 'India', autoRenew: true });
        await M.submitBtn(page).click();
        const dlg = M.confirmDialog(page);
        await expect(dlg).toBeVisible({ timeout: 20000 });
        await expect(dlg).toContainText('You have enabled the auto renewal, your subscription will be renewed automatically using your saved payment method until you cancel it.');
        await expect(dlg.getByRole('button', { name: /^NO, THANKS$/i })).toBeVisible();
        await expect(dlg.getByRole('button', { name: /^CONFIRM$/i })).toBeVisible();
        await dlg.getByRole('button', { name: /^NO, THANKS$/i }).click();
        await expect(dlg).toBeHidden();
        await page.waitForTimeout(1500);
        await expect(page).toHaveURL(/\/print-subscription/);
        await expect(M.fld(page, 'first_name')).toHaveValue('Qa');
        expect(sent, 'nothing sent after NO, THANKS').toEqual([]);
    });

    test(T('MAG-PRT-014'), async ({ page }) => {
        await M.openPrint(page);
        const d = await M.fillPrint(page, { country: 'India', lang: 'Tamil', copies: 2 });
        await M.submitBtn(page).click();
        await expect.poll(() => sent.length, { message: 'subscription request', timeout: 20000 }).toBeGreaterThan(0);
        expect(await M.errors(page)).toEqual([]);
        const all = JSON.stringify(M.sentData(sent[0]));
        for (const v of [d.email, d.first, d.last, d.addr1, d.city, d.zip, '1101']) expect(all, `request contains ${v}`).toContain(v);
        expect(all).toMatch(/"no_of_copies":"?2"?/);
    });

    test(T('MAG-PRT-015'), async ({ page }) => {
        await M.openPrint(page);
        await M.fillPrint(page, { country: 'United States' });
        await M.submitBtn(page).click();
        await expect.poll(() => sent.length, { message: 'subscription request', timeout: 20000 }).toBeGreaterThan(0);
        const r = sent[0];
        expect(r.url.startsWith('https://'), 'HTTPS').toBe(true);
        expect(r.url + r.body, 'the card reaches the gateway request').toContain(M.US_CARD);
        H.knownDefect(test, ...C.KD('DEF-MAG-SEC-1'));
        const leaks = [[M.US_CARD, 'card number'], ['"cvv2":"123"', 'CVV'], ['api_key=', 'API key']].filter(([s]) => decodeURIComponent(r.url).includes(s)).map(([, n]) => n);
        expect(leaks, 'secrets in the request URL').toEqual([]);
    });

    test(T('MAG-PRT-017'), async ({ page }) => {
        const otp = [];
        page.on('request', (r) => { if (/generate\/otp/.test(r.url())) otp.push(r.url()); });
        await M.openLogin(page);
        await expect(page.getByText('Please enter your email address or mobile number').first()).toBeVisible();
        expect(await page.locator('input[type=radio]').evaluateAll((rs) => rs.map((r) => r.value + ':' + r.checked))).toEqual(['email:true', 'mobile:false']);
        const btn = page.getByRole('button', { name: /GET OTP/i });
        await btn.click();
        await page.waitForTimeout(1500);
        await expect(page.getByText('Please enter email', { exact: true }).first(), 'empty e-mail').toBeVisible();
        await page.locator('input[name=email]').fill('abc@');
        await btn.click();
        await page.waitForTimeout(1500);
        await expect(page.getByText('Field should contain a valid e-mail').first(), 'invalid e-mail').toBeVisible();
        await expect(page.locator('input[name=otp]'), 'no OTP box').toHaveCount(0);
        expect(otp, 'no OTP requested').toEqual([]);
    });

    test(T('MAG-PRT-018'), async ({ page }) => {
        await M.openLogin(page);
        const ans = page.waitForResponse(/generate\/otp/, { timeout: 30000 }).then((r) => r.text());
        await page.locator('input[name=email]').fill('mag-plus+qa@mailinator.com');
        await page.getByRole('button', { name: /GET OTP/i }).click();
        const a = await ans; // the OTP request is made (the client-side check accepts "+")
        await page.waitForTimeout(2000);
        expect(await M.errors(page).catch(() => [])).not.toContain('Field should contain a valid e-mail');
        const shown = /Invalid HMAC token/.test(a) || await page.getByText('Invalid HMAC token').isVisible().catch(() => false);
        if (shown) await M.evidence(page, 'DEF-MAG-PLUS-1', 'Existing Customers, e-mail mag-plus+qa@mailinator.com, GET OTP -> "Invalid HMAC token" (the "+" is sent unencoded)', page.getByText('Invalid HMAC token').first());
        H.knownDefect(test, ...C.KD('DEF-MAG-PLUS-1'));
        expect(shown, `GET OTP with a "+" e-mail answered: ${a.slice(0, 120)}`).toBe(false);
        await expect(page.getByText(/One Time Passcode has been sent/).first()).toBeVisible();
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
