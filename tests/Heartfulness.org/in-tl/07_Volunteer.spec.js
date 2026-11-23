// HFN in-tl | Volunteer ("మా బృందంలో భాగం కావాలనుకుంటున్నారా?") form: fields and validations
// Mirrors the in-en suite tests/Heartfulness.org/in-en/07_Volunteer.spec.js (scenario HFN-VOL-xxx -> HFN-TL-VOL-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// /in-tl/volunteer/ is not linked from the in-tl navigation; it is opened directly.
// in-tl specifics (verified on the live page): submit button is "సమర్పించు"; the form has NO consent checkbox and
// no Terms of Use / Privacy Policy links [DEF-TL-VOL-1].
// Positive submission is MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-tl | 07 Volunteer - form and validations');

const SUBMIT = 'సమర్పించండి'; // "Submit" (Connect With Us uses సమర్పించు)
const MSG_NAME = /దయచేసి\s+సరైన\s+పేరు\s+నమోదు\s+చేయండి/; // "Please enter a valid name"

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

    test('HFN-TL-VOL-001 | Page shows heading and all form fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'మా బృందంలో భాగం కావాలనుకుంటున్నారా?' }))).toBeVisible();
        const f = form(page);
        for (const l of ['పేరు', 'ఇ-మెయిల్', 'ఫోన్ నంబర్', 'వయస్సు సమూహం', 'స్వచ్ఛందంగా పనిచేయడానికి ఆసక్తి విభాగం']) {
            await expect(label(f, l)).toBeVisible();
        }
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-TL-VOL-001b | Form has the consent checkbox (Terms of Use & Privacy Policy) [DEF-TL-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-VOL-1', 'in-tl Volunteer form has no consent checkbox / Terms of Use / Privacy Policy links (in-en has them)');
        await expect(form(page).getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-TL-VOL-002 | Age Group (వయస్సు సమూహం) dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = form(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
        await page.getByRole('option', { name: '30 - 34', exact: true }).click();
        await expect(f).toContainText('30 - 34');
    });

    test('HFN-TL-VOL-003 | Empty submit shows banner and required errors on all mandatory fields', async ({ page }) => {
        await submit(page).click();
        await expect(page.getByText('దయచేసి క్రింది ఫారమ్ నింపండి.')).toBeVisible(); // "Please fill the form below"
        // Name, Email, Phone, Age Group, Department, reCAPTCHA (consent missing on in-tl: DEF-TL-VOL-1)
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-TL-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    test('HFN-TL-VOL-004 | "Consent checkbox" is mandatory and its error clears once filled [DEF-TL-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-VOL-1', 'in-tl Volunteer form has no consent checkbox');
        const f = form(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
        const before = await H.requiredErrors(f).count();
        await f.getByRole('checkbox').first().check({ timeout: 5000 });
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(before - 1);
    });

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@x.com']) {
        test(`HFN-TL-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-TL-VOL-006 | Invalid Name "${v}" is rejected ("దయచేసి సరైన పేరు నమోదు చేయండి.")`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: MSG_NAME })).toHaveCount(1);
        });
    }

    test('HFN-TL-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/in-tl\/volunteer\/?$/);
        await expect(page.getByText(/thank you|submitted successfully|ధన్యవాదాలు|విజయవంతంగా/i)).toHaveCount(0);
    });

    test('HFN-TL-VOL-008 | Terms of Use / Privacy Policy links open in a new tab [DEF-TL-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-VOL-1', 'in-tl Volunteer form has no Terms of Use / Privacy Policy links');
        const f = form(page);
        await expect(f.locator('a[href*="terms"]').first()).toBeVisible({ timeout: 5000 });
        await H.verifyNewTab(page, f.locator('a[href*="terms"]').first(), /heartfulness\.org\/(in-tl|in|en|global)\/terms/);
        await H.verifyNewTab(page, f.getByRole('link', { name: 'గోప్యతా విధానం' }), /heartfulness\.org\/(in-tl|in|en|global)\/privacy/);
    });

    test('HFN-TL-VOL-009 | Terms of Use link stays on in-tl locale [DEF-TL-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-VOL-1', 'in-tl Volunteer form has no Terms of Use / Privacy Policy links');
        await expect(form(page).locator('a[href*="terms"]').first()).toHaveAttribute('href', /\/in-tl\/terms/, { timeout: 5000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
