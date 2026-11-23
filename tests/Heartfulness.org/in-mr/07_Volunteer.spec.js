// HFN in-mr | Volunteer ("तुम्ही आमच्या टीमचा भाग बनू इच्छिता?") form: fields and validations
// Mirrors the in-en suite tests/Heartfulness.org/in-en/07_Volunteer.spec.js (scenario HFN-VOL-xxx -> HFN-MR-VOL-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// /in-mr/volunteer/ is not linked from the in-mr navigation; it is opened directly.
// in-mr specifics (verified on the live page): submit button is "सबमिट करा"; the form has NO consent checkbox and
// no Terms of Use / Privacy Policy links [DEF-MR-VOL-1].
// Positive submission is MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-mr | 07 Volunteer - form and validations');

const SUBMIT = 'सबमिट करा';
const MSG_NAME = /कृपया\s+वैध\s+नाव\s+प्रविष्ट\s+करा/; // "Please enter a valid name"

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="department"]') }).first();
// The submit button's accessible name is aria-label="Submit"; match its visible Marathi text instead.
const submit = (page) => form(page).locator('button[type="submit"]').filter({ hasText: SUBMIT });
const label = (f, text) => f.locator('label').filter({ hasText: new RegExp('^\\s*' + H.esc(text) + '\\s*\\*?\\s*$') }).first();

async function pickAgeGroup(page, f, value = '25 - 29') {
    await f.getByRole('combobox').first().click();
    await page.getByRole('option', { name: value, exact: true }).click();
}

const FILLERS = [
    ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
    ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+91 98765 43210')],
    ['Age Group', (f, page) => pickAgeGroup(page, f)],
    ['Interest department', (f) => f.locator('input[name="department"]').fill('IT')],
];

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Volunteer form', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        // the form renders late on a busy PC; wait for it and for its submit button to be hydrated
        await expect(form(page)).toBeVisible({ timeout: 60000 });
        await H.waitForHydration(page, 'form button[type="submit"]');
    });

    test('HFN-MR-VOL-001 | Page shows heading and all form fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'तुम्ही आमच्या टीमचा भाग बनू इच्छिता?' }))).toBeVisible();
        const f = form(page);
        for (const l of ['नाव', 'ईमेल', 'फोन नंबर', 'वयोगट', 'स्वारस्य विभाग स्वयंसेवक']) {
            await expect(label(f, l)).toBeVisible();
        }
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-MR-VOL-001b | Form has the consent checkbox (Terms of Use & Privacy Policy) [DEF-MR-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-VOL-1', 'in-mr Volunteer form has no consent checkbox / Terms of Use / Privacy Policy links (in-en has them)');
        await expect(form(page).getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-MR-VOL-002 | Age Group (वयोगट) dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = form(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
        await page.getByRole('option', { name: '30 - 34', exact: true }).click();
        await expect(f).toContainText('30 - 34');
    });

    test('HFN-MR-VOL-003 | Empty submit shows banner and required errors on all mandatory fields', async ({ page }) => {
        await submit(page).click();
        await expect(page.getByText('कृपया खालील फॉर्म भरा')).toBeVisible(); // "Please fill the form below"
        // Name, Email, Phone, Department, reCAPTCHA (Age Group is optional on in-mr: DEF-MR-VOL-2; consent missing: DEF-MR-VOL-1)
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(5);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-MR-VOL-004 | "${name}" is mandatory and its error clears once filled${name === 'Age Group' ? ' [DEF-MR-VOL-2]' : ''}`, async ({ page }) => {
            if (name === 'Age Group') H.knownDefect(test, 'DEF-MR-VOL-2', 'Age Group (वयोगट) is optional on in-mr (no * and no error) - it is mandatory on in-en and in-hi');
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(5);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-MR-VOL-004 | "Consent checkbox" is mandatory and its error clears once filled [DEF-MR-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-VOL-1', 'in-mr Volunteer form has no consent checkbox');
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(5);
        const before = await H.requiredErrors(f).count();
        await f.getByRole('checkbox').first().check({ timeout: 5000 });
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before - 1);
    });

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@x.com']) {
        test(`HFN-MR-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-MR-VOL-006 | Invalid Name "${v}" is rejected ("कृपया वैध नाव प्रविष्ट करा.")`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: MSG_NAME })).toHaveCount(1);
        });
    }

    test('HFN-MR-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/in-mr\/volunteer\/?$/);
        await expect(page.getByText(/thank you|submitted successfully|धन्यवाद|यशस्वी/i)).toHaveCount(0);
    });

    test('HFN-MR-VOL-008 | Terms of Use / Privacy Policy links open in a new tab [DEF-MR-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-VOL-1', 'in-mr Volunteer form has no Terms of Use / Privacy Policy links');
        const f = form(page);
        await expect(f.getByRole('link', { name: 'वापरण्याच्या अटी' })).toBeVisible({ timeout: 5000 });
        await H.verifyNewTab(page, f.getByRole('link', { name: 'वापरण्याच्या अटी' }), /heartfulness\.org\/(in-mr|in|en|global)\/terms/);
        await H.verifyNewTab(page, f.getByRole('link', { name: 'गोपनीयता नीति' }), /heartfulness\.org\/(in-mr|in|en|global)\/privacy/);
    });

    test('HFN-MR-VOL-009 | Terms of Use link stays on in-mr locale [DEF-MR-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-VOL-1', 'in-mr Volunteer form has no Terms of Use / Privacy Policy links');
        await expect(form(page).getByRole('link', { name: 'वापरण्याच्या अटी' })).toHaveAttribute('href', /\/in-mr\/terms/, { timeout: 5000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
