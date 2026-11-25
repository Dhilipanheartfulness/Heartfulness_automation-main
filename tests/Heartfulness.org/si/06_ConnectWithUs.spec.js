// HFN si | O Nas > Povežite Se Z Nami (Connect With Us): the si contact form, field validations, contact e-mail
// Mirrors the in-en suite tests/Heartfulness.org/in-en/06_ConnectWithUs.spec.js where the si page allows it
// (scenario HFN-CWU-xxx -> HFN-SI-CWU-xxx). ONE suite for this screen: scenarios run as steps of a single flow.
//
// si specifics (verified on the live page, 24-Nov-2026) - the si page has ONE contact form (no General / Technical tabs):
//   Ime* / Priimek* / E-poštni naslov* / Telefonska številka* (country-code picker) / Kraj (city) / Poštna številka* (postcode) /
//   3 optional interest checkboxes / Sporočilo (message) / "Potrjujem, da sem starejši(-a) od 18 let." (I am 18+, optional) /
//   reCAPTCHA / PREDLOŽI (aria-label "Submit"). Mandatory = first, last, email, phone, postcode + reCAPTCHA (6 errors).
//   There is no consent checkbox and no Terms of Use / Privacy Policy link on the form [DEF-SI-CWU-1].
// NOTE: reCAPTCHA protects the form, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 06 Connect With Us - contact form, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', 'Test123', 'Test@QA'];

// Validation messages read from the live si page.
const MSG_FIRST_NAME = /Vnesite veljavno Ime/;      // "Please enter a valid first name"
const MSG_LAST_NAME = /Vnesite veljavno Priimek/;    // "... last name"
const MSG_PHONE = /veljavn\S* telefonsk|telefonska številka ni veljavna|valid phone|invalid/i;
const MSG_POSTCODE = /veljavn\S* poštn|poštna številka ni veljavna|valid post|invalid/i;
const NO_SUCCESS = /hvala|uspešno poslano|thank you|submitted successfully/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]').filter({ hasText: H.L.submit });
// si: the postcode input is named "postcode " (trailing space) - match the name with or without it
const field = (f, name) => f.locator(`input[name="${name}"], textarea[name="${name}"], input[name="${name} "]`).first();
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();
const adult = (f) => f.getByRole('checkbox').last(); // "Potrjujem, da sem starejši(-a) od 18 let."
const EMPTY_ERRORS = 6; // first, last, email, phone, postcode, reCAPTCHA

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Connect With Us - page & form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    test('HFN-SI-CWU-001 | Page shows Povežite Se Z Nami heading, the contact form with all fields and PREDLOŽI', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Povežite Se Z Nami' }))).toBeVisible();
        const f = form(page);
        for (const l of ['Ime', 'Priimek', 'E-poštni naslov', 'Telefonska številka', 'Kraj', 'Poštna številka', 'Sporočilo']) {
            await expect(label(f, l), `label ${l}`).toBeVisible();
        }
        await expect(f.getByRole('checkbox')).toHaveCount(4); // 3 interests + 18+
        await expect(f.getByText('Potrjujem, da sem starejši(-a) od 18 let.')).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-SI-CWU-002 | Interest checkboxes (workshops / introductory session / trainer) can be checked and unchecked', async ({ page }) => {
        const cbs = form(page).getByRole('checkbox');
        for (let i = 0; i < 3; i++) {
            await cbs.nth(i).check();
            await expect(cbs.nth(i)).toBeChecked();
            await cbs.nth(i).uncheck();
            await expect(cbs.nth(i)).not.toBeChecked();
        }
    });

    test('HFN-SI-CWU-003 | Phone country-code picker opens and changes the dial code (-> India +91)', async ({ page }) => {
        const f = form(page);
        await f.locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="in"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+91/);
    });

    test('HFN-SI-CWU-004 | The form asks for consent to the Terms of Use / Privacy Policy [DEF-SI-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-CWU-1', 'The si contact form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en asks for consent before sending personal data)');
        await expect(form(page).locator('a[href*="terms"], a[href*="privacy"]').first()).toBeVisible({ timeout: 5000 });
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

    test(`HFN-SI-CWU-010 | Empty submit shows "${H.MSG.required}" for every mandatory field (first, last, email, phone, postcode, reCAPTCHA)`, async ({ page }) => {
        await submitAndWait(page, EMPTY_ERRORS);
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBe(EMPTY_ERRORS);
        await expect(page).toHaveURL(/\/si\/connect-with-us/);
    });

    const MANDATORY = [
        ['First Name (Ime)', (f) => field(f, 'first_name').fill('Taro')],
        ['Last Name (Priimek)', (f) => field(f, 'last_name').fill('Yamada')],
        ['Email (E-poštni naslov)', (f) => field(f, 'email').fill('qa.automation@example.com')],
        ['Phone (Telefonska številka)', (f) => f.locator('input[type="tel"]').fill('+81 90 1234 5678')],
        ['Postcode (Poštna številka)', (f) => field(f, 'postcode').fill('100-0001')],
    ];
    for (const [name, fill] of MANDATORY) {
        test(`HFN-SI-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submitAndWait(page, EMPTY_ERRORS);
            const before = await H.requiredErrors(f).count();
            await fill(f);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    const OPTIONAL = [
        ['City (Kraj)', (f) => field(f, 'city').fill('Tokyo')],
        ['Message (Sporočilo)', (f) => field(f, 'message').fill('Automation validation check - please ignore')],
        ['Interest checkbox', (f) => f.getByRole('checkbox').first().check()],
        ['18+ confirmation', (f) => adult(f).check()],
    ];
    for (const [name, fill] of OPTIONAL) {
        test(`HFN-SI-CWU-012 | "${name}" is optional (filling it clears no required error)`, async ({ page }) => {
            const f = form(page);
            await submitAndWait(page, EMPTY_ERRORS);
            const before = await H.requiredErrors(f).count();
            await fill(f);
            await submit(page).click();
            await page.waitForTimeout(800);
            await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
        });
    }

    test('HFN-SI-CWU-013 | All mandatory fields filled except reCAPTCHA -> only the reCAPTCHA error remains, nothing is sent', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of MANDATORY) await fill(f);
        await submitAndWait(page, 1);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-SI-CWU-014 | Invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await field(f, 'email').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-SI-CWU-015 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await field(f, 'email').fill('qa.automation+hfn@example.co.si');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    test('HFN-SI-CWU-016 | Email with consecutive dots in the domain is rejected [DEF-SI-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-CWU-2', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)');
        const f = form(page);
        await field(f, 'email').fill('abc@domain..com');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1, { timeout: 5000 });
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-SI-CWU-017 | Invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await field(f, 'first_name').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-SI-CWU-018 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await field(f, 'last_name').fill('99@@');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-SI-CWU-019 | First Name of only spaces is treated as empty / invalid', async ({ page }) => {
        const f = form(page);
        await field(f, 'first_name').fill('     ');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${H.esc(H.MSG.required)}|${MSG_FIRST_NAME.source}`) }).first()).toBeVisible();
        expect(await H.errors(f).count()).toBeGreaterThanOrEqual(EMPTY_ERRORS);
    });

    test('HFN-SI-CWU-020 | Name with hyphen / apostrophe is accepted [DEF-SI-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-CWU-3', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected with "Vnesite veljavno Ime." (same as in-en DEF-011)');
        const f = form(page);
        await field(f, 'first_name').fill("Mary-Ann O'Neil");
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-SI-CWU-021 | Phone number with too few digits is rejected [DEF-SI-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-CWU-4', 'Phone (Telefonska številka) accepts a 2-digit number without any validation error (same as in-en DEF-009)');
        const f = form(page);
        const tel = f.locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('12');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_PHONE })).toHaveCount(1, { timeout: 5000 });
    });

    test('HFN-SI-CWU-022 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-SI-CWU-023 | Postcode (Poštna številka) rejects a value that is not a postcode [DEF-SI-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-CWU-5', 'Postcode (Poštna številka) accepts any text (e.g. "abc") - there is no format check (a Slovenian postcode is 4 digits, e.g. 1000)');
        const f = form(page);
        await field(f, 'postcode').fill('abc');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_POSTCODE })).toHaveCount(1, { timeout: 5000 });
    });
});

test.describe('Connect With Us - contact e-mail', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-SI-CWU-031 | Povežite se z nami: slovenia@heartfulness.org is a mailto: link', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Povežite se z nami' }))).toBeVisible();
        await expect(page.locator('main a[href^="mailto:"]').filter({ hasText: 'slovenia@heartfulness.org' }).first()).toHaveAttribute('href', /^mailto:\s*slovenia@heartfulness\.org$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
