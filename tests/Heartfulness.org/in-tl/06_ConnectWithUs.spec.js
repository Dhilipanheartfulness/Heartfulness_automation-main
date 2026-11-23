// HFN in-tl | పరిచయం > మాతో కనెక్ట్ అవ్వండి (Connect With Us): జనరల్ + సాంకేతిక contact forms, field validations, contact links
// Mirrors the in-en suite tests/Heartfulness.org/in-en/06_ConnectWithUs.spec.js (scenario HFN-CWU-xxx -> HFN-TL-CWU-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// in-tl specifics (verified on the live page):
//  * CRASH [DEF-TL-CWU-10]: clicking the "సాంకేతిక" (Technical) tab replaces the page with "Something went wrong! Cannot read
//    properties of null (reading 'map')" - the Country/Gender form cannot be reached on in-tl. Every scenario that needs that
//    form reports DEF-TL-CWU-10 (detected live by showForm), and runs normally again once the site is fixed.
//  * Validation messages are in ENGLISH ("This field is required", "Please enter a valid పేరు.") [DEF-TL-CWU-11].
//  * The tab contents are SWAPPED compared to in-en [DEF-TL-CWU-1]: "జనరల్" (General) shows the Address/Comments
//    form and "సాంకేతిక" (Technical) shows the Country/Gender form. The validation scenarios therefore locate a form by its
//    FIELDS (generalForm = Country/Gender form, technicalForm = Address/Comments form), whichever tab it is under.
//  * The Address/Comments form has no consent checkbox / Terms & Privacy links [DEF-TL-CWU-2].
//  * The Country/Gender form (Message, newsletter checkbox) cannot be inspected on in-tl while DEF-TL-CWU-10 exists.
//  * The "WhatsApp Communication Numbers" block of in-en does not exist on in-tl (HFN-CWU-032 not mirrored).
// NOTE: forms are protected by reCAPTCHA, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-tl | 06 Connect With Us - General & Technical forms, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', '   ', 'Test123', 'Test@QA'];

// Validation messages read from the live in-tl page: English text with the Telugu field name (\s+ tolerates double spaces).
const MSG_FIRST_NAME = /Please\s+enter\s+a\s+valid\s+పేరు/; // "Please enter a valid పేరు." (first name)
const MSG_LAST_NAME = /Please\s+enter\s+a\s+valid\s+ఇంటిపేరు/; // "Please enter a valid ఇంటిపేరు." (last name)
const NO_SUCCESS = /thank you|submitted successfully|ధన్యవాదాలు|విజయవంతంగా/i;
const CRASH = 'DEF-TL-CWU-10';
const CRASH_TEXT = 'Clicking the "సాంకేతిక" (Technical) tab crashes the page: "Something went wrong! Cannot read properties of null (reading \'map\')" - the Country/Gender form cannot be reached on in-tl';

/** The Technical tab crashes the in-tl page [DEF-TL-CWU-10]: report the known defect (and stop) when the crash screen shows. */
async function failOnCrash(page) {
    if (await page.getByText('Something went wrong!').isVisible().catch(() => false)) {
        H.knownDefect(test, CRASH, CRASH_TEXT);
        throw new Error(`${CRASH}: ${CRASH_TEXT}`);
    }
}

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
// The button's accessible name is aria-label="Submit"; the visible text is "సమర్పించు".
const submit = (page) => form(page).locator('button[type="submit"]').filter({ hasText: H.L.submit });
const consent = (f) => f.getByRole('checkbox').first(); // Country/Gender form: [consent, newsletter]
const newsletter = (f) => f.getByRole('checkbox').nth(1);
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();

/** Show the in-en "General" form (Country / Gender) or the "Technical" form (Address / Comments), whichever tab holds it. */
async function showForm(page, kind) {
    const marker = form(page).locator(kind === 'general' ? 'button[role="combobox"]' : 'textarea[name="street"]').first();
    // in-tl: the Address/Comments form is under the default జనరల్ tab (DEF-TL-CWU-1) and clicking సాంకేతిక crashes the page
    // (DEF-TL-CWU-10), so the General tab is always tried first.
    const tabs = [H.L.general, H.L.technical];
    // The tabs ignore clicks until the page has hydrated and the form can render late on a busy PC:
    // keep switching tabs for up to 90 s before giving up.
    const until = Date.now() + 90000;
    while (Date.now() < until) {
        for (const name of tabs) {
            await page.getByRole('tab', { name, exact: true }).click({ timeout: 10000 }).catch(() => {});
            await failOnCrash(page);
            if (await marker.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)) return form(page);
        }
    }
    throw new Error(`Connect With Us: no tab shows the ${kind} form`);
}

/** Fill the optional Message field when the form has one. */
async function fillMessageIfPresent(f) {
    const msg = f.locator('textarea[name="message"]').filter({ visible: true });
    if (await msg.count()) await msg.first().fill('Automation validation check - please ignore');
}

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Connect With Us - page & tabs', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-TL-CWU-001 | Page loads with జనరల్ tab selected and all General fields (Country, Gender, Message, consent) [DEF-TL-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-1', 'జనరల్/సాంకేతిక tab contents are swapped: జనరల్ shows Address/Comments, సాంకేతిక shows Country/Gender');
        await expect(H.visible(page.getByRole('heading', { name: 'మాతో కనెక్ట్ అవ్వండి' }))).toBeVisible();
        await expect(page.getByRole('tab', { name: H.L.general, exact: true })).toHaveAttribute('aria-selected', 'true');
        await expect(submit(page)).toBeVisible();
        const f = form(page);
        // Country / Gender fields are checked by their controls (their Telugu labels cannot be read: DEF-TL-CWU-10 crash)
        await expect(f.getByRole('combobox').first()).toBeVisible({ timeout: 5000 });
        await expect(f.getByRole('radio')).toHaveCount(3);
        await expect(consent(f)).toBeVisible();
        await expect(f.locator('textarea[name="message"]')).toBeVisible();
    });

    test('HFN-TL-CWU-001c | Validation messages are shown in Telugu [DEF-TL-CWU-11]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-11', 'Form validation messages on in-tl are in English ("This field is required", "Please enter a valid email id", "Please enter a valid పేరు.") - in-hi / in-mr show them translated');
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThan(0);
        const texts = await H.errors(f).allInnerTexts();
        expect(texts.filter((t) => !/[\u0C00-\u0C7F]/.test(t)), 'messages without any Telugu text').toEqual([]);
    });

    test('HFN-TL-CWU-002 | సాంకేతిక tab shows Address and Comments instead of Country/Gender [DEF-TL-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-1', 'జనరల్/సాంకేతిక tab contents are swapped: సాంకేతిక shows Country/Gender instead of Address/Comments');
        await page.getByRole('tab', { name: H.L.technical, exact: true }).click();
        await page.waitForTimeout(2000);
        await failOnCrash(page);
        await expect(page.getByRole('tab', { name: H.L.technical, exact: true })).toHaveAttribute('aria-selected', 'true');
        const f = form(page);
        for (const l of ['పేరు', 'ఇంటిపేరు', 'ఇమెయిల్ చిరునామా', 'ఫోన్', 'చిరునామా', 'వివరణ']) await expect(label(f, l)).toBeVisible({ timeout: 5000 });
        await expect(f.locator('textarea[name="street"]')).toBeVisible();
        await expect(f.getByRole('radio')).toHaveCount(0); // no Gender radios
    });

    test('HFN-TL-CWU-003 | Switching back to జనరల్ tab restores General fields (Gender) [DEF-TL-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-1', 'జనరల్/సాంకేతిక tab contents are swapped: జనరల్ has no Gender field');
        await page.getByRole('tab', { name: H.L.technical, exact: true }).click();
        await page.waitForTimeout(2000);
        await failOnCrash(page);
        await page.getByRole('tab', { name: H.L.general, exact: true }).click();
        await expect(page.getByRole('tab', { name: H.L.general, exact: true })).toHaveAttribute('aria-selected', 'true');
        await expect(form(page).getByRole('radio')).toHaveCount(3, { timeout: 5000 }); // Gender radios
    });

    test('HFN-TL-CWU-004 | Country dropdown lists countries and allows selection', async ({ page }) => {
        const f = await showForm(page, 'general');
        await f.getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'India', exact: true }).click();
        await expect(f.getByRole('combobox')).toContainText('India');
    });

    test('HFN-TL-CWU-005 | Country dropdown can be operated with the keyboard', async ({ page }) => {
        const f = await showForm(page, 'general');
        await f.getByRole('combobox').focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(f.getByRole('combobox')).toContainText('Albania');
    });

    test('HFN-TL-CWU-006 | Phone country-code picker opens and changes dial code (default +1 -> India +91)', async ({ page }) => {
        const f = await showForm(page, 'general');
        await f.locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="in"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+91/);
    });

    test('HFN-TL-CWU-007 | Gender radio buttons are mutually exclusive', async ({ page }) => {
        const f = await showForm(page, 'general');
        const radios = f.getByRole('radio');
        await expect(radios).toHaveCount(3);
        await radios.nth(0).check();
        await radios.nth(1).check();
        await expect(radios.nth(0)).not.toBeChecked();
        await expect(radios.nth(1)).toBeChecked();
    });

    test('HFN-TL-CWU-008 | Consent checkbox can be checked and unchecked', async ({ page }) => {
        const f = await showForm(page, 'general');
        const cb = consent(f);
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });
});

test.describe('Connect With Us - General (Country/Gender) form validations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await showForm(page, 'general'); });

    test('HFN-TL-CWU-010 | Submitting empty General form shows "This field is required" for every mandatory field', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Country, Gender, Consent, Newsletter, reCAPTCHA
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(7);
        await expect(page).toHaveURL(/\/in-tl\/connect-with-us/);
    });

    // Per-field check: each mandatory field, when filled ALONE, removes exactly one "required" error.
    const FIELD_FILLERS = [
        ['First Name', (f) => f.locator('input[name="first_name"]').fill('Test')],
        ['Last Name', (f) => f.locator('input[name="last_name"]').fill('Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+91 98765 43210')],
        ['Country', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'India', exact: true }).click(); }],
        ['Gender', (f) => f.getByRole('radio').first().check()],
        ['Consent checkbox', (f) => consent(f).check()],
        ['Newsletter checkbox', (f) => newsletter(f).check()],
    ];
    for (const [name, fill] of FIELD_FILLERS) {
        test(`HFN-TL-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-TL-CWU-011c | General "Message" (వివరణ) field exists and is optional', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
        const before = await H.requiredErrors(f).count();
        const msg = f.locator('textarea[name="message"]');
        await expect(msg).toBeVisible({ timeout: 5000 });
        await msg.fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-TL-CWU-011d | Newsletter subscription checkbox is optional', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
        const before = await H.requiredErrors(f).count();
        const news = newsletter(f);
        await news.check();
        await expect(news).toBeChecked();
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count(), { message: 'optional checkbox must not clear any error' }).toBe(before);
    });

    test('HFN-TL-CWU-011b | All fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FIELD_FILLERS) await fill(f, page);
        await fillMessageIfPresent(f);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-TL-CWU-012 | Invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-TL-CWU-012b | Email with consecutive dots in domain is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@domain..com');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
    });

    test('HFN-TL-CWU-013 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(1); // validation ran
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-TL-CWU-014 | Invalid First Name "${value}" shows "Please enter a valid పేరు."`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-TL-CWU-015 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-TL-CWU-016 | Name with hyphen/apostrophe/space is accepted', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(1);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-TL-CWU-017 | Phone number with too few digits is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|invalid|చెల్లుబాటు/i })).toHaveCount(1);
    });

    test('HFN-TL-CWU-018 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-TL-CWU-019 | Mandatory text fields containing only spaces are treated as empty', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('     ');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME }).or(H.requiredErrors(f)).first()).toBeVisible();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThanOrEqual(7);
    });

    test('HFN-TL-CWU-020 | Submit without reCAPTCHA keeps the user on the form (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FIELD_FILLERS) await fill(f, page);
        await fillMessageIfPresent(f);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/in-tl\/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - Technical (Address/Comments) form validations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await showForm(page, 'technical'); });

    test('HFN-TL-CWU-021 | Submitting empty Technical form shows required errors', async ({ page }) => {
        await submit(page).click();
        // First, Last, Email, Phone, Address, Comments, reCAPTCHA (+ consent, missing on in-tl: DEF-TL-CWU-2)
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(6);
    });

    test('HFN-TL-CWU-022 | Technical form: invalid email and name are rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('abc@');
        await f.locator('input[name="first_name"]').fill('12@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
    });

    test('HFN-TL-CWU-023 | Technical form: errors clear as Address and Comments are filled', async ({ page }) => {
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
        const before = await H.requiredErrors(f).count();
        await f.locator('textarea[name="street"]').fill('Kanha Shanti Vanam, Hyderabad');
        await f.locator('textarea[name="message"]').fill('Automation validation check - please ignore');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before - 2);
    });

    // ---- Every Technical field, one at a time (mirror of the General-form checks) ----
    const TECH_FIELDS = [
        ['First Name', (f) => f.locator('input[name="first_name"]').fill('Test')],
        ['Last Name', (f) => f.locator('input[name="last_name"]').fill('Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+91 98765 43210')],
        ['Address', (f) => f.locator('textarea[name="street"]').fill('Kanha Shanti Vanam, Hyderabad')],
        ['Comments', (f) => f.locator('textarea[name="message"]').fill('Automation validation check - please ignore')],
    ];
    for (const [name, fill] of TECH_FIELDS) {
        test(`HFN-TL-CWU-040 | Technical: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-TL-CWU-040 | Technical: "Consent checkbox" is mandatory and its error clears once filled [DEF-TL-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-2', 'Technical (Address/Comments) form has no consent checkbox (with Terms of Use / Privacy Policy links)');
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
        const before = await H.requiredErrors(f).count();
        await f.getByRole('checkbox').first().check({ timeout: 5000 });
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before - 1);
    });

    test('HFN-TL-CWU-041 | Technical: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-TL-CWU-042 | Technical: invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-TL-CWU-043 | Technical: valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(1);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-TL-CWU-044 | Technical: invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="first_name"]').fill(value);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-TL-CWU-045 | Technical: invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await f.locator('input[name="last_name"]').fill('99@@');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-TL-CWU-046 | Technical: name with hyphen/apostrophe is accepted [DEF-TL-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-6', 'Valid names containing hyphen/apostrophe (e.g. Mary-Ann O\'Neil) are rejected (same as in-en DEF-011)');
        const f = form(page);
        await f.locator('input[name="first_name"]').fill("Mary-Ann O'Neil");
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(1);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-TL-CWU-047 | Technical: phone number with too few digits is rejected [DEF-TL-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-7', 'Phone field accepts 2-digit numbers without any validation error (same as in-en DEF-009)');
        const f = form(page);
        await f.locator('input[type="tel"]').fill('12');
        await submit(page).click();
        await expect(H.errors(f).filter({ hasText: /valid phone|valid mobile|invalid|చెల్లుబాటు/i })).toHaveCount(1);
    });

    test('HFN-TL-CWU-048 | Technical: phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    const SPACE_FIELDS = [
        ['First Name', 'input[name="first_name"]', MSG_FIRST_NAME],
        ['Last Name', 'input[name="last_name"]', MSG_LAST_NAME],
        ['Address', 'textarea[name="street"]', H.MSG.required],
        ['Comments', 'textarea[name="message"]', H.MSG.required],
    ];
    for (const [name, selector, message] of SPACE_FIELDS) {
        test(`HFN-TL-CWU-049 | Technical: "${name}" containing only spaces is treated as empty`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
            const before = await H.errors(f).count();
            await f.locator(selector).fill('     ');
            await submit(page).click();
            // the field must still be in error: the error count must NOT drop
            await expect.poll(() => H.errors(f).filter({ hasText: message }).count()).toBeGreaterThanOrEqual(1);
            expect(await H.errors(f).count(), `${name} with only spaces must not clear its error`).toBeGreaterThanOrEqual(before);
        });
    }

    test('HFN-TL-CWU-050 | Technical: phone country-code picker opens and changes dial code', async ({ page }) => {
        const f = form(page);
        await f.locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="in"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+91/);
    });

    test('HFN-TL-CWU-051 | Technical: consent checkbox can be checked and unchecked [DEF-TL-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-2', 'Technical (Address/Comments) form has no consent checkbox');
        const cb = form(page).getByRole('checkbox').first();
        await cb.check({ timeout: 5000 });
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-TL-CWU-052 | Technical: consent Terms of Use / Privacy Policy links open in a new tab (verified, closed) [DEF-TL-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-CWU-2', 'Technical (Address/Comments) form has no consent Terms of Use / Privacy Policy links');
        const f = form(page);
        await expect(f.locator('a[href*="terms"]').first()).toBeVisible({ timeout: 5000 });
        const terms = await H.verifyNewTab(page, f.locator('a[href*="terms"]').first(), /heartfulness\.org\/(in-tl|in|en|global)\/terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.locator('a[href*="privacy"]').first(), /heartfulness\.org\/(in-tl|in|en|global)\/privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
        await expect(f.locator('textarea[name="street"]')).toBeVisible(); // still on the Technical form
    });

    test('HFN-TL-CWU-053 | Technical: fully valid form without reCAPTCHA is not submitted (no success message)', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of TECH_FIELDS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/in-tl\/connect-with-us/);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });
});

test.describe('Connect With Us - contact links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-TL-CWU-030 | Toll-free and phone numbers (ఫోన్ మద్దతు) are tel: links', async ({ page }) => {
        for (const n of ['1 800 121 3492', '1 844 879 4327', '+91 78710 77888']) {
            await expect(page.getByRole('link', { name: n })).toHaveAttribute('href', /^tel:/);
        }
    });

    test('HFN-TL-CWU-031 | E-mail addresses (ఇమెయిల్ చిరునామా) are mailto: links', async ({ page }) => {
        for (const m of ['webmaster@heartfulness.org', 'info@heartfulness.org', 'spain@heartfulness.org', 'latin@heartfulness.org']) {
            await expect(page.getByRole('link', { name: m })).toHaveAttribute('href', new RegExp('^mailto:\\s*' + H.esc(m)));
        }
    });

    test('HFN-TL-CWU-033 | Consent Terms of Use / Privacy Policy links stay on the in-tl locale', async ({ page }) => {
        const f = await showForm(page, 'general');
        await expect(f.locator('a[href*="terms"]').first()).toHaveAttribute('href', /\/in-tl\/terms/);
        await expect(f.locator('a[href*="privacy"]').first()).toHaveAttribute('href', /\/in-tl\/privacy-policy/);
    });

    test('HFN-TL-CWU-034 | Consent Terms of Use / Privacy Policy links open in a new tab', async ({ page }) => {
        const f = await showForm(page, 'general');
        const terms = await H.verifyNewTab(page, f.locator('a[href*="terms"]').first(), /heartfulness\.org\/(in-tl|in|en|global)\/terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.locator('a[href*="privacy"]').first(), /heartfulness\.org\/(in-tl|in|en|global)\/privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
        await expect(page).toHaveURL(/\/in-tl\/connect-with-us/); // flow continues on the in-tl page
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
