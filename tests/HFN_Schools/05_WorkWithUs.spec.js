// HFN Schools (HIS) | 05 Work with Us - the 5-step teacher application: required fields, field validation, step navigation.
// SAFETY: every non-GET request is blocked (S.blockWrites), so the application is NEVER submitted to staging.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 05 Work with Us application');
test.use({ actionTimeout: 15000 });

const PHOTO = path.join(os.tmpdir(), 'his_test_photo.png');
fs.writeFileSync(PHOTO, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));

const VALID = { applicant_name: 'Testqa', place_of_birth: 'Hyderabad', nationality: 'Indian', mother_tongue: 'Telugu', blood_group: 'O+', aadhaar_no: '234567890123',
    phone_no: '9876543210', email_id: 'qa.test@example.com', street_address: 'Kanha Shanti Vanam', address_line_2: 'Chegur', city: 'Hyderabad', state_province_region: 'Telangana', zip_postal_code: '509325' };
const SELECTS = { post_applied_for: 1, work_as: 1, work_type: 1, gender: 1, country: 'India' };

const next = (page) => page.getByRole('button', { name: /^NEXT$/i }).click();
const field = (page, name) => page.locator(`[name="${name}"]`).first();
const dob = (page) => page.locator('.react-datepicker__input-container input').first();

/** Validation message(s) shown for a field (searched in the field's own block). */
async function errorOf(page, name) {
    // the message is a .error-message next to the input; only climb while the block holds this ONE field
    return field(page, name).evaluate((el) => {
        for (let p = el.parentElement, k = 0; p && k < 3; p = p.parentElement, k++) {
            if (p.querySelectorAll('input:not([type=hidden]),select,textarea').length > 1) break;
            const msgs = [...p.querySelectorAll('.error-message')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.trim()).filter(Boolean);
            if (msgs.length) return msgs.join(' | ');
        }
        return '';
    });
}

async function typeDob(page, value) {
    const d = dob(page);
    await d.click();
    await d.fill('');
    await d.type(value);
    await page.keyboard.press('Enter');
    await page.locator('h1').first().click();
}

async function fillStep1(page) {
    for (const [n, v] of Object.entries(SELECTS)) await field(page, n).selectOption(typeof v === 'number' ? { index: v } : { label: v });
    await field(page, 'image').setInputFiles(PHOTO);
    for (const [n, v] of Object.entries(VALID)) await field(page, n).fill(v);
    await typeDob(page, '01/15/1990');
}

/** Type a value, press NEXT, return the field's message. */
async function tryValue(page, name, value) {
    await field(page, name).fill(value);
    await next(page);
    await page.waitForTimeout(400);
    return errorOf(page, name);
}

test.describe('Work with Us', () => {
    test.beforeEach(async ({ page, context }) => {
        await S.blockWrites(context);
        await S.openHIS(page, '/work-with-us/');
        await expect(field(page, 'applicant_name')).toBeVisible();
    });

    test(T('HIS-WWU-101'), async ({ page }) => {
        // stepper labels read "1 BASIC INFO", "2 QUALIFICATION INFO" ...
        for (const [i, s] of ['BASIC INFO', 'QUALIFICATION INFO', 'WORK EXPERIENCE', 'GENERAL INFO', 'TERMS & DECLARATION'].entries()) {
            await expect(page.getByText(new RegExp(`^\\s*${i + 1}?\\s*${H.esc(s)}\\s*$`)).filter({ visible: true }).first(), s).toBeVisible();
        }
        await expect(page.getByRole('button', { name: /^NEXT$/i })).toBeVisible();
    });

    test(T('HIS-WWU-102'), async ({ page }) => {
        await next(page);
        await expect(page.getByText('Please fill out all required fields before proceeding.')).toBeVisible();
        const required = await page.getByText('This field is required.', { exact: true }).filter({ visible: true }).count();
        expect(required, 'required messages on an empty step 1').toBeGreaterThanOrEqual(17);
        await expect(field(page, 'applicant_name'), 'still on step 1').toBeVisible();
        for (const n of ['applicant_name', 'email_id', 'phone_no', 'aadhaar_no', 'nationality', 'work_as', 'gender']) {
            expect(await errorOf(page, n), `${n} message`).toMatch(/required/i);
        }
    });

    test(T('HIS-WWU-103'), async ({ page }) => {
        for (const v of ['Test123', '12345', '@@##']) expect(await tryValue(page, 'applicant_name', v), `Name "${v}"`).toMatch(/Enter alphabets only/);
    });

    test(T('HIS-WWU-104'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-4'));
        const res = {};
        for (const v of ['Testqa Kumar', "Mary-Ann O'Neil", 'K. Ramesh']) res[v] = await tryValue(page, 'applicant_name', v);
        expect(res, 'real names must be accepted').toEqual({ 'Testqa Kumar': '', "Mary-Ann O'Neil": '', 'K. Ramesh': '' });
    });

    test(T('HIS-WWU-105'), async ({ page }) => {
        for (const v of ['abc', 'abc@', 'abc@x']) expect(await tryValue(page, 'email_id', v), `Email "${v}"`).toMatch(/Enter valid Email/);
        expect(await tryValue(page, 'email_id', 'qa.test@example.com')).not.toMatch(/valid Email/);
    });

    test(T('HIS-WWU-106'), async ({ page }) => {
        for (const v of ['123', 'abcdefghij', '98765432101234']) expect(await tryValue(page, 'phone_no', v), `Phone "${v}"`).toMatch(/Enter valid Phone Number/);
        expect(await tryValue(page, 'phone_no', '9876543210')).not.toMatch(/valid Phone/);
    });

    test(T('HIS-WWU-107'), async ({ page }) => {
        for (const v of ['1234', 'abcd', '1234567890123']) expect(await tryValue(page, 'aadhaar_no', v), `Aadhaar "${v}"`).toMatch(/Enter valid Aadhaar Number/);
        expect(await tryValue(page, 'aadhaar_no', '234567890123')).not.toMatch(/valid Aadhaar/);
    });

    test(T('HIS-WWU-108'), async ({ page }) => {
        expect(await tryValue(page, 'nationality', '1234')).toMatch(/Enter alphabets only/);
        expect(await tryValue(page, 'mother_tongue', '99')).toMatch(/Enter alphabets only/);
    });

    test(T('HIS-WWU-109'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-3'));
        expect(await tryValue(page, 'zip_postal_code', 'abc'), 'Zip "abc"').toMatch(/valid|digit|number/i);
    });

    test(T('HIS-WWU-110'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-3'));
        expect(await tryValue(page, 'city', '123'), 'City "123"').toMatch(/valid|alphabet/i);
    });

    test(T('HIS-WWU-111'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-3'));
        expect(await tryValue(page, 'blood_group', 'ZZ9'), 'Blood group "ZZ9"').toMatch(/valid|blood/i);
    });

    test(T('HIS-WWU-112'), async ({ page }) => {
        await dob(page).click();
        await expect(page.locator('.react-datepicker').first()).toBeVisible();
        await typeDob(page, '01/15/1990');
        await expect(dob(page)).toHaveValue('15-01-1990');
    });

    test(T('HIS-WWU-113'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-5'));
        // a teacher applicant cannot be a 5-year-old: the date picker has no maximum date
        const y = new Date().getFullYear() - 5;
        await typeDob(page, `01/15/${y}`);
        expect(await dob(page).inputValue()).toBe(`15-01-${y}`);
        await next(page);
        await page.waitForTimeout(400);
        const msg = await dob(page).evaluate((e) => ([...e.closest('.react-datepicker-wrapper').parentElement.querySelectorAll('.error-message')].map((m) => m.innerText).join(' | ')));
        expect(msg, `DOB 15-01-${y} (age 5) must be rejected`).toMatch(/valid|age|18/i);
    });

    test(T('HIS-WWU-114'), async ({ page }) => {
        const opts = async (n) => (await field(page, n).locator('option').allInnerTexts()).map((t) => t.trim());
        expect(await opts('post_applied_for')).toEqual(expect.arrayContaining(['K.G', 'Lower Primary ( I - IV )', 'Upper Primary ( V - VIII )']));
        expect(await opts('work_as')).toEqual(expect.arrayContaining(['Regular Teacher ( Appointed)', 'Volunteer']));
        expect(await opts('work_type')).toEqual(expect.arrayContaining(['Full Time', 'Part Time', 'Contract']));
        expect(await opts('gender')).toEqual(expect.arrayContaining(['MALE', 'FEMALE', 'OTHER']));
        expect((await opts('country')).length).toBeGreaterThan(150);
        expect(await opts('country')).toContain('India');
    });

    test(T('HIS-WWU-115'), async ({ page }) => {
        await field(page, 'image').setInputFiles(PHOTO);
        await next(page);
        expect(await errorOf(page, 'image')).not.toMatch(/required|invalid/i);
    });
});

// Steps 2-5: one flow that walks the application (each scenario builds on the previous page state).
test.describe('Work with Us - steps', () => {
    test(T('HIS-WWU-116'), async ({ page, context }) => {
        await S.blockWrites(context);
        await S.openHIS(page, '/work-with-us/');
        await fillStep1(page);
        await next(page);
        await expect(field(page, 'subject1')).toBeAttached({ timeout: 15000 });
        expect(await page.locator('input[name^="subject"]').count()).toBe(14);
        for (const n of ['inter_year_of_passing', 'graduation_year_of_passing', 'post_graduation_year_of_passing', 'professional_year_of_passing']) await expect(field(page, n)).toBeVisible();
    });

    test(T('HIS-WWU-117'), async ({ page }) => {
        await page.getByRole('button', { name: /^PREVIOUS$/i }).click();
        await expect(field(page, 'applicant_name')).toHaveValue(VALID.applicant_name);
        await expect(field(page, 'email_id')).toHaveValue(VALID.email_id);
        await next(page);
        await expect(field(page, 'subject1')).toBeAttached();
    });

    test(T('HIS-WWU-118'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-3'));
        await field(page, 'inter_year_of_passing').fill('abcd');
        await next(page);
        await page.waitForTimeout(600);
        const movedOn = await field(page, 'total_years_of_experience').isVisible();
        if (movedOn) await page.getByRole('button', { name: /^PREVIOUS$/i }).click();   // back to step 2 so the walk continues
        else expect(await errorOf(page, 'inter_year_of_passing'), 'Year of passing "abcd"').toMatch(/valid|year|digit/i);
        expect(movedOn, 'Year of passing "abcd" was accepted - NEXT moved on to step 3').toBe(false);
    });

    test(T('HIS-WWU-119'), async ({ page }) => {
        if (await field(page, 'inter_year_of_passing').isVisible()) { await field(page, 'inter_year_of_passing').fill(''); await next(page); }
        await expect(field(page, 'total_years_of_experience')).toBeVisible({ timeout: 15000 });
        for (const n of ['first_school_institution_address', 'forth_work_experience', 'academics_achievements', 'sports_achievements', 'proficiency_in_computers']) await expect(field(page, n)).toBeVisible();
        expect((await field(page, 'no_of_languages').locator('option').allInnerTexts()).map((t) => t.trim())).toEqual(expect.arrayContaining(['One', 'Two', 'Three', 'Four']));
    });

    test(T('HIS-WWU-120'), async ({ page }) => {
        await next(page);
        await expect(field(page, 'marital_status')).toBeVisible({ timeout: 15000 });
        for (const who of ['father', 'mother', 'spouse']) for (const f of ['qualification', 'occupation', 'designation', 'organisation', 'mobile', 'email']) await expect(field(page, `${who}_${f}`)).toBeVisible();
    });

    test(T('HIS-WWU-121'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-6'));
        await field(page, 'father_email').fill('abc');
        await field(page, 'father_mobile').fill('12');
        await next(page);
        await page.waitForTimeout(600);
        const movedOn = await field(page, 'apply_place').isVisible();
        if (movedOn) await page.getByRole('button', { name: /^PREVIOUS$/i }).click();   // back to step 4 so the walk continues
        const res = movedOn ? { movedOn } : { email: await errorOf(page, 'father_email'), mobile: await errorOf(page, 'father_mobile') };
        expect(res).toEqual({ email: expect.stringMatching(/valid/i), mobile: expect.stringMatching(/valid/i) });
    });

    test(T('HIS-WWU-122'), async ({ page }) => {
        if (await field(page, 'father_email').isVisible()) { await field(page, 'father_email').fill(''); await field(page, 'father_mobile').fill(''); await next(page); }
        await expect(field(page, 'apply_place')).toBeVisible({ timeout: 15000 });
        await expect(field(page, 'declaration')).toBeAttached();
        await expect(field(page, 'consent')).toBeAttached();
        await expect(page.getByText(/I agree to the terms of use & privacy policy/i)).toBeVisible();
        await expect(page.getByRole('button', { name: /^SUBMIT$/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /^PREVIOUS$/i })).toBeVisible();
    });

    test(T('HIS-WWU-123'), async ({ page, context }) => {
        const sent = [];
        context.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
        await page.getByRole('button', { name: /^SUBMIT$/i }).click(); // empty step 5 - must be blocked by validation (and writes are blocked anyway)
        await page.waitForTimeout(1500);
        expect(await page.getByText(/required/i).filter({ visible: true }).count(), 'required messages on an empty step 5').toBeGreaterThanOrEqual(2);
        expect(sent, 'no request may be sent for an invalid application').toEqual([]);
        await expect(page.getByRole('button', { name: /^SUBMIT$/i })).toBeVisible();
    });
});

test.describe('Work with Us - console', () => {
    test(T('HIS-WWU-124'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-WWU-1'));
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
        await S.openHIS(page, '/work-with-us/');
        await page.waitForTimeout(3000);
        expect(errors).toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
