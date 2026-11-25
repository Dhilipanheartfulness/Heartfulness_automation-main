// HFN lv | Par Mums > Sazināties Ar Mums (Connect With Us): the lv contact form, field validations, contact links.
// Mirrors the jp single-form suite (scenario HFN-JP-CWU-xxx -> HFN-LV-CWU-xxx) where the lv page allows it.
//
// lv specifics (verified on the live page, 24-Nov-2026) - ONE contact form (no General / Technical tabs):
//   Vārds* / Uzvārds* / E-pasta adrese* / Tālrunis (optional, country-code picker, default Latvia +371) / Pilsēta* (textarea) /
//   Ziņa* / consent checkbox "Apstiprinu, ka esmu vismaz 16 gadus vecs ..."* / reCAPTCHA / SŪTĪT (aria-label "Submit").
//   Empty submit = 7 "Šis lauks ir obligāts" errors (first, last, email, city, message, consent, reCAPTCHA).
// NOTE: reCAPTCHA protects the form, so a real (positive) submission is a MANUAL test case.
//       H.blockSubmissions() aborts every POST/PUT/PATCH/DELETE, so nothing can ever be submitted to production.
//npx playwright test tests/Heartfulness.org/lv/06_ConnectWithUs.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 06 Connect With Us - contact form, validations, contacts');

const PATH = 'connect-with-us/';
const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
const INVALID_NAMES = ['12345', '@@##$$', 'Test123', 'Test@QA'];

// Validation messages read from the live lv page.
const MSG_FIRST_NAME = /Lūdzu, ievadiet derīgu Vārds/;
const MSG_LAST_NAME = /Lūdzu, ievadiet derīgu Uzvārds/;
const MSG_PHONE = /derīgu (tālruņa|Tālrunis)|tālruņa numurs|valid phone|invalid/i;
const NO_SUCCESS = /paldies|thank you|submitted successfully|veiksmīgi/i;

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');
const field = (f, name) => f.locator(`input[name="${name}"], textarea[name="${name}"]`).first();
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();
const consent = (f) => f.getByRole('checkbox').first();
const EMPTY_ERRORS = 7; // first, last, email, city, message, consent, reCAPTCHA

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Connect With Us - page & form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    test('HFN-LV-CWU-001 | Page shows SAZINĀTIES AR MUMS, the contact form with all fields and SŪTĪT', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: /sazināties ar mums/i }))).toBeVisible();
        const f = form(page);
        for (const l of ['Vārds', 'Uzvārds', 'E-pasta adrese', 'Tālrunis', 'Pilsēta', 'Ziņa']) {
            await expect(label(f, l), `label ${l}`).toBeVisible();
        }
        await expect(f.getByText(/Apstiprinu, ka esmu vismaz 16 gadus vecs/)).toBeVisible();
        await expect(submit(page)).toBeVisible();
        await expect(submit(page)).toHaveText(/sūtīt/i);
    });

    test('HFN-LV-CWU-002 | Phone (Tālrunis) defaults to Latvia +371', async ({ page }) => {
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+371/);
    });

    test('HFN-LV-CWU-003 | Phone country-code picker opens and changes the dial code (-> India +91)', async ({ page }) => {
        const f = form(page);
        await expect(async () => {
            if (!(await page.locator('.country-list').first().isVisible())) await f.locator('.flag-dropdown, .selected-flag').first().click({ timeout: 10000 });
            await expect(page.locator('.country-list').first()).toBeVisible({ timeout: 4000 });
        }, 'country list should open').toPass({ timeout: 45000 });
        await page.locator('.country-list li[data-country-code="in"]').first().click();
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+91/);
    });

    test('HFN-LV-CWU-008 | Consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = consent(form(page));
        await expect(async () => { await cb.check({ timeout: 5000 }); await expect(cb).toBeChecked({ timeout: 2000 }); }).toPass({ timeout: 30000 });
        await expect(async () => { await cb.uncheck({ timeout: 5000 }); await expect(cb).not.toBeChecked({ timeout: 2000 }); }).toPass({ timeout: 30000 });
    });

    test('HFN-LV-CWU-004 | Consent text links to the Terms of Use and Privacy Policy [DEF-LV-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CWU-1', 'The consent text mentions "lietošanas noteikumiem un privātuma politiku" (terms of use and privacy policy) but has no links to them (in-en links both)');
        await expect(form(page).locator('a[href*="terms"], a[href*="privacy"]').first()).toBeAttached({ timeout: 5000 });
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

    test(`HFN-LV-CWU-010 | Empty submit shows "${H.MSG.required}" for every mandatory field (first, last, email, city, message, consent, reCAPTCHA)`, async ({ page }) => {
        await submitAndWait(page, EMPTY_ERRORS);
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBe(EMPTY_ERRORS);
        await expect(page).toHaveURL(/\/lv\/connect-with-us/);
    });

    const MANDATORY = [
        ['First Name (Vārds)', (f) => field(f, 'first_name').fill('Anna')],
        ['Last Name (Uzvārds)', (f) => field(f, 'last_name').fill('Berzina')],
        ['Email (E-pasta adrese)', (f) => field(f, 'email').fill('qa.automation@example.com')],
        ['City (Pilsēta)', (f) => field(f, 'street').fill('Riga')],
        ['Message (Ziņa)', (f) => field(f, 'message').fill('Automation validation check - please ignore')],
        ['Consent checkbox', (f) => consent(f).check()],
    ];
    for (const [name, fill] of MANDATORY) {
        test(`HFN-LV-CWU-011 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submitAndWait(page, EMPTY_ERRORS);
            const before = await H.requiredErrors(f).count();
            await fill(f);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-LV-CWU-012 | "Phone (Tālrunis)" is optional (filling it clears no required error)', async ({ page }) => {
        const f = form(page);
        await submitAndWait(page, EMPTY_ERRORS);
        const before = await H.requiredErrors(f).count();
        const tel = f.locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('+37120123456');
        await submit(page).click();
        await page.waitForTimeout(800);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before);
    });

    test('HFN-LV-CWU-013 | All mandatory fields filled except reCAPTCHA -> only the reCAPTCHA error remains, nothing is sent', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of MANDATORY) await fill(f);
        await submitAndWait(page, 1);
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(NO_SUCCESS)).toHaveCount(0);
    });

    for (const value of INVALID_EMAILS) {
        test(`HFN-LV-CWU-014 | Invalid email "${value}" shows "${H.MSG.invalidEmail}"`, async ({ page }) => {
            const f = form(page);
            await field(f, 'email').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-LV-CWU-015 | Valid email does not show the email error', async ({ page }) => {
        const f = form(page);
        await field(f, 'email').fill('qa.automation+hfn@example.lv');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    test('HFN-LV-CWU-016 | Email with consecutive dots in the domain is rejected [DEF-LV-CWU-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CWU-2', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)');
        const f = form(page);
        await field(f, 'email').fill('abc@domain..com');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1, { timeout: 5000 });
    });

    for (const value of INVALID_NAMES) {
        test(`HFN-LV-CWU-017 | Invalid First Name "${value}" is rejected`, async ({ page }) => {
            const f = form(page);
            await field(f, 'first_name').fill(value);
            await submitAndWait(page);
            await expect(H.errors(f).filter({ hasText: MSG_FIRST_NAME })).toHaveCount(1);
        });
    }

    test('HFN-LV-CWU-018 | Invalid Last Name (digits / symbols) is rejected', async ({ page }) => {
        const f = form(page);
        await field(f, 'last_name').fill('99@@');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_LAST_NAME })).toHaveCount(1);
    });

    test('HFN-LV-CWU-019 | Mandatory fields containing only spaces (Vārds, Pilsēta) are treated as empty / invalid', async ({ page }) => {
        const f = form(page);
        await field(f, 'first_name').fill('     ');
        await field(f, 'street').fill('     ');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${H.esc(H.MSG.required)}|${MSG_FIRST_NAME.source}`) }).first()).toBeVisible();
        expect(await H.errors(f).count()).toBeGreaterThanOrEqual(EMPTY_ERRORS);
    });

    test('HFN-LV-CWU-020 | Names with hyphen / apostrophe (Anna-Marija, O\'Brien) are accepted [DEF-LV-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CWU-3', 'Valid names with hyphen / apostrophe ("Anna-Marija", "O\'Brien") are rejected with "Lūdzu, ievadiet derīgu Vārds." / "... Uzvārds." (same as in-en DEF-011)');
        const f = form(page);
        await field(f, 'first_name').fill('Anna-Marija');
        await field(f, 'last_name').fill("O'Brien");
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: new RegExp(`${MSG_FIRST_NAME.source}|${MSG_LAST_NAME.source}`) })).toHaveCount(0);
    });

    test('HFN-LV-CWU-021 | Phone number with too few digits is rejected [DEF-LV-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CWU-4', 'Phone (Tālrunis) accepts a 2-digit number without any validation error (same as in-en DEF-009)');
        const f = form(page);
        const tel = f.locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('12');
        await submitAndWait(page);
        await expect(H.errors(f).filter({ hasText: MSG_PHONE })).toHaveCount(1, { timeout: 5000 });
    });

    test('HFN-LV-CWU-022 | Phone field ignores alphabetic characters', async ({ page }) => {
        const tel = form(page).locator('input[type="tel"]');
        await tel.fill('');
        await tel.pressSequentially('abcxyz');
        await expect(tel).not.toHaveValue(/[a-z]/i);
    });
});

test.describe('Connect With Us - contact links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-LV-CWU-031 | Email Support: meditation@heartfulness.lv is a mailto: link', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'meditation@heartfulness.lv' })).toHaveAttribute('href', /^mailto:\s*meditation@heartfulness\.lv$/);
    });

    test('HFN-LV-CWU-030 | Phone Support: the Latvian number +37120701232 dials that number [DEF-LV-CWU-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-CWU-5', 'Phone Support shows "+37120701232" but its tel: link dials the Indian toll-free number "1 800 121 3492"');
        const link = page.getByRole('link', { name: '+37120701232' });
        await expect(link).toBeVisible();
        expect((await link.getAttribute('href')).replace(/[\s-]/g, ''), 'tel: link').toMatch(/^tel:\+?37120701232$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
