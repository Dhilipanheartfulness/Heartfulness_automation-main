// HFN ua | Волонтер (Volunteer, "Хочеш бути частиною нашої команди?") page: form and validations
// Mirrors the in-en suite tests/Heartfulness.org/in-en/07_Volunteer.spec.js (scenario HFN-VOL-xxx -> HFN-UA-VOL-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// ua specifics (verified on the live page, 01-Dec-2026): the page (linked from the home "ПРИЄДНУЙСЯ ДО НАШОЇ КОМАНДИ" button)
// shows "Будь ласка, заповніть форму нижче" and the form: Ім'я, Електронна пошта, Номер телефону, Вікова група (10 - 14 ... 95 - 99),
// Відділ інтересів до волонтерства + reCAPTCHA. Validation messages are Ukrainian; the submit button says English "SUBMIT" [DEF-UA-VOL-1].
// Positive submission is MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 07 Volunteer - form and validations');

const HEADING = 'Хочеш бути частиною нашої команди?';
const INTRO = 'Будь ласка, заповніть форму нижче';

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="email"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]').first();
const MSG_NAME = /дійсний Ім.я|valid/i; // 'Будь ласка, введіть дійсний Ім'я.'
const MSG_EMAIL = /дійсний ідентифікатор електронної пошти|valid email/i; // 'Введіть дійсний ідентифікатор електронної пошти'

/** Open the volunteer page and wait for the form. */
async function openForm(page) {
    await H.openPage(page, 'volunteer/');
    await expect(H.visible(page.getByRole('heading', { name: HEADING }))).toBeVisible({ timeout: 30000 });
    await form(page).waitFor({ state: 'visible', timeout: 30000 });
    await H.waitForHydration(page, 'form button[type="submit"]');
    return form(page);
}

async function pickAgeGroup(page, f, value = '25 - 29') {
    await f.getByRole('combobox').first().click();
    await page.getByRole('option', { name: value, exact: true }).click();
}

const FILLERS = [
    ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
    ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+380 67 123 4567')],
    ['Age Group', (f, page) => pickAgeGroup(page, f)],
    ['Interest department', (f) => f.locator('input[name="department"]').fill('IT')],
];

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Volunteer page', () => {
    test('HFN-UA-VOL-000 | Page shows the heading Хочеш бути частиною нашої команди? and the "fill in the form below" intro', async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        await expect(H.visible(page.getByRole('heading', { name: HEADING }))).toBeVisible({ timeout: 30000 });
        await expect(page.getByText(INTRO).first()).toBeVisible();
    });
});

test.describe('Volunteer form', () => {
    test(`HFN-UA-VOL-001 | Page shows the volunteer form with all fields (name, email, phone, age group, department)`, async ({ page }) => {
        const f = await openForm(page);
        for (const sel of ['input[name="name"]', 'input[name="email"]', 'input[type="tel"]', 'input[name="department"]']) {
            await expect(f.locator(sel).first(), sel).toBeVisible();
        }
        await expect(f.getByRole('combobox').first()).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });


    test('HFN-UA-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = await openForm(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
    });

    test('HFN-UA-VOL-003 | Empty submit shows required errors on all mandatory fields', async ({ page }) => {
        const f = await openForm(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-UA-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = await openForm(page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
            const before = await H.requiredErrors(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@x.com']) {
        test(`HFN-UA-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = await openForm(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: MSG_EMAIL })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-UA-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = await openForm(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: new RegExp(`${MSG_NAME.source}|${H.esc(H.MSG.required)}|обов.язковим`, "i") }).first()).toBeVisible();
        });
    }

    test('HFN-UA-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = await openForm(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/ua\/volunteer\/?$/);
    });

    test('HFN-UA-VOL-008 | Submit button is labelled in Ukrainian (НАДІСЛАТИ, like the contact form) [DEF-UA-VOL-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UA-VOL-1', 'The ua Volunteer form submit button is labelled in English "SUBMIT" while the rest of the form is Ukrainian (the contact form uses "НАДІСЛАТИ")');
        await openForm(page);
        await expect(submit(page)).toHaveText(/НАДІСЛАТИ/i);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
