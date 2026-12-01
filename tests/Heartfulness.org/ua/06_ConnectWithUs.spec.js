// HFN ua | Про Нас > Зв'язатись з нами (Connect With Us): the ua contact form, field validations, contact e-mail
// Mirrors the in-en suite tests/Heartfulness.org/in-en/06_ConnectWithUs.spec.js where the ua page allows it
// (scenario HFN-CWU-xxx -> HFN-UA-CWU-xxx). ONE suite for this screen: scenarios run as steps of a single flow.
//
// ua specifics (verified on the live page, 01-Dec-2026) - the ua page has ONE contact form (no General / Technical tabs):
//   "Відправте нам повідомлення": Ім'я* / Прізвище* / Адреса електронної пошти* / Телефон* (country-code picker, defaults to
//   Ukraine +380) / Населений пункт* (town, textarea "street") / Повідомлення* / reCAPTCHA / НАДІСЛАТИ (aria-label "Submit").
//   7 required errors (6 fields + reCAPTCHA), shown in ENGLISH ("This field is required"); invalid names show a mixed
//   English/Ukrainian message ("Please enter a valid Ім'я."). No consent checkbox and no Terms / Privacy links [DEF-UA-CWU-1].
// NOTE: reCAPTCHA protects the form, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 06 Connect With Us - contact form, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', 'Test123', 'Test@QA'];

// Validation messages read from the live ua page.
const MSG_FIRST_NAME = /valid Ім.я/;      // "Please enter a valid Ім'я."
const MSG_LAST_NAME = /valid Прізвище/;   // "Please enter a valid Прізвище."
const MSG_PHONE = /valid phone|valid mobile|invalid|номер/i;
const NO_SUCCESS = /дякуємо|успішно|thank you|submitted successfully/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');
const field = (f, name) => f.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();
const EMPTY_ERRORS = 7; // first, last, email, phone, town, message, reCAPTCHA

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Connect With Us - page & form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    test('HFN-UA-CWU-001 | Page shows the Зв\'язатись з нами heading, the contact form with all fields and НАДІСЛАТИ', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: "Зв'язатись з нами" }))).toBeVisible();
        await expect(H.visible(page.getByText('Відправте нам повідомлення'))).toBeVisible();
        const f = form(page);
        for (const l of ["Ім'я", 'Прізвище', 'Адреса електронної пошти', 'Телефон', 'Населений пункт', 'Повідомлення']) {
            await expect(label(f, l), `label ${l}`).toBeVisible();
        }
        await expect(submit(page)).toHaveText(/НАДІСЛАТИ/i);
    });

    test('HFN-UA-CWU-002 | Phone field defaults to Ukraine (+380)', async ({ page }) => {
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+380/);
    });

    test('HFN-UA-CWU-003 | Phone country-code picker opens and changes the dial code (-> India +91)', async ({ page }) => {
        const f = form(page);
        await f.locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="in"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+91/);
    });

    test('HFN-UA-CWU-004 | The form asks for consent to the Terms of Use / Privacy Policy [DEF-UA-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CWU-1', 'The ua contact form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en asks for consent before sending personal data)');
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

    test(`HFN-UA-CWU-010 | Empty submit shows "${H.MSG.required}" for every mandatory field (6 fields + reCAPTCHA)`, async ({ page }) => {
        await submitAndWait(page, EMPTY_ERRORS);
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBe(EMPTY_ERRORS);
        await expect(page).toHaveURL(/\/ua\/connect-with-us/);
    });

    test('HFN-UA-CWU-010b | Validation messages are in Ukrainian like the form [DEF-UA-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CWU-2', 'The ua contact form shows English validation messages ("This field is required", "Please enter a valid email id") and mixed ones ("Please enter a valid Ім\'я.") on a Ukrainian form');
        await submitAndWait(page, EMPTY_ERRORS);
        await expect(H.errors(form(page)).filter({ hasText: /This field is required/ })).toHaveCount(0, { timeout: 3000 });
    });

    const MANDATORY = [
        ["First Name (Ім'я)", (f) => field(f, 'first_name').fill('Taras')],
        ['Last Name (Прізвище)', (f) => field(f, 'last_name').fill('Shevchenko')],
        ['Email (Адреса електронної пошти)', (f) => field(f, 'email').fill('qa.automation@example.com')],
        ['Phone (Телефон)', async (f) => { const t = f.locator('input[type="tel"]'); await t.click(); await t.press('End'); await t.pressSequentially('671234567'); }],
        ['Town (Населений пункт)', (f) => field(f, 'street').fill('Kyiv')],
        ['Message (Повідомлення)', (f) => field(f, 'message').fill('Automation validation check - please ignore')],
    ];
    for (const [name, fill] of MANDATORY) {
        test(`HFN-UA-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submitAndWait(page, EMPTY_ERRORS);
            const before = await H.requiredErrors(f).count();
            await fill(f);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-UA-CWU-013 | All mandatory fields filled except reCAPTCHA -> only the reCAPTCHA error remains, nothing is sent', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of MANDATORY) await fill(f);
        await submitAndWait(page, 1);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-UA-CWU-014 | Invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await field(f, 'email').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-UA-CWU-015 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await field(f, 'email').fill('qa.automation+hfn@example.com.ua');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    test('HFN-UA-CWU-016 | Email with consecutive dots in the domain is rejected [DEF-UA-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CWU-3', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)');
        const f = form(page);
        await field(f, 'email').fill('abc@domain..com');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1, { timeout: 5000 });
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-UA-CWU-017 | Invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await field(f, 'first_name').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-UA-CWU-018 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await field(f, 'last_name').fill('99@@');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-UA-CWU-019 | First Name of only spaces is treated as empty / invalid', async ({ page }) => {
        const f = form(page);
        await field(f, 'first_name').fill('     ');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${H.esc(H.MSG.required)}|${MSG_FIRST_NAME.source}`) }).first()).toBeVisible();
    });

    test('HFN-UA-CWU-020 | Name with hyphen / apostrophe is accepted [DEF-UA-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CWU-4', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected with "Please enter a valid Ім\'я." (same as in-en DEF-011)');
        const f = form(page);
        await field(f, 'first_name').fill("Mary-Ann O'Neil");
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-UA-CWU-020b | A Ukrainian (Cyrillic) name is accepted [DEF-UA-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CWU-5', 'The Ukrainian contact form rejects Ukrainian names: "Тарас" / "Шевченко" give "Please enter a valid Ім\'я." / "Прізвище." - only Latin letters are accepted');
        const f = form(page);
        await field(f, 'first_name').fill('Тарас');
        await field(f, 'last_name').fill('Шевченко');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${MSG_FIRST_NAME.source}|${MSG_LAST_NAME.source}`) })).toHaveCount(0, { timeout: 5000 });
    });

    test('HFN-UA-CWU-021 | Phone number with too few digits is rejected [DEF-UA-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-CWU-6', 'Phone (Телефон) accepts a 2-digit number without any validation error (same as in-en DEF-009)');
        const f = form(page);
        const tel = f.locator('input[type="tel"]');
        await tel.click();
        await tel.press('End');
        await tel.pressSequentially('12');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_PHONE })).toHaveCount(1, { timeout: 5000 });
    });

    test('HFN-UA-CWU-022 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.click();
        await tel.press('End');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });
});

test.describe('Connect With Us - contact e-mail', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-UA-CWU-031 | ukraine@heartfulness.org is a mailto: link', async ({ page }) => {
        await expect(page.locator('main a[href^="mailto:"]').filter({ hasText: 'ukraine@heartfulness.org' }).first()).toHaveAttribute('href', /^mailto:\s*ukraine@heartfulness\.org$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
