// HFN in-en | Volunteer ("JOIN OUR TEAM") form: fields and validations
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 07 Volunteer - form and validations');

// Positive submission is MANUAL (reCAPTCHA) - the suite never submits valid data to production.


const form = (page) => page.locator('form').filter({ has: page.locator('input[name="department"]') }).first();
const submit = (page) => form(page).getByRole('button', { name: 'SUBMIT' });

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
    ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
];

test.describe('Volunteer form', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        // the form renders late on a busy PC; wait for it and for its submit button to be hydrated
        await expect(form(page)).toBeVisible({ timeout: 60000 });
        await H.waitForHydration(page, 'form button[type="submit"]');
    });

    test('HFN-VOL-001 | Page shows heading and all form fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Want to be a part of our team?' }))).toBeVisible();
        const f = form(page);
        for (const label of ['Name', 'Email', 'Phone Number', 'Age Group', 'Interest department to volunteer']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(f.getByRole('checkbox')).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = form(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
        await page.getByRole('option', { name: '30 - 34', exact: true }).click();
        await expect(f).toContainText('30 - 34');
    });

    test('HFN-VOL-003 | Empty submit shows banner and required errors on all mandatory fields', async ({ page }) => {
        await submit(page).click();
        await expect(page.getByText('Please fill the below form')).toBeVisible();
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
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
        test(`HFN-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/in-en\/volunteer\/?$/);
    });

    test('HFN-VOL-008 | Terms of Use / Privacy Policy links open in a new tab', async ({ page }) => {
        await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Terms of Use' }), /heartfulness\.org\/(in|in-en)\/terms/);
        await H.verifyNewTab(page, form(page).getByRole('link', { name: 'Privacy Policy' }), /heartfulness\.org\/(in|in-en)\/privacy-policy/);
    });

    test('HFN-VOL-009 | Terms of Use link stays on in-en locale [DEF-004]', async ({ page }) => {
        H.knownDefect(test, 'DEF-004', 'Terms of Use / Privacy links in forms point to /in/ instead of /in-en/');
        await expect(form(page).getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', /\/in-en\/terms/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
