// HFN uk | Connect With Us (https://www.heartfulness.uk/connect-with-us): Wix contact form - fields, required-field messages,
// e-mail / phone / name validation, interest checkboxes, over-18 confirmation. Mirrors in-en 06_ConnectWithUs (HFN-CWU-xxx).
// NEVER submits a valid form: every form-submission request is blocked, and only empty / invalid data is sent to the
// client-side validation. A real (positive) submission is a MANUAL test case.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/06_ConnectWithUs.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 06 Connect With Us - form fields and validations');

const form = (page) => page.locator('form').first();
const submit = (page) => page.getByRole('button', { name: 'SUBMIT MESSAGE' });
const field = (page, name) => form(page).getByRole('textbox', { name: new RegExp(`^${name}`) }).first();
/** Visible error messages of the form (Wix renders each message twice - one for screen readers - so de-duplicate). */
const errors = async (page) => [...new Set((await form(page).locator('[id*="error"], [role="alert"]').filter({ visible: true }).allInnerTexts()).map((t) => t.trim()).filter(Boolean))];

const REQUIRED = ['First name', 'Last name', 'Email', 'Phone', 'City', 'Postcode'];
const INTERESTS = [/attended a Heartfulness workshop/, /attend a Heartfulness introductory session/];
// Removed from the live form on 07-Dec-2026 (the form now has 2 interests + over-18). Still checked when present;
// when missing, the report carries a note instead of a failure.
const OPTIONAL_INTERESTS = [/contact a trainer and experience meditation/];

/** Block every request that could submit the form (the suite must never send data to production). */
async function blockSubmissions(context, sent) {
    await context.route(/_api\/(wix-forms|form-submission|forms)|forms\.wix|submit/i, (route) => { sent.push(route.request().url()); return route.abort(); });
}

/** Wix drops text typed before the form has hydrated: type into the (optional) Message box until the value sticks, then clear it. */
async function formReady(page) {
    const f = form(page).locator('textarea').first();
    await expect(async () => { await f.fill('x'); await expect(f).toHaveValue('x', { timeout: 1500 }); }, 'form should accept typing').toPass({ timeout: 45000 });
    await f.fill('');
}

async function emptySubmit(page) {
    await H.scrollTo(submit(page));
    await expect(async () => { // a click before Wix has hydrated is ignored
        await submit(page).click({ timeout: 10000 });
        await expect.poll(async () => (await errors(page)).length, { timeout: 4000 }).toBeGreaterThan(0);
    }, 'empty submit should show the required-field messages').toPass({ timeout: 45000 });
}

test.describe('Connect With Us - form', () => {
    const sent = [];
    test.beforeEach(async ({ page, context }) => { await blockSubmissions(context, sent); await H.openPage(page, 'connect-with-us'); await formReady(page); });

    test('HFN-UK-CWU-001 | Page shows the form with all fields, interest checkboxes, over-18 confirmation and SUBMIT MESSAGE', async ({ page }) => {
        await expect(page.getByRole('heading', { name: /Connect with us/i }).first()).toBeVisible();
        const f = form(page);
        for (const name of [...REQUIRED, 'Message']) await expect(f.getByText(new RegExp(`^${name}\\*?$`)).first(), name).toBeVisible();
        for (const i of INTERESTS) await expect(f.getByText(i).first()).toBeVisible();
        for (const i of OPTIONAL_INTERESTS) {
            if (await f.getByText(i).count()) await expect(f.getByText(i).first()).toBeVisible();
            else test.info().annotations.push({ type: 'note', description: `Connect with us: interest option ${i.source} is no longer on the form (removed 07-Dec-2026)` });
        }
        await expect(f.getByText(/I confirm I am over 18 years old/)).toBeVisible();
        await expect(page.getByRole('button', { name: /Select a country code/ }).first()).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-UK-CWU-002 | Required fields are marked with *', async ({ page }) => {
        for (const name of REQUIRED) await expect(form(page).getByText(`${name}*`, { exact: true }).first(), `${name}*`).toBeVisible();
    });

    test('HFN-UK-CWU-003 | Empty submit shows a required message for every mandatory field; nothing is sent', async ({ page }) => {
        const from = sent.length;
        await H.scrollTo(submit(page));
        // Wix may redraw the form shortly after it loads (the messages vanish): submit and check everything together, retried.
        await expect(async () => {
            await submit(page).click({ timeout: 10000 });
            for (const name of ['First name', 'Last name', 'Email', 'Phone']) await expect(field(page, name), `${name} flagged invalid`).toHaveAttribute('aria-invalid', 'true', { timeout: 4000 });
            const msgs = await errors(page);
            for (const m of [/Enter a first name/, /Enter a last name/, /Enter an email address/, /Enter a phone number/, /Enter an address/]) {
                expect(msgs.some((t) => m.test(t)), `message ${m} in: ${msgs.join(' | ')}`).toBe(true);
            }
        }, 'empty submit should flag every mandatory field').toPass({ timeout: 60000 });
        expect(sent.slice(from).filter((u) => !/frog\.wix\.com/.test(u)), 'no submission may be sent').toEqual([]);
    });

    test('HFN-UK-CWU-004 | City and Postcode show their own required message [DEF-UK-CWU-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-CWU-1', 'Connect With Us: empty City and Postcode both show "Enter an address." - not a message naming the field (e.g. "Enter a city." / "Enter a postcode.")');
        await emptySubmit(page);
        const msgs = await errors(page);
        expect(msgs.some((t) => /city/i.test(t)), `City message in: ${msgs.join(' | ')}`).toBe(true);
        expect(msgs.some((t) => /post ?code/i.test(t)), `Postcode message in: ${msgs.join(' | ')}`).toBe(true);
    });

    const INVALID_EMAILS = ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com'];
    INVALID_EMAILS.forEach((email, i) => {
        const defect = email === '@domain.com';
        test(`HFN-UK-CWU-0${10 + i} | Email "${email}" is rejected${defect ? ' [DEF-UK-CWU-4]' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, 'DEF-UK-CWU-4', 'Connect With Us: the email "@domain.com" (no name before the @) is accepted as valid - no email error and the field is not flagged');
            const input = field(page, 'Email');
            await H.scrollTo(submit(page));
            // The form can redraw just after loading and wipe the typed value - an EMPTY email also shows "Enter an email
            // address." So: re-type when lost, and judge only while the typed value is still in the field.
            let verdict;
            await expect(async () => {
                if ((await input.inputValue()) !== email) await input.fill(email);
                await submit(page).click({ timeout: 10000 });
                await expect.poll(async () => (await errors(page)).length, { timeout: 4000 }).toBeGreaterThan(0); // the submit was handled
                expect(await input.inputValue(), 'typed email still in the field').toBe(email);
                verdict = { invalid: (await input.getAttribute('aria-invalid')) === 'true', msgs: await errors(page) };
            }, 'submit with the typed email').toPass({ timeout: 60000 });
            expect(verdict.invalid && verdict.msgs.some((t) => /email address/i.test(t)), `"${email}" rejected (flagged: ${verdict.invalid}; messages: ${verdict.msgs.join(' | ')})`).toBe(true);
        });
    });

    test('HFN-UK-CWU-016 | A valid email clears the email error', async ({ page }) => {
        await emptySubmit(page);
        await field(page, 'Email').fill('qa.test@example.com');
        await field(page, 'Email').blur();
        await expect.poll(async () => (await errors(page)).some((t) => /email address/i.test(t))).toBe(false);
    });

    test('HFN-UK-CWU-017 | Phone with letters ("abc") is rejected with "Enter a valid phone number."', async ({ page }) => {
        const phone = field(page, 'Phone');
        await H.scrollTo(submit(page));
        await expect(async () => {
            // the form can redraw just after loading and drop the typed value: re-type it on every try
            if ((await phone.inputValue()) !== 'abc') await phone.fill('abc');
            await submit(page).click({ timeout: 10000 });
            await expect.poll(async () => (await errors(page)).some((t) => /valid phone number/i.test(t)), { timeout: 4000 }).toBe(true);
        }, 'phone error should show').toPass({ timeout: 45000 });
        await expect(phone).toHaveAttribute('aria-invalid', 'true');
    });

    test('HFN-UK-CWU-018 | Country-code picker opens a list of countries and a code can be chosen', async ({ page }) => {
        // The picker shows the chosen country as a flag (United Kingdom +44 is the default); the code is in the list.
        const picker = page.getByRole('button', { name: /Select a country code/ }).first();
        const open = async () => expect(async () => {
            await picker.click({ timeout: 10000 });
            await expect(page.getByRole('option').first()).toBeVisible({ timeout: 4000 });
        }, 'country list should open').toPass({ timeout: 45000 });
        const selected = page.locator('[role="option"][aria-selected="true"]');
        await open();
        expect(await page.getByRole('option').count(), 'countries listed').toBeGreaterThan(100);
        await expect(selected.first(), 'default country').toContainText('+44');
        const flag = await picker.locator('img').first().getAttribute('src');
        const other = page.getByRole('option').filter({ hasNotText: 'United Kingdom' }).first(); // the list renders lazily: take the first listed country
        const code = (await other.innerText()).match(/\+\d+/)[0];
        await other.click();
        await expect(picker.locator('img').first(), 'flag shows the chosen country').not.toHaveAttribute('src', flag);
        await open();
        await expect(selected.first()).toContainText(code);
        await page.keyboard.press('Escape');
    });

    test('HFN-UK-CWU-019 | Interest checkboxes and the over-18 confirmation can be ticked and unticked', async ({ page }) => {
        const boxes = form(page).getByRole('checkbox');
        const n = await boxes.count();
        // one per interest option + the over-18 confirmation (the number of interests can change - see OPTIONAL_INTERESTS)
        expect(n, 'checkboxes').toBeGreaterThanOrEqual(INTERESTS.length + 1);
        for (let i = 0; i < n; i++) {
            const b = boxes.nth(i);
            // a tick can be lost when the form redraws just after loading: retry each toggle
            await expect(async () => { await b.check({ force: true, timeout: 5000 }); await expect(b).toBeChecked({ timeout: 2000 }); }, `checkbox ${i + 1} ticks`).toPass({ timeout: 30000 });
            await expect(async () => { await b.uncheck({ force: true, timeout: 5000 }); await expect(b).not.toBeChecked({ timeout: 2000 }); }, `checkbox ${i + 1} unticks`).toPass({ timeout: 30000 });
        }
    });

    // Checked WITHOUT submitting: filling every field with valid data and submitting could really send the form.
    test('HFN-UK-CWU-020 | Over-18 confirmation is a required field [DEF-UK-CWU-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-CWU-3', 'Connect With Us: "I confirm I am over 18 years old" is not a required field (no required / aria-required, no * and no message on an empty submit) although the form collects personal data and offers trainer contact');
        await emptySubmit(page);
        const over18 = form(page).getByRole('checkbox').last();
        const required = await over18.evaluate((el) => el.required || el.getAttribute('aria-required') === 'true');
        const flagged = (await over18.getAttribute('aria-invalid')) === 'true' || (await errors(page)).some((t) => /18|confirm|check/i.test(t));
        expect(required || flagged, 'over-18 confirmation should be required (and flagged on an empty submit)').toBe(true);
    });

    test('HFN-UK-CWU-021 | Message box accepts multi-line text', async ({ page }) => {
        const msg = form(page).locator('textarea').first();
        await msg.fill('Line one\nLine two');
        await expect(msg).toHaveValue('Line one\nLine two');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
