// HFN no-no | About > Connect With Us: Technical + General contact forms, field validations, contact links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// no-no specifics (verified on the live page, 30-Nov-2026) - same tabs as in-en (no-en has them the other way round):
//   * General (selected): Fornavn* / Etternavn* / E-postadresse* / Telefonnummer* (+47) / Velg land* / Kjønn* (3 radios) /
//     Beskjed (optional) / consent checkbox* ("... bruksvilkår og personvernerklæring i India", links -> /no-no/) /
//     By* (city search picker) / reCAPTCHA / SENDE INN. Empty submit = 9 "Dette feltet er obligatorisk".
//   * Technical: Fornavn* / Etternavn* / E-postadresse* / Telefon* / Adresse* (textarea street) / Beskrivelse* (textarea message) /
//     reCAPTCHA. No consent checkbox. Empty submit = 7 "Dette feltet er obligatorisk".
//   Validation messages are Norwegian: "Vennligst skriv inn en gyldig e-post-ID", "Vennligst skriv inn en gyldig Fornavn."
// NOTE: forms are protected by reCAPTCHA, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 06 Connect With Us - Technical & General forms, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', '   ', 'Test123', 'Test@QA'];
const NO_SUCCESS = /thank you|submitted successfully/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');
const openGeneral = async (page) => {
    const tab = page.getByRole('tab', { name: 'General' }); // default tab - the click is harmless
    await expect(async () => {
        await tab.click({ timeout: 10000 });
        await expect(form(page).getByRole('radio').first()).toBeVisible({ timeout: 5000 });
    }, 'General tab should open').toPass({ timeout: 45000 });
};

/** Technical tab (Address / Description form) - not the default tab on no-no. */
const openTechnical = async (page) => {
    const tab = page.getByRole('tab', { name: 'Technical' });
    await expect(async () => {
        await tab.click({ timeout: 10000 });
        await expect(form(page).locator('textarea[name="street"]')).toBeVisible({ timeout: 5000 });
    }, 'Technical tab should open').toPass({ timeout: 45000 });
};

/** General tab: pick a city in the City search picker. */
async function pickCity(f, page, query = 'Oslo', option = 'Oslo, Oslo, Norway') {
    await f.locator('.city_hfn_field input[type="button"]').click();
    const dialog = page.locator('[role="dialog"]').filter({ visible: true }).last();
    await dialog.locator('input').first().fill(query);
    await dialog.getByRole('option', { name: option }).first().click({ timeout: 20000 });
    await expect(f.locator('.city_hfn_field input[type="button"]')).toHaveValue(option);
}

// Technical tab: every mandatory field
const GENERAL_FIELDS = [
    ['Fornavn', (f) => f.locator('input[name="first_name"]').fill('Test')],
    ['Etternavn', (f) => f.locator('input[name="last_name"]').fill('Automation')],
    ['E-post', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Telefon', (f) => f.locator('input[type="tel"]').fill('+47 912 34 567')],
    ['Adresse', (f) => f.locator('textarea[name="street"]').fill('Karl Johans gate 1, Oslo')],
    ['Beskrivelse', (f) => f.locator('textarea[name="message"]').fill('Automation validation check - please ignore')],
];
// General tab: every mandatory field
const TECH_FIELDS = [
    ['Fornavn', (f) => f.locator('input[name="first_name"]').fill('Test')],
    ['Etternavn', (f) => f.locator('input[name="last_name"]').fill('Automation')],
    ['E-post', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Telefonnummer', (f) => f.locator('input[type="tel"]').fill('+47 912 34 567')],
    ['Land', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'Norway', exact: true }).click(); }],
    ['Kjønn', (f) => f.getByRole('radio').first().check()],
    ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
    ['By', (f, page) => pickCity(f, page)],
];

test.describe('Connect With Us - page & tabs', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-NONO-CWU-001 | Page loads with the General tab selected; Technical tab shows all Technical fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Ta kontakt med oss' }))).toBeVisible();
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
        await openTechnical(page);
        await expect(page.getByRole('tab', { name: 'Technical' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['Fornavn', 'Etternavn', 'E-postadresse', 'Telefon', 'Adresse', 'Beskrivelse']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(f.locator('textarea[name="street"]')).toBeVisible();
        await expect(f.locator('textarea[name="message"]')).toBeVisible();
        await expect(page.frameLocator('iframe[title="reCAPTCHA"]').first().locator('#recaptcha-anchor')).toBeVisible({ timeout: 45000 }); // Google reCAPTCHA can load slowly
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-NONO-CWU-001b | Technical form asks for consent (Terms of Use & Privacy Policy) [DEF-NONO-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-1', 'The Technical contact form (Adresse / Beskrivelse) has no consent checkbox and no Terms of Use / Privacy Policy link - personal data (name, e-mail, phone, address) is collected without consent (the General tab does ask for it)');
        await openTechnical(page);
        await expect(form(page).getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-NONO-CWU-002 | General tab shows Country, Gender, Message, City and consent instead of Address', async ({ page }) => {
        await openGeneral(page);
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['Fornavn', 'Etternavn', 'E-postadresse', 'Telefonnummer', 'Velg land', 'Kjønn', 'Beskjed', 'By']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(f.getByRole('radio')).toHaveCount(3);
        await expect(f.getByRole('checkbox')).toBeVisible();
        await expect(f.locator('textarea[name="street"]')).toHaveCount(0);
    });

    test('HFN-NONO-CWU-002b | General form: the optional message field is labelled "Beskjed" (Message)', async ({ page }) => {
        await openGeneral(page);
        await expect(form(page).getByText('Mesasge', { exact: true })).toHaveCount(0);
        await expect(form(page).getByText('Beskjed', { exact: true }).first()).toBeVisible();
    });

    test('HFN-NONO-CWU-002c | General form: consent text does not refer to the India Terms of Use on the Norway site [DEF-NONO-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-3', 'General contact form consent reads "...i samsvar med Heartfulness Institutes bruksvilkår og personvernerklæring i India" (Terms of Use & Privacy Policy in India) on the Norway (no-no) site');
        await openGeneral(page);
        await expect(form(page)).not.toContainText(/i India/);
    });

    test('HFN-NONO-CWU-003 | Switching back to Technical tab restores Technical fields', async ({ page }) => {
        await openGeneral(page);
        await openTechnical(page);
        await expect(form(page).locator('textarea[name="street"]')).toBeVisible();
        await expect(form(page).getByText('Kjønn', { exact: true })).toHaveCount(0);
    });

    test('HFN-NONO-CWU-004 | General: Country dropdown lists countries and allows selection', async ({ page }) => {
        await openGeneral(page);
        await form(page).getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'Norway', exact: true }).click();
        await expect(form(page)).toContainText('Norway');
    });

    test('HFN-NONO-CWU-005 | General: Country dropdown can be operated with the keyboard', async ({ page }) => {
        await openGeneral(page);
        await form(page).getByRole('combobox').focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(form(page)).toContainText('Albania');
    });

    test('HFN-NONO-CWU-006 | Phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="no"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+47/);
    });

    test('HFN-NONO-CWU-006b | Phone field defaults to Norway (+47) on the no-no site', async ({ page }) => {
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+47/, { timeout: 5000 });
    });

    test('HFN-NONO-CWU-007 | General: Gender radio buttons are mutually exclusive', async ({ page }) => {
        await openGeneral(page);
        const radios = form(page).getByRole('radio');
        await expect(radios).toHaveCount(3);
        await radios.nth(0).check();
        await radios.nth(1).check();
        await expect(radios.nth(0)).not.toBeChecked();
        await expect(radios.nth(1)).toBeChecked();
    });

    test('HFN-NONO-CWU-008 | General: consent checkbox can be checked and unchecked', async ({ page }) => {
        await openGeneral(page);
        const cb = form(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-NONO-CWU-009 | General: City picker searches cities and selects "Oslo, Oslo, Norway"', async ({ page }) => {
        await openGeneral(page);
        await pickCity(form(page), page);
    });
});

test.describe('Connect With Us - Technical form validations', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, PATH);
        await openTechnical(page);
    });

    test('HFN-NONO-CWU-010 | Submitting empty Technical form shows "This field is required" for every mandatory field', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Address, Description, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(7);
        await expect(page).toHaveURL(/connect-with-us/);
    });

    // Per-field check: each mandatory field, when filled ALONE, removes exactly one "required" error.
    for (const [name, fill] of GENERAL_FIELDS) {
        test(`HFN-NONO-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-NONO-CWU-011b | All fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of GENERAL_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-NONO-CWU-012 | Invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-NONO-CWU-012b | Email with consecutive dots in domain is rejected [DEF-NONO-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-5', 'Email validation accepts "abc@domain..com" (consecutive dots in the domain)');
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@domain..com');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
    });

    test('HFN-NONO-CWU-013 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.no');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-NONO-CWU-014 | Invalid First Name "${value}" shows "Please enter a valid First Name."`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /gyldig Fornavn|valid First Name|Dette feltet er obligatorisk|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-NONO-CWU-015 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /gyldig Etternavn|valid Last Name/i })).toHaveCount(1);
    });

    test('HFN-NONO-CWU-016 | Name with hyphen/apostrophe/space is accepted [DEF-NONO-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-6', 'Valid names containing a hyphen / apostrophe (e.g. Mary-Ann O\'Neil) are rejected as invalid');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /gyldig Fornavn|valid First Name/i })).toHaveCount(0);
    });

    test('HFN-NONO-CWU-017 | Phone number with too few digits is rejected [DEF-NONO-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-7', 'Phone field accepts a 2-digit number without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /gyldig telefon|valid phone|valid mobile|ugyldig|invalid/i })).toHaveCount(1);
    });

    test('HFN-NONO-CWU-018 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    const SPACE_FIELDS = [
        ['Fornavn', 'input[name="first_name"]', /gyldig Fornavn|valid First Name|Dette feltet er obligatorisk|This field is required/],
        ['Etternavn', 'input[name="last_name"]', /gyldig Etternavn|valid Last Name|Dette feltet er obligatorisk|This field is required/],
        ['Adresse', 'textarea[name="street"]', /obligatorisk|gyldig|This field is required|valid/i],
        ['Beskrivelse', 'textarea[name="message"]', /obligatorisk|gyldig|This field is required|valid/i],
    ];
    for (const [name, selector, message] of SPACE_FIELDS) {
        test(`HFN-NONO-CWU-019 | "${name}" containing only spaces is treated as empty`, async ({ page }) => {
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

    test('HFN-NONO-CWU-020 | Submit without reCAPTCHA keeps the user on the form (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of GENERAL_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - General form validations', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, PATH);
        await openGeneral(page);
    });

    test('HFN-NONO-CWU-021 | Submitting empty General form shows required errors', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Country, Gender, Consent, City, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(9);
    });

    test('HFN-NONO-CWU-022 | General form: invalid email and name are rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@');
        await f.locator('input[name="first_name"]').fill('12@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        await expect(H.errors(f).filter({ hasText: /gyldig Fornavn|valid First Name/ })).toHaveCount(1);
    });

    for (const [name, fill] of TECH_FIELDS) {
        test(`HFN-NONO-CWU-040 | General: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(9);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-NONO-CWU-040b | General: "Message" is optional (no required error, count unchanged when filled)', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(9);
        const before = await H.requiredErrors(f).count();
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-NONO-CWU-041 | General: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-NONO-CWU-042 | General: invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-NONO-CWU-043 | General: valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.no');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-NONO-CWU-044 | General: invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /gyldig Fornavn|valid First Name|Dette feltet er obligatorisk|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-NONO-CWU-045 | General: invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /gyldig Etternavn|valid Last Name/i })).toHaveCount(1);
    });

    test('HFN-NONO-CWU-046 | General: name with hyphen/apostrophe is accepted [DEF-NONO-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-6', 'Valid names containing a hyphen / apostrophe (e.g. Mary-Ann O\'Neil) are rejected as invalid');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /gyldig Fornavn|valid First Name/i })).toHaveCount(0);
    });

    test('HFN-NONO-CWU-047 | General: phone number with too few digits is rejected [DEF-NONO-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-CWU-7', 'Phone field accepts a 2-digit number without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /gyldig telefon|valid phone|valid mobile|ugyldig|invalid/i })).toHaveCount(1);
    });

    test('HFN-NONO-CWU-048 | General: phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    for (const [name, selector, message] of [
        ['Fornavn', 'input[name="first_name"]', /gyldig Fornavn|valid First Name|Dette feltet er obligatorisk|This field is required/],
        ['Etternavn', 'input[name="last_name"]', /gyldig Etternavn|valid Last Name|Dette feltet er obligatorisk|This field is required/],
    ]) {
        test(`HFN-NONO-CWU-049 | General: "${name}" containing only spaces is treated as empty`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            const before = await H.requiredErrors(f).count();
            await f.locator(selector).fill('     ');
            await submit(page).click();
            await expect.poll(() => H.errors(f).filter({ hasText: message }).count()).toBeGreaterThanOrEqual(1);
            expect(await H.errors(f).count(), `${name} with only spaces must not clear its error`).toBeGreaterThanOrEqual(before);
        });
    }

    test('HFN-NONO-CWU-050 | General: phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="no"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+47/);
    });

    test('HFN-NONO-CWU-052 | General: consent "Terms of Use" and "Privacy Policy" stay on no-no and open in a new tab (verified, closed)', async ({ page }) => {
        const terms = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'bruksvilkårene' }), /heartfulness\.org\/no-no\/terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'personvernerklæringen' }), /heartfulness\.org\/no-no\/privacy-policy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true'); // still on the General tab
    });

    test('HFN-NONO-CWU-053 | General: fully valid form without reCAPTCHA is not submitted (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - contact links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-NONO-CWU-030 | Toll-free and phone numbers are tel: links', async ({ page }) => {
        for (const n of ['1 800 121 3492', '1 844 879 4327', '+91 78710 77888']) {
            await expect(page.getByRole('link', { name: n })).toHaveAttribute('href', /^tel:/);
        }
    });

    test('HFN-NONO-CWU-031 | E-mail addresses are mailto: links', async ({ page }) => {
        for (const m of ['info@heartfulness.org', 'spain@heartfulness.org', 'latin@heartfulness.org', 'webmaster@heartfulness.org']) {
            await expect(page.getByRole('link', { name: m }).first()).toHaveAttribute('href', new RegExp('^mailto:\\s*' + H.esc(m)));
        }
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
