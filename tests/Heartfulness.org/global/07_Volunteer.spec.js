// HFN global | Volunteer ("JOIN OUR TEAM") form: fields and validations
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN global | 07 Volunteer - form and validations');

// Positive submission is MANUAL (reCAPTCHA) - the suite never submits valid data to production.
// global (verified 27-Nov-2026): Name* / Email* / Phone Number* (US default) / Age Group* / Interest department* /
// reCAPTCHA / SUBMIT - empty submit = 6 "This field is required". No consent checkbox and no Terms / Privacy link
// [DEF-GLOBAL-VOL-1] (in-en has both).


const form = (page) => page.locator('form').filter({ has: page.locator('input[name="department"]') }).first();
const submit = (page) => form(page).getByRole('button', { name: 'SUBMIT' });

async function pickAgeGroup(page, f, value = '25 - 29') {
    await f.getByRole('combobox').first().click();
    await page.getByRole('option', { name: value, exact: true }).click();
}

const FILLERS = [
    ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
    ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+47 912 34 567')],
    ['Age Group', (f, page) => pickAgeGroup(page, f)],
    ['Interest department', (f) => f.locator('input[name="department"]').fill('IT')],
];

test.describe('Volunteer form', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        // the form renders late on a busy PC; wait for it and for its submit button to be hydrated
        await expect(form(page)).toBeVisible({ timeout: 60000 });
        await H.waitForHydration(page, 'form button[type="submit"]');
    });

    test('HFN-GLOBAL-VOL-001 | Page shows heading and all form fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Want to be a part of our team?' }))).toBeVisible();
        const f = form(page);
        for (const label of ['Name', 'Email', 'Phone Number', 'Age Group', 'Interest department to volunteer']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-GLOBAL-VOL-001b | Form asks for consent (Terms of Use & Privacy Policy) before sending personal data [DEF-GLOBAL-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-GLOBAL-VOL-1', 'The global Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy link (in-en asks for consent before sending personal data)');
        await expect(form(page).getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-GLOBAL-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = form(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
        await page.getByRole('option', { name: '30 - 34', exact: true }).click();
        await expect(f).toContainText('30 - 34');
    });

    test('HFN-GLOBAL-VOL-003 | Empty submit shows banner and required errors on all mandatory fields', async ({ page }) => {
        await submit(page).click();
        await expect(page.getByText('Please fill the below form')).toBeVisible();
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-GLOBAL-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@x.com']) {
        test(`HFN-GLOBAL-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-GLOBAL-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-GLOBAL-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/global\/volunteer\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
