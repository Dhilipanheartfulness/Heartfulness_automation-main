// HFN ke | About > Connect With Us: General + Technical contact forms, field validations, contact links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// ke specifics (verified on the live page, 30-Nov-2026):
//   * General (selected): First Name* / Last Name* / Email address* / Phone Number* (India +91 default) / Address* (textarea street) /
//     Comments* (textarea message) / consent checkbox* ("...India Terms of Use & Privacy Policy") / reCAPTCHA / SUBMIT.
//     Empty submit = 8 "This field is required".
//   * Technical: First / Last / Email / Phone / Select Country* / Gender* (Male, Female, Others) / Message (optional) /
//     consent checkbox* / reCAPTCHA. No City picker (no-en has one). Empty submit = 8 "This field is required".
// NOTE: forms are protected by reCAPTCHA, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ke | 06 Connect With Us - General & Technical forms, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', '   ', 'Test123', 'Test@QA'];
const NO_SUCCESS = /thank you|submitted successfully/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).getByRole('button', { name: 'SUBMIT' });
const openTechnical = async (page) => {
    const tab = page.getByRole('tab', { name: 'Technical' });
    await expect(async () => {
        await tab.click({ timeout: 10000 });
        await expect(form(page).getByRole('radio').first()).toBeVisible({ timeout: 5000 });
    }, 'Technical tab should open').toPass({ timeout: 45000 });
};

// mandatory fields + reCAPTCHA on an empty submit (both tabs)
const GENERAL_REQUIRED = 8;
const TECH_REQUIRED = 8;

// General tab: every mandatory field
const GENERAL_FIELDS = [
    ['First Name', (f) => f.locator('input[name="first_name"]').fill('Test')],
    ['Last Name', (f) => f.locator('input[name="last_name"]').fill('Automation')],
    ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+254 712 345 678')],
    ['Address', (f) => f.locator('textarea[name="street"]').fill('Kenyatta Avenue 1, Nairobi')],
    ['Comments', (f) => f.locator('textarea[name="message"]').fill('Automation validation check - please ignore')],
    ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
];
// Technical tab: every mandatory field
const TECH_FIELDS = [
    ['First Name', (f) => f.locator('input[name="first_name"]').fill('Test')],
    ['Last Name', (f) => f.locator('input[name="last_name"]').fill('Automation')],
    ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+254 712 345 678')],
    ['Country', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'Kenya', exact: true }).click(); }],
    ['Gender', (f) => f.getByRole('radio').first().check()],
    ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
];

test.describe('Connect With Us - page & tabs', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-KE-CWU-001 | Page loads with General tab selected and all General fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Connect with us' }))).toBeVisible();
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['First Name', 'Last Name', 'Email address', 'Phone Number', 'Address', 'Comments']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(f.locator('textarea[name="street"]')).toBeVisible();
        await expect(f.locator('textarea[name="message"]')).toBeVisible();
        await expect(page.frameLocator('iframe[title="reCAPTCHA"]').first().locator('#recaptcha-anchor')).toBeVisible({ timeout: 45000 }); // Google reCAPTCHA can load slowly
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-KE-CWU-001b | General form asks for consent (checkbox with Terms of Use & Privacy Policy)', async ({ page }) => {
        const cb = form(page).getByRole('checkbox');
        await expect(cb).toBeVisible();
        await expect(form(page)).toContainText(/I consent to the processing of my data/);
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-KE-CWU-002 | Technical tab shows Country, Gender, Message and consent instead of Address', async ({ page }) => {
        await openTechnical(page);
        await expect(page.getByRole('tab', { name: 'Technical' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['First Name', 'Last Name', 'Email address', 'Phone Number', 'Select Country', 'Gender', 'Message']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        for (const g of ['Male', 'Female', 'Others']) await expect(f.getByText(g, { exact: true })).toBeVisible();
        await expect(f.getByRole('checkbox')).toBeVisible();
        await expect(f.locator('textarea[name="street"]')).toHaveCount(0);
    });

    test('HFN-KE-CWU-002b | Technical form: the message field label is spelled correctly ("Message")', async ({ page }) => {
        await openTechnical(page);
        await expect(form(page).getByText('Mesasge', { exact: true })).toHaveCount(0);
        await expect(form(page).getByText('Message', { exact: true }).first()).toBeVisible();
    });

    test('HFN-KE-CWU-002c | General form: consent text does not refer to the India Terms of Use on the Kenya site [DEF-KE-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-3', 'Consent on the ke Contact (General + Technical) and Volunteer forms reads "...in accordance with Heartfulness Institute\'s India Terms of Use & Privacy Policy" on the Kenya site');
        await expect(form(page)).not.toContainText(/India Terms of Use/);
    });

    test('HFN-KE-CWU-002d | Technical form: consent text does not refer to the India Terms of Use on the Kenya site [DEF-KE-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-3', 'Consent on the ke Contact (General + Technical) and Volunteer forms reads "...in accordance with Heartfulness Institute\'s India Terms of Use & Privacy Policy" on the Kenya site');
        await openTechnical(page);
        await expect(form(page)).not.toContainText(/India Terms of Use/);
    });

    test('HFN-KE-CWU-003 | Switching back to General tab restores General fields', async ({ page }) => {
        await openTechnical(page);
        await page.getByRole('tab', { name: 'General' }).click();
        await expect(form(page).locator('textarea[name="street"]')).toBeVisible();
        await expect(form(page).getByText('Gender', { exact: true })).toHaveCount(0);
    });

    test('HFN-KE-CWU-004 | Technical: Country dropdown lists countries and allows selection', async ({ page }) => {
        await openTechnical(page);
        await form(page).getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'Kenya', exact: true }).click();
        await expect(form(page)).toContainText('Kenya');
    });

    test('HFN-KE-CWU-005 | Technical: Country dropdown can be operated with the keyboard', async ({ page }) => {
        await openTechnical(page);
        await form(page).getByRole('combobox').focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(form(page)).toContainText('Albania');
    });

    test('HFN-KE-CWU-006 | Phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="ke"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+254/);
    });

    test('HFN-KE-CWU-006b | Phone field defaults to Kenya (+254) on the ke site [DEF-KE-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-4', 'Phone Number on the ke Contact and Volunteer forms defaults to India (+91) instead of Kenya (+254)');
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+254/, { timeout: 5000 });
    });

    test('HFN-KE-CWU-007 | Technical: Gender radio buttons are mutually exclusive', async ({ page }) => {
        await openTechnical(page);
        const radios = form(page).getByRole('radio');
        await expect(radios).toHaveCount(3);
        await radios.nth(0).check();
        await radios.nth(1).check();
        await expect(radios.nth(0)).not.toBeChecked();
        await expect(radios.nth(1)).toBeChecked();
    });

    test('HFN-KE-CWU-008 | Technical: consent checkbox can be checked and unchecked', async ({ page }) => {
        await openTechnical(page);
        const cb = form(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

});

test.describe('Connect With Us - General form validations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-KE-CWU-010 | Submitting empty General form shows "This field is required" for every mandatory field', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Address, Comments, consent, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(GENERAL_REQUIRED);
        await expect(page).toHaveURL(/connect-with-us/);
    });

    // Per-field check: each mandatory field, when filled ALONE, removes exactly one "required" error.
    for (const [name, fill] of GENERAL_FIELDS) {
        test(`HFN-KE-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(GENERAL_REQUIRED);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-KE-CWU-011b | All fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of GENERAL_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-KE-CWU-012 | Invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-KE-CWU-012b | Email with consecutive dots in domain is rejected [DEF-KE-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-5', 'Email validation accepts "abc@domain..com" (consecutive dots in the domain)');
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@domain..com');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
    });

    test('HFN-KE-CWU-013 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.no');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-KE-CWU-014 | Invalid First Name "${value}" shows "Please enter a valid First Name."`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid First Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-KE-CWU-015 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid Last Name/i })).toHaveCount(1);
    });

    test('HFN-KE-CWU-016 | Name with hyphen/apostrophe/space is accepted [DEF-KE-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-6', 'Valid names containing a hyphen / apostrophe (e.g. Mary-Ann O\'Neil) are rejected as invalid');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid First Name/i })).toHaveCount(0);
    });

    test('HFN-KE-CWU-017 | Phone number with too few digits is rejected [DEF-KE-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-7', 'Phone field accepts a 2-digit number without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|invalid/i })).toHaveCount(1);
    });

    test('HFN-KE-CWU-018 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    const SPACE_FIELDS = [
        ['First Name', 'input[name="first_name"]', /valid First Name|This field is required/],
        ['Last Name', 'input[name="last_name"]', /valid Last Name|This field is required/],
        ['Address', 'textarea[name="street"]', /This field is required|valid/i],
        ['Comments', 'textarea[name="message"]', /This field is required|valid/i],
    ];
    for (const [name, selector, message] of SPACE_FIELDS) {
        test(`HFN-KE-CWU-019 | "${name}" containing only spaces is treated as empty`, async ({ page }) => {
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

    test('HFN-KE-CWU-020 | Submit without reCAPTCHA keeps the user on the form (no success message)', async ({ page }) => {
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

    test('HFN-KE-CWU-021 | Submitting empty Technical form shows required errors', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Country, Gender, Consent, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(TECH_REQUIRED);
    });

    test('HFN-KE-CWU-022 | Technical form: invalid email and name are rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@');
        await f.locator('input[name="first_name"]').fill('12@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        await expect(H.errors(f).filter({ hasText: /valid First Name/ })).toHaveCount(1);
    });

    for (const [name, fill] of TECH_FIELDS) {
        test(`HFN-KE-CWU-040 | Technical: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(TECH_REQUIRED);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-KE-CWU-040b | Technical: "Message" is optional (no required error, count unchanged when filled)', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(TECH_REQUIRED);
        const before = await H.requiredErrors(f).count();
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-KE-CWU-041 | Technical: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-KE-CWU-042 | Technical: invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-KE-CWU-043 | Technical: valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.no');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-KE-CWU-044 | Technical: invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid First Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-KE-CWU-045 | Technical: invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid Last Name/i })).toHaveCount(1);
    });

    test('HFN-KE-CWU-046 | Technical: name with hyphen/apostrophe is accepted [DEF-KE-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-6', 'Valid names containing a hyphen / apostrophe (e.g. Mary-Ann O\'Neil) are rejected as invalid');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid First Name/i })).toHaveCount(0);
    });

    test('HFN-KE-CWU-047 | Technical: phone number with too few digits is rejected [DEF-KE-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-7', 'Phone field accepts a 2-digit number without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|invalid/i })).toHaveCount(1);
    });

    test('HFN-KE-CWU-048 | Technical: phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    for (const [name, selector, message] of [
        ['First Name', 'input[name="first_name"]', /valid First Name|This field is required/],
        ['Last Name', 'input[name="last_name"]', /valid Last Name|This field is required/],
    ]) {
        test(`HFN-KE-CWU-049 | Technical: "${name}" containing only spaces is treated as empty`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            const before = await H.requiredErrors(f).count();
            await f.locator(selector).fill('     ');
            await submit(page).click();
            await expect.poll(() => H.errors(f).filter({ hasText: message }).count()).toBeGreaterThanOrEqual(1);
            expect(await H.errors(f).count(), `${name} with only spaces must not clear its error`).toBeGreaterThanOrEqual(before);
        });
    }

    test('HFN-KE-CWU-050 | Technical: phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="ke"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+254/);
    });

    test('HFN-KE-CWU-052 | Technical: consent "Terms of Use" and "Privacy Policy" open in a new tab and load (verified, closed)', async ({ page }) => {
        const terms = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Terms of Use' }), /heartfulness\.org\/[a-z-]+\/terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Privacy Policy' }), /heartfulness\.org\/[a-z-]+\/privacy-policy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
        await expect(page.getByRole('tab', { name: 'Technical' })).toHaveAttribute('aria-selected', 'true'); // still on the Technical tab
    });

    test('HFN-KE-CWU-052b | Consent "Terms of Use" / "Privacy Policy" links point to the ke pages (General + Technical) [DEF-KE-CWU-10]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-10', 'Consent "Terms of Use" and "Privacy Policy" on every ke form (Contact General + Technical, Volunteer) open the India pages /in-en/terms and /in-en/privacy-policy - the ke pages /ke/terms/ and /ke/privacy-policy/ exist');
        const hrefs = async () => form(page).locator('a').filter({ hasText: /Terms of Use|Privacy Policy/ }).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        const technical = await hrefs();
        await page.getByRole('tab', { name: 'General' }).click();
        const general = await hrefs();
        test.info().annotations.push({ type: 'note', description: `consent links - Technical: ${technical.join(', ')} | General: ${general.join(', ')}` });
        for (const h of [...technical, ...general]) expect(h, 'consent link should stay on /ke/').toMatch(/\/ke\/(terms|privacy-policy)/);
    });

    test('HFN-KE-CWU-053 | Technical: fully valid form without reCAPTCHA is not submitted (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - contact links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    // ke shows ONE Kenya phone number and ONE e-mail address (no-en lists the India/US toll-free numbers and regional e-mails)
    const phoneLink = (page) => page.locator('main a[href^="tel:"]').filter({ hasText: /\+254/ }).first();

    test('HFN-KE-CWU-030 | Kenya phone number (+254) is shown as a tel: link', async ({ page }) => {
        await expect(phoneLink(page)).toBeVisible();
        await expect(phoneLink(page)).toHaveAttribute('href', /^tel:\+254\d{9}$/);
    });

    test('HFN-KE-CWU-030b | The phone link dials the number it shows [DEF-KE-CWU-8]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-8', 'Connect with us: the phone link shows "+254737130929" but its tel: link dials +254756163531 - a visitor who taps it calls a different number');
        const shown = (await phoneLink(page).innerText()).replace(/\D/g, '');
        const dialled = (await phoneLink(page).getAttribute('href')).replace(/\D/g, '');
        test.info().annotations.push({ type: 'note', description: `shown ${shown} / dials ${dialled}` });
        expect(dialled, 'tel: number should equal the number shown').toBe(shown);
    });

    test('HFN-KE-CWU-031 | info@heartfulness.org is a mailto: link', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'info@heartfulness.org' }).first()).toHaveAttribute('href', /^mailto:/);
    });

    test('HFN-KE-CWU-031b | "info@heartfulness.org" opens a mail to info@heartfulness.org [DEF-KE-CWU-9]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-9', 'Connect with us: the link text "info@heartfulness.org" opens a mail to a personal volunteer address (mailto: ...@volunteer.heartfulness.org) instead of info@heartfulness.org');
        await expect(page.getByRole('link', { name: 'info@heartfulness.org' }).first()).toHaveAttribute('href', /^mailto:\s*info@heartfulness\.org$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
