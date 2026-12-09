// HFN HeartSpots | 03 Send a message - pop-up, full field validations, submit with the request INTERCEPTED (nothing is delivered).
// reCAPTCHA may refuse the automated browser: the submit scenarios are then skipped (OBS-HS-1), never failed.
const { expect } = require('@playwright/test');
const S = require('./hs');
const { H, C, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN HeartSpots | 03 Send a message');
test.use({ actionTimeout: 15000 }); // no browser location: location access is blocked on the test PCs

const VALID = (tag) => ({ name: 'Qa Tester', email: S.testEmail(tag), phone: '9876543210', message: 'Automation test - please ignore', terms: true });

let bodies;
/** Every contact-us request is answered locally - nothing is sent. */
async function start({ page }) {
    test.setTimeout(150000); // reCAPTCHA retries + possible reloads (visible browser) need more than the default 90 s
    bodies = await S.blockContact(page);
    await S.openHome(page);
}

test.describe('Pop-up and required fields', () => {
    test.beforeEach(start);

    test(T('HS-MSG-001'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        const text = await S.dialogText(dlg);
        expect(text).toContain('SEND A MESSAGE');
        await expect(dlg.locator('input[name=name]')).toBeVisible();
        await expect(dlg.locator('input[name=email]')).toBeVisible();
        await expect(dlg.locator('input[type=tel]')).toHaveValue(/^\+91/);
        await expect(dlg.locator('input[name=location]')).toBeVisible();
        await expect(dlg.locator('textarea[name=message]')).toBeVisible();
        await expect(dlg.locator('input[name=terms]')).not.toBeChecked();
        await expect(dlg.getByRole('link', { name: /Terms/i })).toBeVisible();
        await expect(S.submitBtn(dlg)).toBeVisible();
        for (const label of ['Name', 'Email address', 'Phone Number', 'Location']) expect(text, `label ${label}`).toContain(label);
        H.knownDefect(test, ...KD('DEF-HS-TXT-1'));
        expect(text, 'verification note spelling').toMatch(/after verification by Heart ?spots team/i);
    });

    test(T('HS-MSG-002'), async ({ page }) => {
        let dlg = await S.openMessage(page);
        await dlg.locator('input[name=name]').fill('Qa Tester');
        await S.closeDialog(page);
        dlg = await S.openMessage(page);
        await expect(dlg.locator('input[name=name]'), 'reopened empty').toHaveValue('');
        await expect(dlg.locator('input[name=email]')).toHaveValue('');
        await S.closeDialog(page);
    });

    test(T('HS-MSG-003'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        await S.submitBtn(dlg).click();
        for (const m of [C.MSG.nameEmpty, C.MSG.emailEmpty, C.MSG.terms]) await expect(dlg.getByText(m).first(), m).toBeVisible();
        await page.waitForTimeout(1500);
        expect(bodies, 'nothing sent').toEqual([]);
        await expect(dlg).toBeVisible();
    });

});

test.describe('Field validations', () => {
    test.beforeEach(start);

    test(T('HS-MSG-004'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        await S.fillMessage(dlg, { email: S.testEmail('name'), terms: true });
        const wrong = [];
        for (const n of ['12345', '@@##', '   ']) {
            await S.fillMessage(dlg, { name: n });
            await S.submitBtn(dlg).click();
            const ok = await expect(dlg.getByText(C.MSG.nameInvalid).or(dlg.getByText(C.MSG.nameEmpty)).first()).toBeVisible({ timeout: 5000 }).then(() => true, () => false);
            if (!ok) wrong.push(JSON.stringify(n));
        }
        expect(wrong, 'names accepted without a message').toEqual([]);
        expect(bodies, 'nothing sent').toEqual([]);
    });

    test(T('HS-MSG-005'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        await S.fillMessage(dlg, { name: 'Qa Tester', terms: true });
        const wrong = [];
        for (const e of ['abc', 'abc@', 'abc@mail', '@mail.com', 'abc mail@x.com']) {
            await S.fillMessage(dlg, { email: e });
            await S.submitBtn(dlg).click();
            const ok = await expect(dlg.getByText(C.MSG.emailInvalid, { exact: true }).first()).toBeVisible({ timeout: 5000 }).then(() => true, () => false);
            if (!ok) wrong.push(e);
        }
        expect(wrong, 'e-mails accepted without "Invalid Email"').toEqual([]);
        expect(bodies, 'nothing sent').toEqual([]);
    });

});

test.describe('Phone and terms', () => {
    test.beforeEach(start);

    test(T('HS-MSG-006'), async ({ page }) => {
        let dlg = await S.openMessage(page); // phone left at +91 (never touched): optional
        await S.fillMessage(dlg, { name: 'Qa Tester', email: S.testEmail('phone'), message: 'Automation test - please ignore', terms: true });
        const r = await S.submitValid(page, dlg, bodies);
        expect(await S.dialogText(dlg), 'no phone message with the phone left empty').not.toContain(C.MSG.phoneInvalid);
        if (!r.recaptcha) expect(r.body, `sent without a phone (dialog: ${r.text || ''})`).toBeTruthy();
        // second form on the same page (a reloaded tab does not restart the nearby search in a visible browser)
        await S.closePopups(page);
        bodies.length = 0;
        dlg = await S.openMessage(page);
        await S.fillMessage(dlg, { name: 'Qa Tester', email: S.testEmail('phone'), phone: '123', terms: true });
        await S.submitBtn(dlg).click();
        await expect(dlg.getByText(C.MSG.phoneInvalid).first()).toBeVisible({ timeout: 5000 });
        await page.waitForTimeout(1000);
        expect(bodies, 'nothing sent with a short phone').toEqual([]);
    });

    test(T('HS-MSG-007'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        await dlg.locator('.flag-dropdown').first().click();
        const list = page.locator('.country-list li');
        await expect(list.first()).toBeVisible();
        expect(await list.count(), 'countries').toBeGreaterThan(200);
        await list.filter({ hasText: /^United States\b/ }).first().click();
        await expect(dlg.locator('input[type=tel]')).toHaveValue(/^\+1\b/);
    });

    test(T('HS-MSG-008'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        const link = dlg.getByRole('link', { name: /Terms/i });
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, /heartfulness\.org\/global\/terms/, { timeout: 45000 });
        await expect(dlg, 'pop-up stays open').toBeVisible();
    });

});

test.describe('Submit (request intercepted)', () => {
    test.beforeEach(start);

    test(T('HS-MSG-009'), async ({ page }) => {
        await S.trainersTab(page).click();
        await expect.poll(async () => (await S.trainerCards(page)).length, { message: 'trainer cards', timeout: 15000 }).toBeGreaterThan(0);
        const dlg = await S.openMessage(page);
        const data = VALID('trainer');
        await S.fillMessage(dlg, data);
        const r = await S.submitValid(page, dlg, bodies);
        test.skip(!!r.recaptcha, 'reCAPTCHA refused the automated browser - OBS-HS-1');
        expect(r.body, `request sent (dialog: ${r.text || ''})`).toBeTruthy();
        const b = r.body;
        expect(b.contactType).toBe('ENQUIRY');
        expect(b.name).toBe(data.name);
        expect(b.email).toBe(data.email);
        expect(String(b.mobile).replace(/\D/g, '')).toBe('91' + data.phone);
        expect(b.message).toBe(data.message);
        expect(String(b.assignedPartner || ''), `trainer id in ${JSON.stringify({ ...b, reCaptcha: '***', email: '***' })}`).toMatch(/^\w[\w-]*$/);
        expect(b.meditationCenter, 'no centre for a trainer message').toBeFalsy();
        expect(String(b.reCaptcha || '').length, 'reCAPTCHA token').toBeGreaterThan(20);
        await expect(page.getByText(C.MSG.sent).first()).toBeVisible({ timeout: 10000 });
    });

    test(T('HS-MSG-010'), async ({ page }) => {
        await S.centersTab(page).click();
        await expect(page.getByRole('button', { name: 'GET DIRECTIONS' }).filter({ visible: true }).first()).toBeVisible();
        const dlg = await S.openMessage(page);
        await S.fillMessage(dlg, VALID('centre'));
        const r = await S.submitValid(page, dlg, bodies);
        test.skip(!!r.recaptcha, 'reCAPTCHA refused the automated browser - OBS-HS-1');
        expect(r.body, `request sent (dialog: ${r.text || ''})`).toBeTruthy();
        expect(r.body.meditationCenter, 'centre id').toBeTruthy();
        await expect(page.getByText(C.MSG.sent).first()).toBeVisible({ timeout: 10000 });
    });

    test(T('HS-MSG-011'), async ({ page }) => {
        const dlg = await S.openMessage(page);
        await S.fillMessage(dlg, { ...VALID('location'), location: 'Hyderabad' });
        const r = await S.submitValid(page, dlg, bodies);
        test.skip(!!r.recaptcha, 'reCAPTCHA refused the automated browser - OBS-HS-1');
        expect(r.body, 'request sent').toBeTruthy();
        const sent = { formattedAddress: r.body.formattedAddress, placeId: r.body.placeId, location: r.body.location };
        console.log(`   i HS-MSG-011 location fields sent: ${JSON.stringify(sent)}`);
        H.knownDefect(test, ...KD('DEF-HS-MSG-1'));
        expect(JSON.stringify(sent), 'the typed Location "Hyderabad" in the request').toMatch(/Hyderabad/i);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
