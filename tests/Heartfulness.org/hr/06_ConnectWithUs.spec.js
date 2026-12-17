// HFN hr | About > Connect With Us: General + Technical ("Tehnički") contact forms, field validations, contact links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// hr specifics (verified on the live page, 02-Dec-2026) - same tab layout as no-en (the REVERSE of in-en):
//   * General (selected): Ime* / Prezime* / E-mail adresa* / Telefon* (+91 India default) / Adresa* (textarea street) /
//     Opis* (textarea message) / reCAPTCHA / POŠALJI. No consent checkbox, no Terms / Privacy link.
//     Empty submit = 7 "This field is required".
//   * Tehnički: Ime* / Prezime* / E-mail adresa* / Broj telefona* / Odaberite državu* (native <select>, shows "Albania"
//     but stays "required" until a country is picked) / Spol* (3 radios) / Poruka (optional) / consent checkbox*
//     ("... Uvjetima korištenja i Pravilima o privatnosti Instituta Heartfulness India", links -> /hr/) / reCAPTCHA.
//     No City picker. Empty submit = 8 "This field is required".
//   Validation messages are ENGLISH on this Croatian page: "This field is required", "Please enter a valid email id",
//   "Please enter a valid Ime." (DEF-HR-CWU-8). Croatian names with č ć đ š ž are rejected (DEF-HR-CWU-2).
// NOTE: forms are protected by reCAPTCHA, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 06 Connect With Us - General & Technical forms, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', '   ', 'Test123', 'Test@QA'];
const NO_SUCCESS = /thank you|submitted successfully|hvala/i;
const EMAIL_MSG = /valid email id|važeći ID e-pošte/;
const FIRST_NAME_MSG = /valid Ime|važeći Ime/;
const LAST_NAME_MSG = /valid Prezime|važeći Prezime/;
const REQUIRED_MSG = /This field is required|Ovo polje je obavezno/;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');

/** General tab (Address / Description form) - the default tab; the click is harmless. */
const openGeneral = async (page) => {
    const tab = page.getByRole('tab', { name: 'General' });
    await expect(async () => {
        await tab.click({ timeout: 10000 });
        await expect(form(page).locator('textarea[name="street"]')).toBeVisible({ timeout: 5000 });
    }, 'General tab should open').toPass({ timeout: 45000 });
};

/** Technical tab ("Tehnički": Country / Gender / Message / consent form). */
const openTechnical = async (page) => {
    const tab = page.getByRole('tab', { name: 'Tehnički' });
    await expect(async () => {
        await tab.click({ timeout: 10000 });
        await expect(form(page).getByRole('radio').first()).toBeVisible({ timeout: 5000 });
    }, 'Technical tab should open').toPass({ timeout: 45000 });
};

// General tab: every mandatory field
const GENERAL_FIELDS = [
    ['Ime', (f) => f.locator('input[name="first_name"]').fill('Test')],
    ['Prezime', (f) => f.locator('input[name="last_name"]').fill('Automation')],
    ['E-mail adresa', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Telefon', (f) => f.locator('input[type="tel"]').fill('+385 91 234 5678')],
    ['Adresa', (f) => f.locator('textarea[name="street"]').fill('Ilica 1, Zagreb')],
    ['Opis', (f) => f.locator('textarea[name="message"]').fill('Automation validation check - please ignore')],
];
// Technical tab: every mandatory field
const TECH_FIELDS = [
    ['Ime', (f) => f.locator('input[name="first_name"]').fill('Test')],
    ['Prezime', (f) => f.locator('input[name="last_name"]').fill('Automation')],
    ['E-mail adresa', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Broj telefona', (f) => f.locator('input[type="tel"]').fill('+385 91 234 5678')],
    ['Odaberite državu (Country)', (f) => f.locator('select').selectOption({ label: 'Croatia' })],
    ['Spol (Gender)', (f) => f.getByRole('radio').first().check()],
    ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
];

test.describe('Connect With Us - page & tabs', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-HR-CWU-001 | Page loads with General tab selected and all General fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Povežite se s nama' }))).toBeVisible();
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['Ime', 'Prezime', 'E-mail adresa', 'Telefon', 'Adresa', 'Opis']) {
            await expect(f.locator('label').filter({ hasText: new RegExp(`^\\s*${H.esc(label)}\\s*\\*?\\s*$`) }).first()).toBeVisible();
        }
        await expect(f.locator('textarea[name="street"]')).toBeVisible();
        await expect(f.locator('textarea[name="message"]')).toBeVisible();
        await expect(page.frameLocator('iframe[title="reCAPTCHA"]').first().locator('#recaptcha-anchor')).toBeVisible({ timeout: 45000 }); // Google reCAPTCHA can load slowly
        await expect(submit(page)).toHaveText(/POŠALJI/i);
    });

    test('HFN-HR-CWU-001b | General form asks for consent (Terms of Use & Privacy Policy) [DEF-HR-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-1', 'The General contact form (Ime / Prezime / E-mail / Telefon / Adresa / Opis) has no consent checkbox and no Terms of Use / Privacy Policy link - personal data (name, e-mail, phone, address) is collected without consent (the Tehnički tab does ask for it)');
        await openGeneral(page);
        await expect(form(page).getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-HR-CWU-002 | Technical tab shows Country, Gender, Message and consent instead of Address', async ({ page }) => {
        await openTechnical(page);
        await expect(page.getByRole('tab', { name: 'Tehnički' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['Ime', 'Prezime', 'E-mail adresa', 'Broj telefona', 'Odaberite državu', 'Spol', 'Poruka']) {
            await expect(f.locator('label').filter({ hasText: new RegExp(`^\\s*${H.esc(label)}\\s*\\*?\\s*$`) }).first()).toBeVisible();
        }
        await expect(f.getByRole('radio')).toHaveCount(3);
        await expect(f.getByRole('checkbox')).toBeVisible();
        await expect(f.locator('select')).toBeVisible();
        await expect(f.locator('textarea[name="street"]')).toHaveCount(0);
    });

    test('HFN-HR-CWU-002b | Technical form: the optional message field is labelled "Poruka" (Message)', async ({ page }) => {
        await openTechnical(page);
        await expect(form(page).getByText('Mesasge', { exact: true })).toHaveCount(0);
        await expect(form(page).locator('label').filter({ hasText: /^\s*Poruka\s*$/ }).first()).toBeVisible();
    });

    test('HFN-HR-CWU-002c | Technical form: consent text does not refer to the India Terms of Use on the Croatia site [DEF-HR-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-3', 'Technical contact form consent reads "...u skladu s Uvjetima korištenja i Pravilima o privatnosti Instituta Heartfulness India" (Terms of Use & Privacy Policy of the Heartfulness Institute INDIA) on the Croatia (hr) site');
        await openTechnical(page);
        await expect(form(page)).not.toContainText(/Heartfulness India/);
    });

    test('HFN-HR-CWU-003 | Switching back to General tab restores General fields', async ({ page }) => {
        await openTechnical(page);
        await openGeneral(page);
        await expect(form(page).locator('textarea[name="street"]')).toBeVisible();
        await expect(form(page).getByRole('radio')).toHaveCount(0);
    });

    test('HFN-HR-CWU-004 | Technical: Country dropdown lists countries and allows selection', async ({ page }) => {
        await openTechnical(page);
        const sel = form(page).locator('select');
        expect(await sel.locator('option').count()).toBeGreaterThan(100);
        await sel.selectOption({ label: 'Croatia' });
        await expect(sel).toHaveValue('Croatia');
    });

    test('HFN-HR-CWU-005 | Technical: Country dropdown can be operated with the keyboard', async ({ page }) => {
        await openTechnical(page);
        const sel = form(page).locator('select');
        await sel.focus();
        const before = await sel.inputValue();
        await page.keyboard.press('ArrowDown');
        await expect(sel).not.toHaveValue(before);
    });

    test('HFN-HR-CWU-006 | Phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="hr"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+385/);
    });

    test('HFN-HR-CWU-006b | Phone field defaults to Croatia (+385) on the hr site [DEF-HR-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-4', 'The phone field of the hr contact form defaults to India (+91) instead of Croatia (+385)');
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+385/, { timeout: 5000 });
    });

    test('HFN-HR-CWU-007 | Technical: Gender radio buttons are mutually exclusive', async ({ page }) => {
        await openTechnical(page);
        const radios = form(page).getByRole('radio');
        await expect(radios).toHaveCount(3);
        await radios.nth(0).check();
        await radios.nth(1).check();
        await expect(radios.nth(0)).not.toBeChecked();
        await expect(radios.nth(1)).toBeChecked();
    });

    test('HFN-HR-CWU-008 | Technical: consent checkbox can be checked and unchecked', async ({ page }) => {
        await openTechnical(page);
        const cb = form(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-HR-CWU-024 | Validation messages are shown in Croatian [DEF-HR-CWU-8]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-8', 'The hr contact form shows ENGLISH validation messages ("This field is required", "Please enter a valid email id", "Please enter a valid Ime." - English text + Croatian field name), while the hr Volunteer and Masterclass forms show Croatian ones ("Ovo polje je obavezno")');
        await submit(page).click();
        await expect.poll(() => H.errors(form(page)).count()).toBeGreaterThan(0);
        expect(await H.errors(form(page)).filter({ hasText: /This field is required|Please enter/ }).count(), 'English validation messages').toBe(0);
    });
});

test.describe('Connect With Us - General form validations', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, PATH);
        await openGeneral(page);
    });

    test('HFN-HR-CWU-010 | Submitting empty General form shows "required" for every mandatory field', async ({ page }) => {
        await submit(page).click();
        // Ime, Prezime, E-mail, Telefon, Adresa, Opis, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(7);
        await expect(page).toHaveURL(/connect-with-us/);
    });

    // Per-field check: each mandatory field, when filled ALONE, removes exactly one "required" error.
    for (const [name, fill] of GENERAL_FIELDS) {
        test(`HFN-HR-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-HR-CWU-011b | All fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of GENERAL_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-HR-CWU-012 | Invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: EMAIL_MSG })).toHaveCount(1);
        });
    }

    test('HFN-HR-CWU-012b | Email with consecutive dots in domain is rejected [DEF-HR-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-5', 'Email validation accepts "abc@domain..com" (consecutive dots in the domain)');
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@domain..com');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: EMAIL_MSG })).toHaveCount(1);
    });

    test('HFN-HR-CWU-013 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.hr');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: EMAIL_MSG })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-HR-CWU-014 | Invalid First Name "${value}" shows "Please enter a valid Ime."`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: new RegExp(`${FIRST_NAME_MSG.source}|${REQUIRED_MSG.source}`) }).first()).toBeVisible();
        });
    }

    test('HFN-HR-CWU-015 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: LAST_NAME_MSG })).toHaveCount(1);
    });

    test('HFN-HR-CWU-016 | Name with hyphen/apostrophe/space is accepted [DEF-HR-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-6', 'Valid names containing a hyphen / apostrophe (e.g. Mary-Ann O\'Neil) are rejected as invalid');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: FIRST_NAME_MSG })).toHaveCount(0);
    });

    test('HFN-HR-CWU-023 | Croatian names with č, ć, đ, š, ž are accepted [DEF-HR-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-2', 'Croatian names with diacritics are rejected: First Name "Željko" / Last Name "Šimić" -> "Please enter a valid Ime." / "Please enter a valid Prezime." - Croatian visitors cannot write their own name');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill('Željko');
        await f.locator('input[name="last_name"]').fill('Šimić');
        await submit(page).click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThan(0); // the submit was validated
        await expect(H.errors(f).filter({ hasText: new RegExp(`${FIRST_NAME_MSG.source}|${LAST_NAME_MSG.source}`) })).toHaveCount(0);
    });

    test('HFN-HR-CWU-017 | Phone number with too few digits is rejected [DEF-HR-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-7', 'Phone field accepts a 2-digit number without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|važeći (broj|telefon)|invalid/i })).toHaveCount(1);
    });

    test('HFN-HR-CWU-018 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    const SPACE_FIELDS = [
        ['Ime', 'input[name="first_name"]', new RegExp(`${FIRST_NAME_MSG.source}|${REQUIRED_MSG.source}`)],
        ['Prezime', 'input[name="last_name"]', new RegExp(`${LAST_NAME_MSG.source}|${REQUIRED_MSG.source}`)],
        ['Adresa', 'textarea[name="street"]', /required|valid|obavezno|važeći/i],
        ['Opis', 'textarea[name="message"]', /required|valid|obavezno|važeći/i],
    ];
    for (const [name, selector, message] of SPACE_FIELDS) {
        test(`HFN-HR-CWU-019 | "${name}" containing only spaces is treated as empty`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            const before = await H.requiredErrors(f).count();
            await f.locator(selector).fill('     ');
            await submit(page).click();
            // the field must still be in error: the error count must NOT drop
            await expect.poll(() => H.errors(f).filter({ hasText: message }).count()).toBeGreaterThanOrEqual(1);
            expect(await H.errors(f).count(), `${name} with only spaces must not clear its error`).toBeGreaterThanOrEqual(before);
        });
    }

    test('HFN-HR-CWU-020 | Submit without reCAPTCHA keeps the user on the form (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of GENERAL_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - Technical form validations', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, PATH);
        await openTechnical(page);
    });

    test('HFN-HR-CWU-021 | Submitting empty Technical form shows required errors', async ({ page }) => {
        await submit(page).click();
        // Ime, Prezime, E-mail, Telefon, Country, Gender, Consent, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(8);
    });

    test('HFN-HR-CWU-022 | Technical form: invalid email and name are rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@');
        await f.locator('input[name="first_name"]').fill('12@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: EMAIL_MSG })).toHaveCount(1);
        await expect(H.errors(f).filter({ hasText: FIRST_NAME_MSG })).toHaveCount(1);
    });

    for (const [name, fill] of TECH_FIELDS) {
        test(`HFN-HR-CWU-040 | Technical: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(8);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-HR-CWU-040b | Technical: "Poruka" (Message) is optional (no required error, count unchanged when filled)', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(8);
        const before = await H.requiredErrors(f).count();
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-HR-CWU-041 | Technical: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-HR-CWU-042 | Technical: invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: EMAIL_MSG })).toHaveCount(1);
        });
    }

    test('HFN-HR-CWU-043 | Technical: valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.hr');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: EMAIL_MSG })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-HR-CWU-044 | Technical: invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: new RegExp(`${FIRST_NAME_MSG.source}|${REQUIRED_MSG.source}`) }).first()).toBeVisible();
        });
    }

    test('HFN-HR-CWU-045 | Technical: invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: LAST_NAME_MSG })).toHaveCount(1);
    });

    test('HFN-HR-CWU-046 | Technical: name with hyphen/apostrophe is accepted [DEF-HR-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-6', 'Valid names containing a hyphen / apostrophe (e.g. Mary-Ann O\'Neil) are rejected as invalid');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: FIRST_NAME_MSG })).toHaveCount(0);
    });

    test('HFN-HR-CWU-047 | Technical: phone number with too few digits is rejected [DEF-HR-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-CWU-7', 'Phone field accepts a 2-digit number without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|važeći (broj|telefon)|invalid/i })).toHaveCount(1);
    });

    test('HFN-HR-CWU-048 | Technical: phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    for (const [name, selector, message] of [
        ['Ime', 'input[name="first_name"]', new RegExp(`${FIRST_NAME_MSG.source}|${REQUIRED_MSG.source}`)],
        ['Prezime', 'input[name="last_name"]', new RegExp(`${LAST_NAME_MSG.source}|${REQUIRED_MSG.source}`)],
    ]) {
        test(`HFN-HR-CWU-049 | Technical: "${name}" containing only spaces is treated as empty`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            const before = await H.requiredErrors(f).count();
            await f.locator(selector).fill('     ');
            await submit(page).click();
            await expect.poll(() => H.errors(f).filter({ hasText: message }).count()).toBeGreaterThanOrEqual(1);
            expect(await H.errors(f).count(), `${name} with only spaces must not clear its error`).toBeGreaterThanOrEqual(before);
        });
    }

    test('HFN-HR-CWU-050 | Technical: phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="hr"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+385/);
    });

    test('HFN-HR-CWU-052 | Technical: consent "Terms of Use" and "Privacy Policy" stay on hr and open in a new tab (verified, closed)', async ({ page }) => {
        const terms = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Uvjetima korištenja' }), /heartfulness\.org\/hr\/terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Pravilima o privatnosti' }), /heartfulness\.org\/hr\/privacy-policy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
        await expect(page.getByRole('tab', { name: 'Tehnički' })).toHaveAttribute('aria-selected', 'true'); // still on the Technical tab
    });

    test('HFN-HR-CWU-053 | Technical: fully valid form without reCAPTCHA is not submitted (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - contact links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-HR-CWU-030 | Toll-free and phone numbers are tel: links', async ({ page }) => {
        for (const n of ['1 800 121 3492', '1 844 879 4327', '+91 78710 77888']) {
            await expect(page.getByRole('link', { name: n })).toHaveAttribute('href', /^tel:/);
        }
    });

    test('HFN-HR-CWU-031 | E-mail addresses are mailto: links', async ({ page }) => {
        for (const m of ['info@heartfulness.org', 'spain@heartfulness.org', 'latin@heartfulness.org', 'webmaster@heartfulness.org']) {
            await expect(page.getByRole('link', { name: m }).first()).toHaveAttribute('href', new RegExp('^mailto:\\s*' + H.esc(m)));
        }
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
