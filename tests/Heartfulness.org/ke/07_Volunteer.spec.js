// HFN ke | Volunteer ("JOIN OUR TEAM") form: fields and validations
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ke | 07 Volunteer - form and validations');

// Positive submission is MANUAL (reCAPTCHA) - the suite never submits valid data to production.
// ke (verified 30-Nov-2026): Name* / Email* / Phone Number* (India +91 default) / Age Group* / Interest department* /
// consent checkbox* ("...India Terms of Use & Privacy Policy") / reCAPTCHA / SUBMIT - empty submit = 7 "This field is required".


const form = (page) => page.locator('form').filter({ has: page.locator('input[name="department"]') }).first();
const submit = (page) => form(page).getByRole('button', { name: 'SUBMIT' });

async function pickAgeGroup(page, f, value = '25 - 29') {
    await f.getByRole('combobox').first().click();
    await page.getByRole('option', { name: value, exact: true }).click();
}

const FILLERS = [
    ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
    ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+254 712 345 678')],
    ['Age Group', (f, page) => pickAgeGroup(page, f)],
    ['Interest department', (f) => f.locator('input[name="department"]').fill('IT')],
    ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
];
const REQUIRED = 7; // 6 fields above + reCAPTCHA

test.describe('Volunteer form', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        // the form renders late on a busy PC; wait for it and for its submit button to be hydrated
        await expect(form(page)).toBeVisible({ timeout: 60000 });
        await H.waitForHydration(page, 'form button[type="submit"]');
    });

    test('HFN-KE-VOL-001 | Page shows heading and all form fields', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Want to be a part of our team?' }))).toBeVisible();
        const f = form(page);
        for (const label of ['Name', 'Email', 'Phone Number', 'Age Group', 'Interest department to volunteer']) {
            await expect(f.getByText(label, { exact: true }).first()).toBeVisible();
        }
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-KE-VOL-001b | Form asks for consent (checkbox) before sending personal data', async ({ page }) => {
        const cb = form(page).getByRole('checkbox');
        await expect(cb).toBeVisible();
        await expect(form(page)).toContainText(/I consent to the processing of my data/);
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-KE-VOL-001c | Consent text does not refer to the India Terms of Use on the Kenya site [DEF-KE-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-3', 'Consent on the ke Contact (General + Technical) and Volunteer forms reads "...in accordance with Heartfulness Institute\'s India Terms of Use & Privacy Policy" on the Kenya site');
        await expect(form(page)).not.toContainText(/India Terms of Use/);
    });

    test('HFN-KE-VOL-001e | Consent "Terms of Use" / "Privacy Policy" open in a new tab and load (verified, closed)', async ({ page }) => {
        for (const [name, url] of [['Terms of Use', /heartfulness\.org\/[a-z-]+\/terms/], ['Privacy Policy', /heartfulness\.org\/[a-z-]+\/privacy-policy/]]) {
            const opened = await H.verifyNewTab(page, form(page).getByRole('link', { name }), url);
            expect(await H.loadStatus(page.request, opened), `${name} should load`).toBeLessThan(400);
        }
        await expect(page).toHaveURL(/\/ke\/volunteer\/?$/);
    });

    test('HFN-KE-VOL-001f | Consent "Terms of Use" / "Privacy Policy" links point to the ke pages [DEF-KE-CWU-10]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-10', 'Consent "Terms of Use" and "Privacy Policy" on every ke form (Contact General + Technical, Volunteer) open the India pages /in-en/terms and /in-en/privacy-policy - the ke pages /ke/terms/ and /ke/privacy-policy/ exist');
        const hrefs = await form(page).locator('a').filter({ hasText: /Terms of Use|Privacy Policy/ }).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(hrefs.length, 'consent links').toBe(2);
        for (const h of hrefs) expect(h, 'consent link should stay on /ke/').toMatch(/\/ke\/(terms|privacy-policy)/);
    });

    test('HFN-KE-VOL-001d | Phone field defaults to Kenya (+254) on the ke site [DEF-KE-CWU-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-KE-CWU-4', 'Phone Number on the ke Contact and Volunteer forms defaults to India (+91) instead of Kenya (+254)');
        await expect(form(page).locator('input[type="tel"]')).toHaveValue(/^\+254/, { timeout: 5000 });
    });

    test('HFN-KE-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = form(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
        await page.getByRole('option', { name: '30 - 34', exact: true }).click();
        await expect(f).toContainText('30 - 34');
    });

    test('HFN-KE-VOL-003 | Empty submit shows banner and required errors on all mandatory fields', async ({ page }) => {
        await submit(page).click();
        await expect(page.getByText('Please fill the below form')).toBeVisible();
        await expect.poll(() => H.requiredErrors(form(page)).count()).toBeGreaterThanOrEqual(REQUIRED);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-KE-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = form(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(REQUIRED);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@x.com']) {
        test(`HFN-KE-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-KE-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = form(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: /valid Name|This field is required/ }).first()).toBeVisible();
        });
    }

    test('HFN-KE-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = form(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/ke\/volunteer\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
