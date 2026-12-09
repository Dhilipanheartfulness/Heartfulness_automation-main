// World Meditation Day | 02 Form validation - every field rule, the Email-or-WhatsApp rule, Get OTP, country code.
// The registration and OTP calls are INTERCEPTED here (W.blockBackend): nothing is registered and no WhatsApp message is sent.
const { expect } = require('@playwright/test');
const W = require('./wmd');
const { H, C, T, KD } = W;
const test = require('../Heartfulness.org/_shared/flow').createFlow('World Meditation Day | 02 Form validation');
test.use({ actionTimeout: 15000 });

const PHONE = '9000000001'; // valid format; the OTP call is intercepted, so no one is messaged

/** Open the page with the backend calls intercepted; returns { form, sent }. */
async function openBlocked(page) {
    await page.unrouteAll({ behavior: 'ignoreErrors' }); // one interception at a time (the scenarios share one page)
    await W.openHome(page);
    const sent = await W.blockBackend(page);
    const form = W.mainForm(page);
    await form.scrollIntoViewIfNeeded();
    return { form, sent };
}

test.describe('Registration form - fields and the Email or WhatsApp rule', () => {
    test.beforeEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.goto('about:blank'); });

    test(T('WMD-FRM-001'), async ({ page }) => {
        const { form } = await openBlocked(page);
        await expect(form.getByText('Reserve your spot for FREE')).toBeVisible();
        await expect(form.locator('label[for="firstName"]')).toContainText('*');
        for (const n of ['firstName', 'email', 'city', 'whatsapp']) await expect(W.field(form, n), n).toBeVisible();
        await expect(W.tel(form)).toHaveValue(/^\+91/);
        await expect(W.getOtpBtn(form)).toBeVisible();
        await expect(form.getByText(C.MSG.hint)).toBeVisible();
        await expect(W.registerBtn(form)).toBeVisible();
    });

    test(T('WMD-FRM-002'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await expect.poll(() => W.field(form, 'city').inputValue(), { message: 'city pre-filled', timeout: 15000 }).not.toBe('');
        await W.fill(form, { name: W.testName(), email: W.testEmail('city'), city: 'Chennai' });
        await W.submit(form);
        const reg = W.registrations(sent);
        expect(reg.length, 'registration request').toBe(1);
        expect(JSON.stringify(reg[0]), 'typed city sent').toContain('Chennai');
    });

    test(T('WMD-FRM-003'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: '', city: '' });
        await W.submit(form);
        await expect(form).toContainText(C.MSG.required);
        expect(W.registrations(sent)).toEqual([]);
    });

    test(T('WMD-FRM-004'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: 'Qa Tester' });
        await W.submit(form);
        await expect(form).toContainText(C.MSG.emailOrPhone);
        expect(W.registrations(sent)).toEqual([]);
    });

    test(T('WMD-FRM-005'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: '', email: W.testEmail('noname') });
        await W.submit(form);
        expect(await W.formMessage(form), 'required message').toMatch(/required|fill|name/i);
        expect(W.registrations(sent)).toEqual([]);
    });

    test(T('WMD-FRM-006'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        const accepted = [];
        for (const bad of ['abc', 'abc@', '@mail.com', 'abc@mail', 'abc@@mail.com', 'abc mail@x.com']) {
            await W.fill(form, { name: 'Qa Tester', email: bad });
            await W.submit(form);
            if (!(await W.formMessage(form)).includes(C.MSG.badEmail)) accepted.push(`"${bad}" -> ${await W.formMessage(form) || 'no message'}`);
        }
        expect(accepted, 'invalid e-mails without "Enter a valid email address."').toEqual([]);
        expect(W.registrations(sent), 'nothing sent').toEqual([]);
    });

    test(T('WMD-FRM-007'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        const name = W.testName(); const email = W.testEmail('only-email');
        await W.fill(form, { name, email });
        await W.submit(form);
        const reg = W.registrations(sent);
        expect(reg.length, 'registration request (Email alone is enough)').toBe(1);
        expect(reg[0].name).toBe(name);
        expect(reg[0].email).toBe(email);
        expect(reg[0].mobile, 'no mobile').toBeNull();
    });

    test(T('WMD-FRM-008'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: 'Qa Tester', phone: PHONE });
        await page.waitForTimeout(500);
        expect(await W.formMessage(form), 'WhatsApp alone satisfies the rule').not.toContain(C.MSG.emailOrPhone);
        expect(await W.formMessage(form)).not.toContain(C.MSG.badPhone);
        // a WhatsApp number must be verified first: Register waits for the OTP (Get OTP -> OTP box + Verify OTP)
        await expect(W.registerBtn(form), 'Register waits for the OTP verification').toBeDisabled();
        await W.getOtpBtn(form).click();
        await expect(form.getByRole('button', { name: /Verify OTP/i }), 'OTP box with Verify OTP').toBeVisible({ timeout: 15000 });
        expect(W.registrations(sent), 'nothing registered before the OTP is verified').toEqual([]);
    });

    test(T('WMD-FRM-009'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        H.knownDefect(test, ...KD('DEF-WMD-NAME-1'));
        const accepted = [];
        for (const bad of ['12345', '@@##']) {
            const before = W.registrations(sent).length;
            await W.fill(form, { name: bad, email: W.testEmail('badname') });
            await W.submit(form);
            if (W.registrations(sent).length > before) accepted.push(bad);
        }
        expect(accepted, 'names that were sent').toEqual([]);
    });

    test(T('WMD-FRM-010'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: '   ', email: W.testEmail('spaces') });
        await W.submit(form);
        expect(await W.formMessage(form), 'required message').toMatch(/required|fill|name/i);
        expect(W.registrations(sent), 'nothing sent').toEqual([]);
    });

    test(T('WMD-FRM-011'), async ({ page }) => {
        const { form, sent } = await openBlocked(page); // the intercepted call = an unreachable registration service
        const name = W.testName();
        await W.fill(form, { name, email: W.testEmail('svc-down') });
        await W.submit(form);
        expect(W.registrations(sent).length).toBe(1);
        await expect(form).toContainText(C.MSG.serverError, { timeout: 10000 });
        await expect(W.field(form, 'firstName'), 'form keeps the data').toHaveValue(name);
    });

    test(T('WMD-FRM-012'), async ({ page }) => {
        await W.openHome(page);
        const sent = await W.blockBackend(page);
        await page.getByRole('button', { name: /Register for free/i }).first().click();
        const form = W.popup(page).locator('form');
        await expect(form).toBeVisible();
        await W.fill(form, { name: '', city: '' });
        await W.submit(form);
        await expect(form).toContainText(C.MSG.required);
        await W.fill(form, { name: 'Qa Tester' });
        await W.submit(form);
        await expect(form).toContainText(C.MSG.emailOrPhone);
        expect(W.registrations(sent)).toEqual([]);
    });
});

test.describe('Registration form - WhatsApp number and OTP', () => {
    test.beforeEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.goto('about:blank'); });

    test(T('WMD-OTP-001'), async ({ page }) => {
        const { form } = await openBlocked(page);
        await W.typePhone(form, 'abcdefghij');
        expect((await W.tel(form).inputValue()).replace(/\D/g, ''), 'letters ignored').toBe('91');
        await W.typePhone(form, '98765432101');
        expect((await W.tel(form).inputValue()).replace(/\D/g, ''), 'stops at 10 digits').toBe('919876543210');
    });

    test(T('WMD-OTP-002'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: 'Qa Tester', phone: '123' });
        await expect(W.registerBtn(form), 'Register disabled for an incomplete number').toBeDisabled();
        await W.getOtpBtn(form).click();
        await expect(form).toContainText(C.MSG.phone10);
        await expect(form.getByRole('button', { name: /Verify OTP/i }), 'no OTP box for a short number').toHaveCount(0);
        expect(sent, 'nothing sent').toEqual([]);
    });

    test(T('WMD-OTP-003'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        const before = await W.formMessage(form);
        await W.getOtpBtn(form).click();
        await page.waitForTimeout(1500);
        expect(sent, 'no OTP sent for an empty number').toEqual([]);
        H.knownDefect(test, ...KD('DEF-WMD-OTP-2'));
        expect(await W.formMessage(form), 'a message asking for the number').not.toBe(before);
    });

    test(T('WMD-OTP-004'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { phone: PHONE });
        await W.getOtpBtn(form).click();
        await expect.poll(() => sent.filter((s) => s.kind === 'sendOtp').length, { message: 'send-OTP called (intercepted)', timeout: 10000 }).toBe(1);
        expect(JSON.parse(sent.find((s) => s.kind === 'sendOtp').body).phone_number).toBe('91' + PHONE);
        await expect(form.getByRole('button', { name: /Verify OTP/i })).toBeVisible({ timeout: 10000 });
    });

    test(T('WMD-OTP-005'), async ({ page }) => {
        const { form, sent } = await openBlocked(page);
        await W.fill(form, { name: 'Qa Tester', phone: PHONE });
        await expect(W.registerBtn(form), 'Register blocked for an UNVERIFIED WhatsApp number').toBeDisabled();
        await W.fill(form, { email: W.testEmail('otp5') });
        await expect(W.registerBtn(form), 'still blocked when an e-mail is added (the number must be verified or removed)').toBeDisabled();
        await W.registerBtn(form).click({ force: true, timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(1500);
        expect(W.registrations(sent).map((r) => r.mobile), 'no registration with an unverified number (intercepted)').toEqual([]);
    });

    test(T('WMD-OTP-006'), async ({ page }) => {
        const { form } = await openBlocked(page);
        await form.locator('[aria-haspopup="listbox"]').click();
        const options = page.getByRole('option');
        await expect(options.first()).toBeVisible();
        expect(await options.count(), 'countries in the list').toBeGreaterThanOrEqual(200);
        await page.getByRole('option', { name: /^United States\s*\+1$/ }).first().click();
        await expect(W.tel(form)).toHaveValue(/^\+1/);
        await W.typePhone(form, '2015550123');
        expect((await W.tel(form).inputValue()).replace(/\D/g, '')).toBe('12015550123');
        await W.fill(form, { name: 'Qa Tester' });
        await W.getOtpBtn(form).click(); // send-OTP call intercepted: no message is sent
        await expect(form.getByRole('button', { name: /Verify OTP/i }), 'US number accepted - OTP box shown').toBeVisible({ timeout: 15000 });
        expect(await W.formMessage(form)).not.toMatch(/invalid|10 Digit/i);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
