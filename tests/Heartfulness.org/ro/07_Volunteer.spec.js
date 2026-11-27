// HFN ro | Voluntar (Volunteer, "Vrei să faci parte din echipa noastră?") page: form and validations
// Mirrors the in-en suite tests/Heartfulness.org/in-en/07_Volunteer.spec.js (scenario HFN-VOL-xxx -> HFN-RO-VOL-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// ro specifics (verified on the live page, 27-Nov-2026): the ro page HAS the volunteer form: Nume* / E-mail* /
// Număr de telefon* (default India +91 [DEF-RO-VOL-3]) / Grupă de vârstă* (age group) / Departamentul voluntariat* (department)
// + reCAPTCHA / TRIMITE. Messages are Romanian ("Acest câmp este obligatoriu"). Empty submit = 6 errors.
// If the form ever disappears, every form scenario reports DEF-RO-VOL-1 (fields are located by their input names).
// Positive submission is MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 07 Volunteer - form and validations');

const HEADING = 'Vrei să faci parte din echipa noastră?';
const INTRO = 'Completează formularul de mai jos';
const NO_FORM = 'DEF-RO-VOL-1';
const NO_FORM_TEXT = 'The ro Volunteer page shows "Vrei să faci parte din echipa noastră?" and "Completează formularul de mai jos" (please fill in the form below) but renders NO form - nobody can apply as a volunteer on ro';

const form = (page) => page.locator('form').filter({ has: page.locator('input[name="email"]') }).first();
const submit = (page) => form(page).locator('button[type="submit"]').first();
const MSG_NAME = /Te rugăm să introduci|valid/i;
// the volunteer form shows Romanian messages (the contact form shows English ones)
const VOL_REQUIRED = 'Acest câmp este obligatoriu';
const VOL_EMAIL = 'Te rugăm să introduci un email valid';
const required = (f) => H.errors(f).filter({ hasText: VOL_REQUIRED });

/** Open the volunteer page and wait for the form; report DEF-RO-VOL-1 when the page has no form. */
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
    ['Phone Number', (f) => f.locator('input[type="tel"]').fill('+40 721 234 567')],
    ['Age Group', (f, page) => pickAgeGroup(page, f)],
    ['Interest department', (f) => f.locator('input[name="department"]').fill('IT')],
];

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

test.describe('Volunteer page', () => {
    test('HFN-RO-VOL-000 | Page shows the heading and the "fill in the form below" intro', async ({ page }) => {
        await H.openPage(page, 'volunteer/');
        await expect(H.visible(page.getByRole('heading', { name: HEADING }))).toBeVisible({ timeout: 30000 });
        await expect(page.getByText(INTRO).first()).toBeVisible();
    });
});

test.describe('Volunteer form', () => {
    test(`HFN-RO-VOL-001 | Page shows the volunteer form with all fields (name, email, phone, age group, department) [${NO_FORM}]`, async ({ page }) => {
        const f = await openForm(page);
        for (const sel of ['input[name="name"]', 'input[name="email"]', 'input[type="tel"]', 'input[name="department"]']) {
            await expect(f.locator(sel).first(), sel).toBeVisible();
        }
        await expect(f.getByRole('combobox').first()).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-RO-VOL-001b | Form has the consent checkbox (Terms of Use & Privacy Policy) [DEF-RO-VOL-2]', async ({ page }) => {
        const f = await openForm(page);
        H.knownDefect(test, 'DEF-RO-VOL-2', 'The ro Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy link (in-en asks for consent before sending personal data)');
        await expect(f.getByRole('checkbox')).toBeVisible({ timeout: 5000 });
    });

    test('HFN-RO-VOL-001c | Phone (Număr de telefon) defaults to the Romanian dial code +40 [DEF-RO-VOL-3]', async ({ page }) => {
        const f = await openForm(page);
        H.knownDefect(test, 'DEF-RO-VOL-3', 'The ro Volunteer form phone field defaults to India +91 (the ro contact form correctly defaults to +40)');
        await expect(f.locator('input[type="tel"]')).toHaveValue(/^\+40/, { timeout: 3000 });
    });

    test('HFN-RO-VOL-006b | A name with Romanian diacritics (Ștefan) is accepted [DEF-RO-VOL-4]', async ({ page }) => {
        const f = await openForm(page);
        H.knownDefect(test, 'DEF-RO-VOL-4', 'Volunteer Nume rejects names with Romanian diacritics: "Ștefan" gives "Te rugăm să introduci un Nume." (same as the contact form, DEF-RO-CWU-9)');
        await f.locator('input[name="name"]').fill('Ștefan');
        await submit(page).click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThan(0);
        await expect(H.errors(f).filter({ hasText: MSG_NAME })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-RO-VOL-002 | Age Group dropdown lists age bands starting at "10 - 14"', async ({ page }) => {
        const f = await openForm(page);
        await f.getByRole('combobox').first().click();
        await expect(page.getByRole('option', { name: '10 - 14', exact: true })).toBeVisible();
        expect(await page.getByRole('option').count()).toBeGreaterThanOrEqual(10);
    });

    test('HFN-RO-VOL-003 | Empty submit shows required errors on all mandatory fields', async ({ page }) => {
        const f = await openForm(page);
        await submit(page).click();
        await expect.poll(() => required(f).count()).toBeGreaterThanOrEqual(6);
    });

    for (const [name, fill] of FILLERS) {
        test(`HFN-RO-VOL-004 | "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = await openForm(page);
            await submit(page).click();
            await expect.poll(() => required(f).count()).toBeGreaterThanOrEqual(6);
            const before = await required(f).count();
            await fill(f, page);
            await submit(page).click();
            await expect.poll(() => required(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(before - 1);
        });
    }

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@x.com']) {
        test(`HFN-RO-VOL-005 | Invalid email "${v}" is rejected`, async ({ page }) => {
            const f = await openForm(page);
            await f.locator('input[name="email"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: VOL_EMAIL })).toHaveCount(1);
        });
    }

    for (const v of ['12345', '@@##', '   ']) {
        test(`HFN-RO-VOL-006 | Invalid Name "${v}" is rejected`, async ({ page }) => {
            const f = await openForm(page);
            await f.locator('input[name="name"]').fill(v);
            await submit(page).click();
            await expect(H.errors(f).filter({ hasText: new RegExp(`${MSG_NAME.source}|${H.esc(H.MSG.required)}`, 'i') }).first()).toBeVisible();
        });
    }

    test('HFN-RO-VOL-007 | All fields except reCAPTCHA -> only the reCAPTCHA error remains, no success', async ({ page }) => {
        const f = await openForm(page);
        for (const [, fill] of FILLERS) await fill(f, page);
        await submit(page).click();
        await expect.poll(() => required(f).count()).toBe(1);
        await expect(page).toHaveURL(/\/ro\/volunteer\/?$/);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
