// HFN hr | Volunteer ("JOIN OUR TEAM") form: fields and validations
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 07 Volunteer - form and validations');

// Positive submission is MANUAL (reCAPTCHA) - the suite never submits valid data to production.
// hr (verified 02-Dec-2026): heading "Želite li biti dio našeg tima?" / Ime* / E-mail* / Broj telefona* (US default) /
// Dobna skupina* / Interes odjel za volontiranje* / reCAPTCHA / POŠALJI - empty submit = 6 "Ovo polje je obavezno".
// Messages: "Unesite važeći Ime.", "Unesite važeći ID e-pošte". No consent checkbox and no Terms / Privacy link
// [DEF-HR-VOL-1] (in-en has both). Croatian names (Željko Šimić) are rejected [DEF-HR-VOL-2].


const form = (page) => page.locator('form').filter({ has: page.locator('input[name="department"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]');

async function pickAgeGroup(page, f, value = '25 - 29') {
    await f.getByRole('combobox').first().click();
    await page.getByRole('option', { name: value, exact: true }).click();
}

const FILLERS = [
    ['Ime', (f) => f.locator('input[name="name"]').fill('Test Automation')],
    ['E-mail', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Broj telefona', (f) => f.locator('input[type="tel"]').fill('+385 91 234 5678')],
    ['Dobna skupina', (f, page) => pickAgeGroup(page, f)],
    ['Interes odjel za volontiranje', (f) => f.locator('input[name="department"]').fill('IT')],
];

test.describe('Volunteer form', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        // the form renders late on a busy PC; wait for it and for its submit button to be hydrated
        await expect(form(page)).toBeVisible({ timeout: 60000 });
        await H.waitForHydration(page, 'form button[type="submit"]');
    });

    test('HFN-HR-VOL-001 | Page shows heading and all form fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Želite li biti dio našeg tima?' }))).toBeVisible();
        const f = form(page);
        for (const label of ['Ime', 'E-mail', 'Broj telefona', 'Dobna skupina', 'Interes odjel za volontiranje']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-HR-VOL-001b | Form asks for consent (Terms of Use & Privacy Policy) before sending personal data [DEF-HR-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-VOL-1', 'The hr Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy link (in-en asks for consent before sending personal data)');
        await expect(form(page).getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-HR-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = form(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
        await page.getByRole('option', { name: '30 - 34', exact: true }).click();
        await expect(f).toContainText('30 - 34');
    });

    test('HFN-HR-VOL-003 | Empty submit shows banner and required errors on all mandatory fields', async ({ page }) => {
        await submit(page).click();
        await expect(page.getByText('Molimo ispunite donji obrazac').first()).toBeVisible(); // "Please fill in the form below"
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-HR-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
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
        test(`HFN-HR-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-HR-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /važeći Ime|valid Name|Ovo polje je obavezno|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-HR-VOL-008 | Croatian names with č, ć, đ, š, ž are accepted [DEF-HR-VOL-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-VOL-2', 'The hr Volunteer form rejects Croatian names with diacritics: "Željko Šimić" -> "Unesite važeći Ime." (Enter a valid Name) - Croatian volunteers cannot write their own name');
        const f = form(page);
        await f.locator('input[name="name"]').fill('Željko Šimić');
        await submit(page).click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThan(0); // the submit was validated
        await expect(H.errors(f).filter({ hasText: /važeći Ime|valid Name/ })).toHaveCount(0);
    });

    test('HFN-HR-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/hr\/volunteer\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
