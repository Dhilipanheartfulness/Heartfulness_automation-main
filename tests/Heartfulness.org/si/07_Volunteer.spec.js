// HFN si | Prostovoljec (Volunteer, "Želite biti del naše ekipe?") page: form and validations
// Mirrors the in-en suite tests/Heartfulness.org/in-en/07_Volunteer.spec.js (scenario HFN-VOL-xxx -> HFN-SI-VOL-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// si specifics (verified on the live page, 24-Nov-2026): unlike jp, the si page HAS the volunteer form: Ime* / E-poštni naslov* /
// Telefonska številka* / Starostna skupina* (age group) / Oddelek za prostovoljstvo* (department) + reCAPTCHA / PREDLOŽI.
// If the form ever disappears, every form scenario reports DEF-SI-VOL-1 (fields are located by their input names).
// Positive submission is MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 07 Volunteer - form and validations');

const HEADING = 'Želite biti del naše ekipe?';
const INTRO = 'Prosimo izpolnite spodnji obrazec';
const NO_FORM = 'DEF-SI-VOL-1';
const NO_FORM_TEXT = 'The si Volunteer page shows "Želite biti del naše ekipe?" and "Prosimo izpolnite spodnji obrazec" (please fill in the form below) but renders NO form - nobody can apply as a volunteer on si';

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="email"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]').first();
const MSG_NAME = /veljavn|valid/i;

/** Open the volunteer page and wait for the form; report DEF-SI-VOL-1 when the page has no form. */
async function openForm(page) {
    await H.openPage(page, 'volunteer/');
    await expect(H.visible(page.getByRole('heading', { name: HEADING }))).toBeVisible({ timeout: 30000 });
    const shown = await form(page).waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
    if (!shown) {
        H.knownDefect(test, NO_FORM, NO_FORM_TEXT);
        throw new Error(`${NO_FORM}: ${NO_FORM_TEXT}`);
    }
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
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+386 41 123 456')],
    ['Age Group', (f, page) => pickAgeGroup(page, f)],
    ['Interest department', (f) => f.locator('input[name="department"]').fill('IT')],
];

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Volunteer page', () => {
    test('HFN-SI-VOL-000 | Page shows the heading and the "fill in the form below" intro', async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        await expect(H.visible(page.getByRole('heading', { name: HEADING }))).toBeVisible({ timeout: 30000 });
        await expect(page.getByText(INTRO).first()).toBeVisible();
    });
});

test.describe('Volunteer form', () => {
    test(`HFN-SI-VOL-001 | Page shows the volunteer form with all fields (name, email, phone, age group, department) [${NO_FORM}]`, async ({ page }) => {
        const f = await openForm(page);
        for (const sel of ['input[name="name"]', 'input[name="email"]', 'input[type="tel"]', 'input[name="department"]']) {
            await expect(f.locator(sel).first(), sel).toBeVisible();
        }
        await expect(f.getByRole('combobox').first()).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-SI-VOL-001b | Form has the consent checkbox (Terms of Use & Privacy Policy) [DEF-SI-VOL-2]', async ({ page }) => {
        const f = await openForm(page);
        H.knownDefect(test, 'DEF-SI-VOL-2', 'The si Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy link (in-en asks for consent before sending personal data)');
        await expect(f.getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-SI-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = await openForm(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
    });

    test('HFN-SI-VOL-003 | Empty submit shows required errors on all mandatory fields', async ({ page }) => {
        const f = await openForm(page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-SI-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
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
        test(`HFN-SI-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = await openForm(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-SI-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = await openForm(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: new RegExp(`${MSG_NAME.source}|${H.esc(H.MSG.required)}`, 'i') }).first()).toBeVisible();
        });
    }

    test('HFN-SI-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = await openForm(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/si\/volunteer\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
