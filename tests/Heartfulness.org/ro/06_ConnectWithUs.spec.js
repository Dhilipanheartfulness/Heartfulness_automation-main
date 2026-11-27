// HFN ro | Despre Noi > Conectează-te Cu Noi (Connect With Us): General / Tehnic tabs, the contact form, field validations,
// contact e-mails. Mirrors tests/Heartfulness.org/in-en/06_ConnectWithUs.spec.js (HFN-CWU-xxx -> HFN-RO-CWU-xxx).
//
// ro specifics (verified on the live page, 27-Nov-2026):
//   * Tabs "General" (selected) and "Tehnic". Clicking "Tehnic" CRASHES the page: "Something went wrong! Cannot read
//     properties of null (reading 'map')" [DEF-RO-CWU-1].
//   * The General tab shows Prenume* / Nume* / Adresa de e-mail* / Telefon* (country-code picker, default Romania +40) /
//     Adresa* (textarea street) / Descriere* (textarea message) / reCAPTCHA / TRIMITE (aria-label "Submit").
//     Empty submit = 7 "This field is required" (first, last, email, phone, address, description, reCAPTCHA).
//   * No consent checkbox and no Terms / Privacy link on the form [DEF-RO-CWU-3]. Every message is the ENGLISH in-en text.
// NOTE: reCAPTCHA protects the form, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 06 Connect With Us - tabs, contact form, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', 'Test123', 'Test@QA'];

// Validation messages read from the live ro page (English + the Romanian field label).
const MSG_FIRST_NAME = /Please enter a valid Prenume/;
const MSG_LAST_NAME = /Please enter a valid Nume/;
const MSG_PHONE = /valid phone|valid mobile|telefon|invalid/i;
const NO_SUCCESS = /mulțumim|trimis cu succes|thank you|submitted successfully/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');
const field = (f, name) => f.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();
const EMPTY_ERRORS = 7; // first, last, email, phone, address, description, reCAPTCHA

/** Phone: the field keeps its dial code prefix - select all and type the full international number. */
async function fillPhone(f, value) {
    const tel = f.locator('input[type="tel"]');
    await tel.click();
    await tel.press('Control+A');
    await tel.press('Backspace');
    await tel.pressSequentially(value);
}

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Connect With Us - page, tabs & form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    test('HFN-RO-CWU-001 | Page shows the Conectează-te cu noi heading, the General tab and the form with all fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Conectează-te cu noi' }))).toBeVisible();
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const l of ['Prenume', 'Nume', 'Adresa de e-mail', 'Telefon', 'Adresa', 'Descriere']) {
            await expect(label(f, l), `label ${l}`).toBeVisible();
        }
        await expect(page.frameLocator('iframe[title="reCAPTCHA"]').first().locator('#recaptcha-anchor')).toBeVisible({ timeout: 30000 });
        await expect(submit(page)).toHaveText(/trimite/i);
    });

    test('HFN-RO-CWU-002 | "Tehnic" (Technical) tab opens the technical form without an error [DEF-RO-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-1', 'Clicking the "Tehnic" (Technical) tab crashes the Connect With Us page: it shows "Something went wrong! Cannot read properties of null (reading \'map\')" and the whole form disappears - technical requests cannot be sent on ro');
        await page.getByRole('tab', { name: 'Tehnic' }).click();
        await expect(page.getByText(/Something went wrong/i)).toHaveCount(0, { timeout: 5000 });
        await expect(form(page)).toBeVisible({ timeout: 5000 });
    });

    test('HFN-RO-CWU-003 | Phone (Telefon) defaults to the Romanian dial code +40', async ({ page }) => {
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+40/);
    });

    test('HFN-RO-CWU-004 | The form asks for consent to the Terms of Use / Privacy Policy [DEF-RO-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-3', 'The ro contact form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en asks for consent before sending personal data)');
        await expect(form(page).locator('a[href*="terms"], a[href*="privacy"], input[type="checkbox"]').first()).toBeAttached({ timeout: 5000 });
    });

    test('HFN-RO-CWU-006 | Phone country-code picker opens and changes the dial code (-> India +91)', async ({ page }) => {
        const f = form(page);
        await expect(async () => {
            if (!(await page.locator('.country-list').first().isVisible())) await f.locator('.flag-dropdown, .selected-flag').first().click({ timeout: 10000 });
            await expect(page.locator('.country-list').first()).toBeVisible({ timeout: 4000 });
        }, 'country list should open').toPass({ timeout: 45000 });
        await page.locator('.country-list li[data-country-code="in"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+91/);
    });
});

test.describe('Connect With Us - field validations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    /** Submit until the validation has run (a click before hydration is ignored). */
    async function submitAndWait(page, min = 1) {
        await expect(async () => {
            await submit(page).click({ timeout: 10000 });
            await expect.poll(() => H.errors(form(page)).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
        }).toPass({ timeout: 60000 });
    }

    test(`HFN-RO-CWU-010 | Empty submit shows "${H.MSG.required}" for every mandatory field (first, last, email, phone, address, description, reCAPTCHA)`, async ({ page }) => {
        await submitAndWait(page, EMPTY_ERRORS);
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBe(EMPTY_ERRORS);
        await expect(page).toHaveURL(/\/ro\/connect-with-us/);
    });

    test('HFN-RO-CWU-010b | Validation messages are shown in Romanian [DEF-RO-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-2', 'All contact-form validation messages are English ("This field is required", "Please enter a valid email id", "Please enter a valid Prenume.") on the Romanian page - the masterclass forms on ro show Romanian messages');
        await submitAndWait(page, EMPTY_ERRORS);
        await expect(H.errors(form(page)).filter({ hasText: /This field is required|Please enter/ })).toHaveCount(0, { timeout: 3000 });
    });

    const MANDATORY = [
        ['First Name (Prenume)', (f) => field(f, 'first_name').fill('Ion')],
        ['Last Name (Nume)', (f) => field(f, 'last_name').fill('Popescu')],
        ['Email (Adresa de e-mail)', (f) => field(f, 'email').fill('qa.automation@example.com')],
        ['Phone (Telefon)', (f) => fillPhone(f, '+40721234567')],
        ['Address (Adresa)', (f) => field(f, 'street').fill('Strada Exemplu 1, București')],
        ['Description (Descriere)', (f) => field(f, 'message').fill('Automation validation check - please ignore')],
    ];
    for (const [name, fill] of MANDATORY) {
        test(`HFN-RO-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submitAndWait(page, EMPTY_ERRORS);
            const before = await H.requiredErrors(f).count();
            await fill(f);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-RO-CWU-013 | All mandatory fields filled except reCAPTCHA -> only the reCAPTCHA error remains, nothing is sent', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of MANDATORY) await fill(f);
        await submitAndWait(page, 1);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
        await expect(page).toHaveURL(/\/ro\/connect-with-us/);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-RO-CWU-014 | Invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await field(f, 'email').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-RO-CWU-015 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await field(f, 'email').fill('qa.automation+hfn@example.ro');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    test('HFN-RO-CWU-016 | Email with consecutive dots in the domain is rejected [DEF-RO-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-6', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)');
        const f = form(page);
        await field(f, 'email').fill('abc@domain..com');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1, { timeout: 5000 });
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-RO-CWU-017 | Invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await field(f, 'first_name').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-RO-CWU-018 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await field(f, 'last_name').fill('99@@');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-RO-CWU-019 | First Name of only spaces is treated as empty / invalid', async ({ page }) => {
        const f = form(page);
        await field(f, 'first_name').fill('     ');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${H.esc(H.MSG.required)}|${MSG_FIRST_NAME.source}`) }).first()).toBeVisible();
        expect(await H.errors(f).count()).toBeGreaterThanOrEqual(EMPTY_ERRORS);
    });

    test('HFN-RO-CWU-019a | A plain Latin name (Ion) is accepted', async ({ page }) => {
        const f = form(page);
        await field(f, 'first_name').fill('Ion');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-RO-CWU-019b | A name with Romanian diacritics (Ștefan) is accepted [DEF-RO-CWU-9]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-9', 'Prenume rejects names with Romanian diacritics: "Ștefan" gives "Please enter a valid Prenume." - Romanian visitors with ș / ț / ă / â / î in their name cannot write it correctly');
        const f = form(page);
        await field(f, 'first_name').fill('Ștefan');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-RO-CWU-020 | Name with hyphen / apostrophe is accepted [DEF-RO-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-7', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected with "Please enter a valid Prenume." (same as in-en DEF-011)');
        const f = form(page);
        await field(f, 'first_name').fill("Mary-Ann O'Neil");
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-RO-CWU-021 | Phone number with too few digits is rejected [DEF-RO-CWU-8]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-CWU-8', 'Telefon accepts a 2-digit number without any validation error (same as in-en DEF-009)');
        const f = form(page);
        await fillPhone(f, '12');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_PHONE })).toHaveCount(1, { timeout: 5000 });
    });

    test('HFN-RO-CWU-022 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });
});

test.describe('Connect With Us - contact e-mails', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-RO-CWU-031 | Contact e-mails (webmaster, info, spain, latin) are mailto: links', async ({ page }) => {
        for (const mail of ['webmaster@heartfulness.org', 'info@heartfulness.org']) {
            await expect(page.locator(`main a[href^="mailto:"][href*="${mail}"]`).first(), mail).toBeAttached();
        }
        const hrefs = await page.locator('main a[href^="mailto:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        test.info().annotations.push({ type: 'link', description: `mailto links: ${hrefs.join(', ')}` });
        expect(hrefs.length).toBeGreaterThanOrEqual(2);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
