// HFN ru | О Нас > Свяжитесь С Нами (Connect With Us): the ru contact form, field validations, contact e-mail.
// Mirrors the General form of tests/Heartfulness.org/in-en/06_ConnectWithUs.spec.js (HFN-CWU-xxx -> HFN-RU-CWU-xxx).
//
// ru specifics (verified on the live page, 25-Nov-2026) - ONE contact form (no General / Technical tabs):
//   Имя* / Фамилия* / Адрес электронной почты* / Номер телефона* (country-code picker, default India +91) /
//   Выберите страну* (native <select>, shows "Albania" first) / Пол* (3 radios, labels in ROMANIAN) / Сообщение (optional) /
//   consent checkbox "Я подтверждаю, что мне 16 лет или больше ..."* with Terms + Privacy links / Город* (city search pop-up,
//   cities from static-gatsby.web.app/srcmapi/cities/<3 letters>.json) / reCAPTCHA / "КНОПКА ОТПРАВКИ" (aria-label "Submit").
//   Empty submit = 9 "This field is required" (first, last, email, phone, country, gender, consent, city, reCAPTCHA).
//   Every validation message is the ENGLISH in-en text.
// NOTE: reCAPTCHA protects the form, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 06 Connect With Us - contact form, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', 'Test123', 'Test@QA'];

// Validation messages read from the live ru page (English + the Russian field label).
const MSG_FIRST_NAME = /Please enter a valid Имя/;
const MSG_LAST_NAME = /Please enter a valid Фамилия/;
const MSG_PHONE = /valid phone|valid mobile|номер телефона|invalid/i;
const NO_SUCCESS = /спасибо|успешно|thank you|submitted successfully/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');
const field = (f, name) => f.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();
const consent = (f) => f.getByRole('checkbox').first();
const country = (f) => f.locator('select').first();
const cityButton = (f) => f.locator('label[for="city"] + div input[type="button"]').first();
const EMPTY_ERRORS = 9; // first, last, email, phone, country, gender, consent, city, reCAPTCHA

/** Phone: the field keeps its dial code prefix - select all and type the full international number. */
async function fillPhone(f, value) {
    const tel = f.locator('input[type="tel"]');
    await tel.click();
    await tel.press('Control+A');
    await tel.press('Backspace');
    await tel.pressSequentially(value);
}

/** City: open the search pop-up, type slowly (cities load per 3 letters) and pick the first match. */
async function pickCity(page, f, query = 'Moscow', expected = /Moscow/) {
    await expect(async () => {
        if (!(await page.getByPlaceholder('Search city...').isVisible())) await cityButton(f).click({ timeout: 5000 });
        const box = page.getByPlaceholder('Search city...');
        await box.fill('');
        await box.pressSequentially(query, { delay: 150 });
        await expect(page.getByRole('option', { name: expected }).first()).toBeVisible({ timeout: 10000 });
    }, 'city search should list a match').toPass({ timeout: 60000 });
    await page.getByRole('option', { name: expected }).first().click();
    await expect(cityButton(f)).toHaveValue(expected);
}

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Connect With Us - page & form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    test('HFN-RU-CWU-001 | Page shows the Свяжитесь с нами heading and the contact form with all fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Свяжитесь с нами' }))).toBeVisible();
        const f = form(page);
        for (const l of ['Имя', 'Фамилия', 'Адрес электронной почты', 'Номер телефона', 'Выберите страну', 'Пол', 'Сообщение', 'Город']) {
            await expect(label(f, l), `label ${l}`).toBeVisible();
        }
        await expect(f.getByText(/Я подтверждаю, что мне 16 лет или больше/)).toBeVisible();
        await expect(page.frameLocator('iframe[title="reCAPTCHA"]').first().locator('#recaptcha-anchor')).toBeVisible({ timeout: 30000 });
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-RU-CWU-002 | Submit button is labelled in proper Russian ("Отправить") [DEF-RU-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-1', 'The submit button reads "КНОПКА ОТПРАВКИ" (literally "SUBMIT BUTTON" - a machine-translated placeholder) instead of "Отправить"');
        await expect(submit(page)).not.toHaveText(/КНОПКА/i, { timeout: 5000 });
    });

    test('HFN-RU-CWU-003 | Country dropdown lists the countries and allows selecting Russian Federation', async ({ page }) => {
        const sel = country(form(page));
        expect(await sel.locator('option').count()).toBeGreaterThan(100);
        await sel.selectOption('Russian Federation');
        await expect(sel).toHaveValue('Russian Federation');
    });

    test('HFN-RU-CWU-004 | Country dropdown does not look pre-filled while it is still empty [DEF-RU-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-3', 'Выберите страну (country) shows "Albania" as if selected (no placeholder option), yet submitting says "This field is required" - the visitor cannot tell the field is empty');
        const sel = country(form(page));
        await expect(sel).toHaveValue('Albania');
        await submit(page).click();
        // a field that shows a value must not be reported as empty
        await expect(sel.locator('xpath=ancestor::div[contains(@class,"p-field-section")]/following-sibling::div[contains(@class,"p-error-section")]')
            .filter({ hasText: H.MSG.required })).toHaveCount(0, { timeout: 5000 });
    });

    test('HFN-RU-CWU-005 | Phone defaults to the Russian dial code +7 [DEF-RU-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-4', 'Номер телефона defaults to India +91 on the Russian site (lv defaults to +371) - Russian visitors must change the dial code first');
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+7/, { timeout: 5000 });
    });

    test('HFN-RU-CWU-006 | Phone country-code picker opens and changes the dial code (-> Russia +7)', async ({ page }) => {
        const f = form(page);
        await expect(async () => {
            if (!(await page.locator('.country-list').first().isVisible())) await f.locator('.flag-dropdown, .selected-flag').first().click({ timeout: 10000 });
            await expect(page.locator('.country-list').first()).toBeVisible({ timeout: 4000 });
        }, 'country list should open').toPass({ timeout: 45000 });
        await page.locator('.country-list li[data-country-code="ru"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+7/);
    });

    test('HFN-RU-CWU-007 | Gender (Пол) radio buttons are mutually exclusive', async ({ page }) => {
        const radios = form(page).getByRole('radio');
        await expect(radios).toHaveCount(3);
        await radios.nth(0).check();
        await radios.nth(1).check();
        await expect(radios.nth(0)).not.toBeChecked();
        await expect(radios.nth(1)).toBeChecked();
    });

    test('HFN-RU-CWU-008 | Gender options are labelled in Russian [DEF-RU-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-5', 'The Пол (gender) options are in ROMANIAN - "Bărbat", "Femeie", "Alţii" - instead of Russian ("Мужской", "Женский", "Другой")');
        const f = form(page);
        await expect(f.getByText(/Bărbat|Femeie|Alţii/)).toHaveCount(0, { timeout: 5000 });
    });

    test('HFN-RU-CWU-009 | Consent checkbox can be checked and unchecked; its text links to Terms and Privacy Policy', async ({ page }) => {
        const f = form(page);
        const cb = consent(f);
        await expect(async () => { await cb.check({ timeout: 5000 }); await expect(cb).toBeChecked({ timeout: 2000 }); }).toPass({ timeout: 30000 });
        await expect(async () => { await cb.uncheck({ timeout: 5000 }); await expect(cb).not.toBeChecked({ timeout: 2000 }); }).toPass({ timeout: 30000 });
        await expect(f.getByRole('link', { name: 'Условиями использования' })).toHaveAttribute('href', /\/ru\/terms/);
        await expect(f.getByRole('link', { name: 'Политикой конфиденциальности' })).toHaveAttribute('href', /\/ru\/privacy-policy/);
    });

    test('HFN-RU-CWU-024 | City (Город) search pop-up finds and selects a city (Moscow)', async ({ page }) => {
        const f = form(page);
        await pickCity(page, f);
        await expect(f.locator('input[name="cityid"]')).toHaveValue(/^\d+$/);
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

    test(`HFN-RU-CWU-010 | Empty submit shows "${H.MSG.required}" for every mandatory field (first, last, email, phone, country, gender, consent, city, reCAPTCHA)`, async ({ page }) => {
        await submitAndWait(page, EMPTY_ERRORS);
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBe(EMPTY_ERRORS);
        await expect(page).toHaveURL(/\/ru\/connect-with-us/);
    });

    test('HFN-RU-CWU-010b | Validation messages are shown in Russian [DEF-RU-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-2', 'All validation messages are English ("This field is required", "Please enter a valid email id", "Please enter a valid Имя.") on the Russian form');
        await submitAndWait(page, EMPTY_ERRORS);
        await expect(H.errors(form(page)).filter({ hasText: /This field is required|Please enter/ })).toHaveCount(0, { timeout: 3000 });
    });

    const MANDATORY = [
        ['First Name (Имя)', (f) => field(f, 'first_name').fill('Ivan')],
        ['Last Name (Фамилия)', (f) => field(f, 'last_name').fill('Petrov')],
        ['Email (Адрес электронной почты)', (f) => field(f, 'email').fill('qa.automation@example.com')],
        ['Phone (Номер телефона)', (f) => fillPhone(f, '+79123456789')],
        ['Country (Выберите страну)', (f) => country(f).selectOption('Russian Federation')],
        ['Gender (Пол)', (f) => f.getByRole('radio').first().check()],
        ['Consent checkbox', (f) => consent(f).check()],
        ['City (Город)', (f, page) => pickCity(page, f)],
    ];
    for (const [name, fill] of MANDATORY) {
        test(`HFN-RU-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submitAndWait(page, EMPTY_ERRORS);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-RU-CWU-012 | "Message (Сообщение)" is optional (filling it clears no required error)', async ({ page }) => {
        const f = form(page);
        await submitAndWait(page, EMPTY_ERRORS);
        const before = await H.requiredErrors(f).count();
        await field(f, 'message').fill('Automation validation check - please ignore');
        await submit(page).click();
        await page.waitForTimeout(800);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-RU-CWU-013 | All mandatory fields filled except reCAPTCHA -> only the reCAPTCHA error remains, nothing is sent', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of MANDATORY) await fill(f, page);
        await submitAndWait(page, 1);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
        await expect(page).toHaveURL(/\/ru\/connect-with-us/);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-RU-CWU-014 | Invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await field(f, 'email').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-RU-CWU-015 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await field(f, 'email').fill('qa.automation+hfn@example.co.ru');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    test('HFN-RU-CWU-016 | Email with consecutive dots in the domain is rejected [DEF-RU-CWU-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-6', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)');
        const f = form(page);
        await field(f, 'email').fill('abc@domain..com');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1, { timeout: 5000 });
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-RU-CWU-017 | Invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await field(f, 'first_name').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-RU-CWU-018 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await field(f, 'last_name').fill('99@@');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-RU-CWU-019 | First Name of only spaces is treated as empty / invalid', async ({ page }) => {
        const f = form(page);
        await field(f, 'first_name').fill('     ');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${H.esc(H.MSG.required)}|${MSG_FIRST_NAME.source}`) }).first()).toBeVisible();
        expect(await H.errors(f).count()).toBeGreaterThanOrEqual(EMPTY_ERRORS);
    });

    test('HFN-RU-CWU-019b | A Cyrillic name (Иван) is accepted [DEF-RU-CWU-9]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-9', 'Имя rejects Cyrillic names: "Иван" gives "Please enter a valid Имя." - Russian visitors cannot enter their name in Russian (only Latin letters pass)');
        const f = form(page);
        await field(f, 'first_name').fill('Иван');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-RU-CWU-020 | Name with hyphen / apostrophe is accepted [DEF-RU-CWU-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-7', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected with "Please enter a valid Имя." (same as in-en DEF-011)');
        const f = form(page);
        await field(f, 'first_name').fill("Mary-Ann O'Neil");
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(0);
    });

    test('HFN-RU-CWU-021 | Phone number with too few digits is rejected [DEF-RU-CWU-8]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-CWU-8', 'Номер телефона accepts a 2-digit number without any validation error (same as in-en DEF-009)');
        const f = form(page);
        await fillPhone(f, '12');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_PHONE })).toHaveCount(1, { timeout: 5000 });
    });

    test('HFN-RU-CWU-022 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });

    test('HFN-RU-CWU-023 | City search with an unknown name shows no city to select', async ({ page }) => {
        const f = form(page);
        await expect(async () => {
            if (!(await page.getByPlaceholder('Search city...').isVisible())) await cityButton(f).click({ timeout: 5000 });
            await expect(page.getByPlaceholder('Search city...')).toBeVisible({ timeout: 3000 });
        }).toPass({ timeout: 45000 });
        await page.getByPlaceholder('Search city...').pressSequentially('Qzxqzx', { delay: 120 });
        await expect(page.getByText(/No city found/i)).toBeVisible({ timeout: 15000 });
        await expect(page.getByRole('option')).toHaveCount(0);
    });
});

test.describe('Connect With Us - contact e-mail', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-RU-CWU-031 | team@heartfulnessinstitute.ru is a mailto: link', async ({ page }) => {
        await expect(page.locator('main a[href^="mailto:"]').filter({ hasText: 'team@heartfulnessinstitute.ru' }).first())
            .toHaveAttribute('href', /^mailto:\s*team@heartfulnessinstitute\.ru$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
