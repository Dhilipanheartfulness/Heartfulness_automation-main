// HFN in-en | About > Connect With Us: General + Technical contact forms, field validations, contact links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 06 Connect With Us - General & Technical forms, validations, contacts');

// NOTE: forms are protected by reCAPTCHA, so a real (positive) submission is a MANUAL test case.
//       The suite never submits a valid form against production.


const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', '   ', 'Test123', 'Test@QA'];

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).getByRole('button', { name: 'SUBMIT' });

test.describe('Connect With Us - page & tabs', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-CWU-001 | Page loads with General tab selected and all General fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Connect with us' }))).toBeVisible();
        await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['First Name', 'Last Name', 'Email address', 'Phone Number', 'Select Country', 'Gender', 'Message']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        for (const g of ['Male', 'Female', 'Others']) await expect(f.getByText(g, { exact: true })).toBeVisible();
        await expect(f.getByRole('checkbox')).toBeVisible();
        await expect(page.frameLocator('iframe[title="reCAPTCHA"]').first().locator('#recaptcha-anchor')).toBeVisible({ timeout: 45000 }); // Google reCAPTCHA can load slowly
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-CWU-002 | Technical tab shows Address and Comments instead of Country/Gender', async ({ page }) => {
        await page.getByRole('tab', { name: 'Technical' }).click();
        await expect(page.getByRole('tab', { name: 'Technical' })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const label of ['First Name', 'Last Name', 'Email address', 'Phone Number', 'Address', 'Comments']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(f.locator('textarea[name="street"]')).toBeVisible();
        await expect(f.getByText('Gender', { exact: true })).toHaveCount(0);
    });

    test('HFN-CWU-003 | Switching back to General tab restores General fields', async ({ page }) => {
        await page.getByRole('tab', { name: 'Technical' }).click();
        await page.getByRole('tab', { name: 'General' }).click();
        await expect(form(page).getByText('Gender', { exact: true })).toBeVisible();
    });

    test('HFN-CWU-004 | Country dropdown lists countries and allows selection', async ({ page }) => {
        const combo = form(page).getByRole('combobox');
        await combo.click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'India', exact: true }).click();
        await expect(form(page)).toContainText('India');
    });

    test('HFN-CWU-005 | Country dropdown can be operated with the keyboard', async ({ page }) => {
        const combo = form(page).getByRole('combobox');
        await combo.focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(form(page)).toContainText('Albania');
    });

    test('HFN-CWU-006 | Phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="us"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+1/);
    });

    test('HFN-CWU-007 | Gender radio buttons are mutually exclusive', async ({ page }) => {
        const f = form(page);
        const radios = f.getByRole('radio');
        await expect(radios).toHaveCount(3);
        await radios.nth(0).check();
        await radios.nth(1).check();
        await expect(radios.nth(0)).not.toBeChecked();
        await expect(radios.nth(1)).toBeChecked();
    });

    test('HFN-CWU-008 | Consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = form(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });
});

test.describe('Connect With Us - General form validations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-CWU-010 | Submitting empty General form shows "This field is required" for every mandatory field', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Country, Gender, Message, Consent
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(7);
        await expect(page).toHaveURL(/connect-with-us/);
    });

    // Per-field check: each mandatory field, when filled ALONE, removes exactly one "required" error.
    const FIELD_FILLERS = [
        ['First Name', (f) => f.locator('input[name="first_name"]').fill('Test')],
        ['Last Name', (f) => f.locator('input[name="last_name"]').fill('Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+91 98765 43210')],
        ['Country', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'India', exact: true }).click(); }],
        ['Gender', (f) => f.getByRole('radio').first().check()],
        ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
    ];
    for (const [name, fill] of FIELD_FILLERS) {
        test(`HFN-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-CWU-011c | General "Message" is optional (no required error, count unchanged when filled) [OBS-01]', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
        const before = await H.requiredErrors(f).count();
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-CWU-011b | All fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FIELD_FILLERS) await fill(f, page);
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-CWU-012 | Invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-CWU-012b | Email with consecutive dots in domain is rejected [DEF-010]', async ({ page }) => {
        H.knownDefect(test, 'DEF-010', 'Email validation accepts "abc@domain..com"');
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@domain..com');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
    });

    test('HFN-CWU-013 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-CWU-014 | Invalid First Name "${value}" shows "Please enter a valid First Name."`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid First Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-CWU-015 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid Last Name/i })).toHaveCount(1);
    });

    test('HFN-CWU-016 | Name with hyphen/apostrophe/space is accepted [DEF-011]', async ({ page }) => {
        H.knownDefect(test, 'DEF-011', 'Valid names containing hyphen/apostrophe (e.g. Mary-Ann O\'Neil) are rejected');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid First Name/i })).toHaveCount(0);
    });

    test('HFN-CWU-017 | Phone number with too few digits is rejected [DEF-009]', async ({ page }) => {
        H.knownDefect(test, 'DEF-009', 'Phone field accepts 2-digit numbers without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|invalid/i })).toHaveCount(1);
    });

    test('HFN-CWU-018 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-CWU-019 | Mandatory text fields containing only spaces are treated as empty', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('     ');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid Last Name|This field is required/ }).first()).toBeVisible();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
    });

    test('HFN-CWU-020 | Submit without reCAPTCHA keeps the user on the form (no success message)', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="first_name"]').fill('Test');
        await f.locator('input[name="last_name"]').fill('Automation');
        await f.locator('input[name="email"]').fill('qa.automation@example.com');
        await f.locator('input[type="tel"]').fill('+91 98765 43210');
        await f.getByRole('combobox').click();
        await page.getByRole('option', { name: 'India', exact: true }).click();
        await f.getByRole('radio').first().check();
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await f.getByRole('checkbox').check();
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(/thank you|submitted successfully/i)).toHaveCount(0);
    });
});

test.describe('Connect With Us - Technical form validations', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, PATH);
        await page.getByRole('tab', { name: 'Technical' }).click();
    });

    test('HFN-CWU-021 | Submitting empty Technical form shows required errors', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Address, Comments, Consent
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(6);
    });

    test('HFN-CWU-022 | Technical form: invalid email and name are rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@');
        await f.locator('input[name="first_name"]').fill('12@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        await expect(H.errors(f).filter({ hasText: /valid First Name/ })).toHaveCount(1);
    });

    test('HFN-CWU-023 | Technical form: errors clear as Address and Comments are filled', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        const before = await H.requiredErrors(f).count();
        await f.locator('textarea[name="street"]').fill('Kanha Shanti Vanam, Hyderabad');
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before - 2);
    });

    // ---- Every Technical field, one at a time (mirror of the General-tab checks) ----
    const TECH_FIELDS = [
        ['First Name', (f) => f.locator('input[name="first_name"]').fill('Test')],
        ['Last Name', (f) => f.locator('input[name="last_name"]').fill('Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+91 98765 43210')],
        ['Address', (f) => f.locator('textarea[name="street"]').fill('Kanha Shanti Vanam, Hyderabad')],
        ['Comments', (f) => f.locator('textarea[name="message"]').fill('Automation validation check - please ignore')],
        ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
    ];
    for (const [name, fill] of TECH_FIELDS) {
        test(`HFN-CWU-040 | Technical: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-CWU-041 | Technical: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-CWU-042 | Technical: invalid email "${value}" shows "Please enter a valid email id"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-CWU-043 | Technical: valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-CWU-044 | Technical: invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid First Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-CWU-045 | Technical: invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid Last Name/i })).toHaveCount(1);
    });

    test('HFN-CWU-046 | Technical: name with hyphen/apostrophe is accepted [DEF-011]', async ({ page }) => {
        H.knownDefect(test, 'DEF-011', 'Valid names containing hyphen/apostrophe (e.g. Mary-Ann O\'Neil) are rejected');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid First Name/i })).toHaveCount(0);
    });

    test('HFN-CWU-047 | Technical: phone number with too few digits is rejected [DEF-009]', async ({ page }) => {
        H.knownDefect(test, 'DEF-009', 'Phone field accepts 2-digit numbers without any validation error');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|invalid/i })).toHaveCount(1);
    });

    test('HFN-CWU-048 | Technical: phone field ignores alphabetic characters', async ({ page }) => {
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
        test(`HFN-CWU-049 | Technical: "${name}" containing only spaces is treated as empty`, async ({ page }) => {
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

    test('HFN-CWU-050 | Technical: phone country-code picker opens and changes dial code', async ({ page }) => {
        const flag = form(page).locator('.flag-dropdown, .selected-flag').first();
        await flag.click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="us"]').first().click();
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+1/);
    });

    test('HFN-CWU-051 | Technical: consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = form(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-CWU-052 | Technical: consent "Terms of Use" and "Privacy Policy" open in a new tab (verified, closed)', async ({ page }) => {
        const terms = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Terms of Use' }), /heartfulness\.org\/(in|in-en)\/terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Privacy Policy' }), /heartfulness\.org\/(in|in-en)\/privacy-policy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
        await expect(page.getByRole('tab', { name: 'Technical' })).toHaveAttribute('aria-selected', 'true'); // still on the Technical tab
    });

    test('HFN-CWU-053 | Technical: fully valid form without reCAPTCHA is not submitted (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect(page).toHaveURL(/connect-with-us/);
        await expect(page.getByText(/thank you|submitted successfully/i)).toHaveCount(0);
    });
});

test.describe('Connect With Us - contact links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-CWU-030 | Toll-free and phone numbers are tel: links', async ({ page }) => {
        for (const n of ['1 800 121 3492', '1 844 879 4327', '+91 78710 77888']) {
            await expect(page.getByRole('link', { name: n })).toHaveAttribute('href', /^tel:/);
        }
    });

    test('HFN-CWU-031 | E-mail addresses are mailto: links', async ({ page }) => {
        for (const m of ['info@heartfulness.org', 'spain@heartfulness.org', 'latin@heartfulness.org']) {
            await expect(page.getByRole('link', { name: m })).toHaveAttribute('href', new RegExp('^mailto:\\s*' + H.esc(m)));
        }
    });

    for (const [n, num] of [['+91 63033 77899', '916303377899'], ['+91 76800 34926', '917680034926'], ['+1 470-260-9617', '14702609617']]) {
        test(`HFN-CWU-032 | WhatsApp ${n} opens wa.me (new tab)`, async ({ page }) => {
            await H.verifyNewTab(page, page.getByRole('link', { name: n }), new RegExp(`(wa\\.me|api\\.whatsapp\\.com).*${num}`));
        });
    }

    test('HFN-CWU-033 | Consent "Terms of Use" link stays on in-en locale [DEF-004]', async ({ page }) => {
        H.knownDefect(test, 'DEF-004', 'Terms of Use / Privacy links in forms point to /in/ instead of /in-en/');
        await expect(form(page).getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', /\/in-en\/terms/);
    });

    test('HFN-CWU-034 | Consent "Terms of Use" and "Privacy Policy" open in a new tab', async ({ page }) => {
        await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Terms of Use' }), /heartfulness\.org\/(in|in-en)\/terms/);
        await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Privacy Policy' }), /heartfulness\.org\/(in|in-en)\/privacy-policy/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
