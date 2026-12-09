// HFN Magazine | 03 Sahaj Marg Quarterly Magazine subscription (qtlymag-awsstaging): form validation, prices, ONE payment
// success and ONE failure in Razorpay TEST mode, the confirmation e-mail. Validation scenarios never pay.
const { expect } = require('@playwright/test');
const M = require('./mag');
const { H, C, T } = M;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Magazine | 03 Sahaj Marg Quarterly');
test.use({ actionTimeout: 20000 });

const REQUIRED = ['first_name', 'last_name', 'phone-Primary-2', 'street_address-1', 'supplemental_address_1-1', 'city-1', 'state_province-1', 'postal_code-1', 'email-Primary'];

test.describe('Sahaj Marg form', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('MAG-SMQ-001'), async ({ page }) => {
        const res = await M.openSmq(page);
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle(/Sahaj Marg Quarterly Magazine Subscription/);
        await expect(page.locator('a[href="mailto:quarterly.magazine@hfnlife.com"]').first()).toBeVisible();
        for (const t of ['Please Note:', 'Subscriber Details', 'Deliver At', 'Abhyasi Id', 'Subscription Options (1 Year Subscription)']) await expect(page.getByText(t, { exact: false }).first(), t).toBeVisible();
        for (const id of [...REQUIRED.filter((x) => x !== 'state_province-1'), 'custom_2']) await expect(page.locator('#' + id), id).toBeVisible();
        for (const p of C.SMQ_PRICES) await expect(page.locator(`label[for="${p.id}"]`), p.lang).toContainText(`${p.lang} (₨ ${p.mail})`);
        expect(await M.smqTotal(page)).toBe('INR 0.00');
        expect(await H.loadLazyContent(page).then(() => page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc))), 'broken images').toEqual([]);
    });

    test(T('MAG-SMQ-002'), async ({ page }) => {
        await M.openSmq(page);
        await expect(M.smqSubmit(page), 'no SUBMIT while nothing is chosen').toBeHidden();
        await M.smqQty(page, 'price_11', 1);
        await expect(M.smqSubmit(page)).toBeVisible();
        expect(await M.smqTotal(page)).toBe('INR 400.00');
    });

    test(T('MAG-SMQ-003'), async ({ page }) => {
        await M.openSmq(page);
        await M.smqQty(page, 'price_11', 1);
        await M.smqSubmit(page).click();
        await page.waitForTimeout(2000);
        const e = await M.smqErrors(page);
        const missing = REQUIRED.filter((id) => !/This field is required/.test(e[id] || ''));
        expect(missing, `fields without "This field is required." (${JSON.stringify(e)})`).toEqual([]);
        await expect(page).toHaveURL(/\/subscribe\/?$/);
    });

    test(T('MAG-SMQ-004'), async ({ page }) => {
        await M.openSmq(page);
        await M.fillSmq(page);
        const wrong = [];
        for (const v of ['12ab', '123']) {
            await page.fill('#phone-Primary-2', v);
            await M.smqSubmit(page).click();
            await page.waitForTimeout(2000);
            const e = await M.smqErrors(page);
            if (!Object.values(e).some((t) => /valid phone number/i.test(t))) wrong.push(`${v}: ${JSON.stringify(e)}`);
            await expect(page, `${v}: stays on the form`).toHaveURL(/\/subscribe\/?$/);
        }
        expect(wrong, 'mobile numbers accepted').toEqual([]);
    });

    test(T('MAG-SMQ-005'), async ({ page }) => {
        // each value on a fresh form: a server error page would hide the next value
        const res = {};
        for (const v of ['abc', 'abc@mail', 'abc@', '@mail.com']) {
            await M.openSmq(page);
            await M.fillSmq(page);
            await page.fill('#email-Primary', v);
            await M.smqSubmit(page).click();
            await page.waitForLoadState('load').catch(() => {});
            await page.waitForTimeout(2500);
            const body = await page.locator('body').innerText();
            if (/ValueError|Stack trace|\.php/i.test(body)) res[v] = 'SERVER ERROR';
            else if (Object.values(await M.smqErrors(page)).some((t) => /valid email/i.test(t))) res[v] = 'rejected';
            else res[v] = `accepted (${page.url().slice(0, 80)})`;
        }
        const notRejected = (list) => list.filter((v) => res[v] !== 'rejected').map((v) => `${v}: ${res[v]}`);
        expect(notRejected(['abc', 'abc@mail']), 'invalid e-mails without "Please enter a valid Email"').toEqual([]);
        H.knownDefect(test, ...C.KD('DEF-MAG-SMQ-1'));
        expect(notRejected(['abc@', '@mail.com']), 'e-mails with an empty domain / name').toEqual([]);
    });

    test(T('MAG-SMQ-006'), async ({ page }) => {
        await M.openSmq(page);
        await page.check('#CIVICRM_QFID_Pickup_at_nearest_center_custom_36');
        const pick = (await page.locator('#priceset').innerText()).replace(/\s+/g, ' ');
        for (const p of C.SMQ_PRICES) expect(pick, `pickup price ${p.lang}`).toContain(`${p.lang} (₨ ${p.pickup})`);
        await page.check('#CIVICRM_QFID_Mail_directly_to_address_given_custom_36');
        const mail = (await page.locator('#priceset').innerText()).replace(/\s+/g, ' ');
        for (const p of C.SMQ_PRICES) expect(mail, `mail price ${p.lang}`).toContain(`${p.lang} (₨ ${p.mail})`);
    });

    test(T('MAG-SMQ-007'), async ({ page }) => {
        await M.openSmq(page);
        await M.smqQty(page, 'price_11', 2);
        await M.smqQty(page, 'price_12', 1);
        expect(await M.smqTotal(page)).toBe('INR 1,150.00');
    });

    test(T('MAG-SMQ-008'), async ({ page }) => {
        await M.openSmq(page);
        await M.smqQty(page, 'price_12', 'x');
        expect(await M.smqTotal(page), 'letters not counted').toBe('INR 0.00');
        await M.smqQty(page, 'price_12', '-1');
        H.knownDefect(test, ...C.KD('DEF-MAG-SMQ-2'));
        expect(await M.smqTotal(page), 'never a negative amount').not.toMatch(/-/);
    });

    test(T('MAG-SMQ-009'), async ({ page }) => {
        await M.openSmq(page);
        const states = () => page.locator('select[name^="state_province"] option').allInnerTexts();
        await expect.poll(async () => (await states()).length, { timeout: 20000 }).toBeGreaterThan(30);
        expect(await states()).toEqual(expect.arrayContaining(['Andhra Pradesh', 'Tamil Nadu', 'West Bengal']));
        await page.selectOption('select[name^="country"]', { label: 'United States' }, { force: true });
        await expect.poll(async () => (await states()).includes('Alabama'), { message: 'US states', timeout: 20000 }).toBe(true);
        expect(await states()).toEqual(expect.arrayContaining(['California', 'New York', 'Wyoming']));
        expect(await states()).not.toContain('Tamil Nadu');
    });
});

// ---------------------------------------------------------------- payments (Razorpay TEST)
const paid = {}; // scenario id -> { email, order }

async function smqPay(page, id, outcome) {
    test.setTimeout(300000);
    M.trackRazorpayKey(page);
    await M.openSmq(page);
    const d = await M.fillSmq(page, { email: M.testEmail('smq-' + outcome[0]) });
    await M.smqSubmit(page).click();
    await M.waitHost(page, (h) => h !== M.SMQ_HOST, 120000);
    const q = Object.fromEntries(new URL(page.url()).searchParams);
    expect(q.amount, 'amount on the payment page').toBe('350');
    expect(q.currency_code).toBe('INR');
    expect(q.client_reference_id, 'order id').toMatch(/^QTLYMAG\d+$/);
    await M.G.rzOpen(page);
    M.expectTestKey(page);
    await expect(M.rz(page).locator('body'), 'amount in the checkout').toContainText('₹350', { timeout: 30000 });
    await M.G.payNetbanking(page, outcome);
    await M.waitHost(page, (h) => h === M.SMQ_HOST, 150000);
    const order = q.client_reference_id;
    if (outcome === 'Success') {
        await expect(page).toHaveURL(/\/qtlymag-subscription-confirmation\//);
        await expect(page.locator('body')).toContainText('Thank you for subscribing to Sahaj Marg Quarterly Magazine Subscription', { timeout: 30000 });
        await expect(page.locator('body')).toContainText(`Payment for order ID ${order} is successful.`);
    } else {
        await expect(page).toHaveURL(/\/qtlymag-subscription-failed\//);
        await expect(page.locator('body')).toContainText('Payment Failed', { timeout: 30000 });
        await expect(page.locator('body')).toContainText(`Payment for order ID ${order} could not be processed. Please try again.`);
    }
    paid[id] = { email: d.email, order, success: outcome === 'Success', at: Date.now() };
}

test.describe('Sahaj Marg payments', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });
    test(T('MAG-SMQ-010'), async ({ page }) => { await smqPay(page, 'MAG-SMQ-010', 'Success'); });
    test(T('MAG-SMQ-011'), async ({ page }) => { await smqPay(page, 'MAG-SMQ-011', 'Failure'); });
    test(T('MAG-SMQ-012'), async ({ context }) => {
        test.setTimeout(420000);
        const ok = paid['MAG-SMQ-010']; const ko = paid['MAG-SMQ-011'];
        expect(ok || ko, 'payment scenarios to check').toBeTruthy();
        const problems = [];
        if (ok) {
            const list = await M.mails(context, ok.email, { min: 1, wait: 240000 });
            if (!list.some((x) => /Sahaj Marg Quarterly Magazine/.test(x.row))) problems.push(`no "Sahaj Marg Quarterly Magazine" e-mail in ${ok.email}`);
        }
        if (ko) {
            const wait = ko.at + 60000 - Date.now();
            if (wait > 0) await new Promise((r) => setTimeout(r, wait));
            const list = await M.mails(context, ko.email, { min: 0, wait: 0 });
            if (list.length) problems.push(`failed payment ${ko.order} received ${list.length} e-mail(s): ${list.map((x) => x.row).join(' | ')}`);
        }
        expect(problems, 'e-mail problems').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
