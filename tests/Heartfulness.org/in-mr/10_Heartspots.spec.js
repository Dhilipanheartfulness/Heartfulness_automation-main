// HFN in-mr | Heartspots (find certified trainers / meditation centres) on https://heartfulness.org/in-mr/heartspots/
// Mirrors the in-en suite tests/Heartfulness.org/in-en/10_Heartspots.spec.js (same scenarios, IDs HFN-HS-xxx -> HFN-MR-HS-xxx):
//   search, radius, unit, result tabs, trainer + centre cards, paging, GET DIRECTIONS (दिशानिर्देश मिळवा),
//   VISIT WEBSITE (वेबसाइटला भेट द्या) and the "SEND A MESSAGE" (संदेश पाठवा) pop-up with all its field validations.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// PRODUCTION SAFETY: H.blockSubmissions() aborts every outgoing POST/PUT/PATCH/DELETE in this browser,
// so the pop-up form can never be submitted - the tests only exercise its validations.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-mr | 10 Heartspots - search, trainer & centre cards, Send a message pop-up');

const CITY = 'Chennai';
const CITY_OPTION = 'Chennai, Tamil Nadu, India';

// Hindi UI text on the in-mr Heartspots page (verified against the live DOM).
const T = {
    heading: 'जवळपास प्रमाणित प्रशिक्षक किंवा ध्यान केंद्र शोधा',
    placeholder: 'शोध स्थान',            // Search Location
    search: 'शोध',                     // SEARCH (aria-label stays "SEARCH")
    trainers: /^प्रशिक्षक/,              // TRAINERS(n)
    centres: /^ध्यान केंद्र/,             // MEDITATION CENTERS(n)
    sendMessage: 'संदेश पाठवा',       // SEND A MESSAGE
    directions: 'दिशानिर्देश मिळवा',       // GET DIRECTIONS
    website: 'वेबसाइटला भेट द्या',          // VISIT WEBSITE
    terms: 'अटी आणि शर्ती',            // Terms & Conditions
    // pop-up validation messages
    consent: 'कृपया अटी आणि शर्तींशी सहमत व्हा.',          // Please agree to the terms and conditions
    badName: 'प्रविष्ट केलेल्या नावात अवैध वर्ण आहेत.',            // Entered name has invalid characters
    badEmail: 'चुकीचा ईमेल',                            // Invalid Email
    badPhone: 'वैध फोन नंबर एंटर करा',               // Enter a valid phone number
    nameEmpty: 'नाव रिकामे नसावे',               // Name should not be empty
    emailEmpty: 'ईमेल रिकामा नसावा',              // Email should not be empty
};

const locationBox = (page) => page.getByPlaceholder(T.placeholder).filter({ visible: true }).first();
const tab = (page, re) => page.getByRole('tab', { name: re }).filter({ visible: true }).first();
const unit = (page) => page.getByRole('combobox').filter({ hasText: /^(KM|MILES)$/ }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first();
const radiusBox = (page) => page.locator('input[type="number"]').filter({ visible: true }).first();
const panel = (page) => page.getByRole('tabpanel').filter({ visible: true }).first();
const dialog = (page) => page.getByRole('dialog').filter({ visible: true }).first();
const count = async (page, re) => Number(((await tab(page, re).textContent()) || '').match(/\d+/)?.[0] || 0);

/** Type into the location box until Google place suggestions show the option (the Maps script loads late). */
async function typeLocation(page, typed, option) {
    await expect(async () => {
        await locationBox(page).fill('');
        await locationBox(page).click();
        await locationBox(page).pressSequentially(typed, { delay: 60 });
        await expect(page.locator('li', { hasText: option }).first()).toBeVisible({ timeout: 10000 });
    }, `Google place suggestion "${option}" should appear`).toPass({ timeout: 90000 });
}

async function searchCity(page, typed = CITY, option = CITY_OPTION) {
    // Suggestions only appear for real keystrokes (fill() does not trigger them).
    await typeLocation(page, typed, option);
    await page.locator('li', { hasText: option }).first().click();
    await expect(locationBox(page)).toHaveValue(option);
    // Wait for the place-details (lat/long) lookup to finish before searching.
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1500);
    // If the lat/long lookup was still pending, the first SEARCH returns 0 - press SEARCH again.
    await expect(async () => {
        await searchBtn(page).click();
        await expect.poll(() => count(page, T.trainers), { timeout: 12000, message: 'search should return trainers' }).toBeGreaterThan(0);
    }).toPass({ timeout: 40000 });
}

// ======================================================================================
test.describe('Heartspots - search', () => {
    test.beforeEach(async ({ page }) => { await H.blockSubmissions(page.context()); await H.openPage(page, 'heartspots/'); });

    test('HFN-MR-HS-001 | Page shows Marathi heading, location search, radius, unit, शोध and result tabs', async ({ page }) => {
        await expect(page.getByRole('heading', { name: T.heading }).first()).toBeVisible();
        await expect(locationBox(page)).toBeVisible();
        await expect(radiusBox(page)).toBeVisible();
        await expect(unit(page)).toHaveText('KM');
        await expect(searchBtn(page)).toBeVisible();
        await expect(searchBtn(page)).toHaveText(T.search);
        await expect(tab(page, /^प्रशिक्षक\(\d+\)$/)).toBeVisible();
        await expect(tab(page, /^ध्यान केंद्रे\(\d+\)$/)).toBeVisible();
    });

    test('HFN-MR-HS-002 | Location box shows Google place suggestions while typing', async ({ page }) => {
        await typeLocation(page, 'Hyderabad', 'Hyderabad, Telangana, India');
    });

    test('HFN-MR-HS-003 | Searching a city returns trainers and centres (counts > 0)', async ({ page }) => {
        await searchCity(page);
        expect(await count(page, T.trainers)).toBeGreaterThan(0);
        expect(await count(page, T.centres)).toBeGreaterThan(0);
        test.info().annotations.push({ type: 'link', description: `${CITY}: ${await tab(page, T.trainers).textContent()} / ${await tab(page, T.centres).textContent()}` });
    });

    test('HFN-MR-HS-004 | प्रशिक्षक / ध्यान केंद्र tabs switch the result list', async ({ page }) => {
        await searchCity(page);
        await tab(page, T.centres).click();
        await expect(tab(page, T.centres)).toHaveAttribute('aria-selected', 'true');
        await expect(panel(page).getByRole('button', { name: T.directions }).first()).toBeVisible(); // centre cards
        await tab(page, T.trainers).click();
        await expect(tab(page, T.trainers)).toHaveAttribute('aria-selected', 'true');
        await expect(panel(page).getByRole('button', { name: T.directions })).toHaveCount(0); // trainer cards have no directions
        await expect(panel(page).getByRole('button', { name: T.sendMessage }).first()).toBeVisible();
    });

    test('HFN-MR-HS-005 | Distance unit can be switched between KM and MILES', async ({ page }) => {
        await unit(page).click();
        await page.getByRole('option', { name: 'MILES', exact: true }).click();
        await expect(unit(page)).toHaveText('MILES');
    });

    test('HFN-MR-HS-006 | Radius field accepts numbers only', async ({ page }) => {
        const radius = radiusBox(page);
        await radius.fill('');
        await radius.pressSequentially('abc');
        await expect(radius).not.toHaveValue(/[a-z]/i);
        await radius.fill('25');
        await expect(radius).toHaveValue('25');
    });

    test('HFN-MR-HS-007 | Negative radius is not accepted', async ({ page }) => {
        const radius = radiusBox(page);
        await radius.fill('-5');
        await searchBtn(page).click();
        expect(Number(await radius.inputValue()), 'radius should be clamped / rejected when negative').toBeGreaterThanOrEqual(0);
    });

    test('HFN-MR-HS-008 | शोध (SEARCH) without a location does not crash', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await searchBtn(page).click();
        await expect(tab(page, /^प्रशिक्षक\(\d+\)$/)).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-MR-HS-009 | Gibberish location shows no suggestions', async ({ page }) => {
        await locationBox(page).click();
        await locationBox(page).pressSequentially('zzqqxxyy', { delay: 60 });
        await page.waitForTimeout(2500);
        await expect(page.locator('li.cursor-pointer').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-MR-HS-017 | A larger radius returns at least as many trainers as a smaller one', async ({ page }) => {
        await radiusBox(page).fill('1');
        await searchCity(page);
        const small = await count(page, T.trainers);
        await radiusBox(page).fill('25');
        await searchBtn(page).click();
        await expect.poll(() => count(page, T.trainers), { timeout: 30000 }).toBeGreaterThanOrEqual(small);
        test.info().annotations.push({ type: 'link', description: `radius 1 km: ${small} trainers, 25 km: ${await count(page, T.trainers)} trainers` });
    });
});

// ======================================================================================
test.describe('Heartspots - trainer and centre results', () => {
    test.beforeEach(async ({ page }) => { await H.blockSubmissions(page.context()); await H.openPage(page, 'heartspots/'); await searchCity(page); });

    test('HFN-MR-HS-010 | Trainer cards show name, distance and संदेश पाठवा, nearest first', async ({ page }) => {
        const text = await panel(page).innerText();
        const distances = [...text.matchAll(/([\d.]+)\s*KM/g)].map((m) => Number(m[1]));
        expect(distances.length, 'trainer cards with a distance').toBeGreaterThan(3);
        expect(distances, 'trainers should be sorted by distance (nearest first)').toEqual([...distances].sort((a, b) => a - b));
        expect(await panel(page).getByRole('button', { name: T.sendMessage }).count()).toBe(distances.length);
    });

    test('HFN-MR-HS-011 | Trainer list paging: › shows the next trainers, ‹ disabled on page 1 and returns', async ({ page }) => {
        const pager = panel(page).locator(`button:not(:has-text("${T.sendMessage}"))`);
        await expect(pager).toHaveCount(2);
        await expect(pager.first()).toBeDisabled(); // ‹ on the first page
        const first = (await panel(page).innerText()).split('\n')[0];
        await pager.nth(1).click();
        await expect.poll(async () => (await panel(page).innerText()).split('\n')[0], { message: '› should show the next page' }).not.toBe(first);
        await expect(pager.first()).toBeEnabled();
        await pager.first().click();
        await expect.poll(async () => (await panel(page).innerText()).split('\n')[0], { message: '‹ should return to page 1' }).toBe(first);
    });

    test('HFN-MR-HS-013 | Centre cards show name, day/time, phone, e-mail, address and their 3 buttons', async ({ page }) => {
        await tab(page, T.centres).click();
        const p = panel(page);
        await expect(p.locator('a[href^="tel:"]').first()).toBeVisible();
        await expect(p.locator('a[href^="mailto:"]').first()).toBeVisible();
        await expect(p.getByText(/\b(SUN|MON|TUE|WED|THU|FRI|SAT)\b/).first()).toBeVisible();
        await expect(p.getByText(/\d{1,2}:\d{2}\s*(AM|PM)/).first()).toBeVisible();
        for (const b of [T.directions, T.sendMessage]) await expect(p.getByRole('button', { name: b }).first()).toBeVisible();
        await expect(p.getByRole('link', { name: T.website }).first()).toBeVisible();
    });

    test('HFN-MR-HS-014 | Centre "दिशानिर्देश मिळवा" opens Google Maps directions (new tab, verified, closed)', async ({ page }) => {
        await tab(page, T.centres).click();
        const url = await H.verifyNewTab(page, panel(page).getByRole('button', { name: T.directions }).first(), /google\.[a-z.]+\/maps\/dir\/.*destination=-?\d+(\.\d+)?,-?\d+(\.\d+)?/);
        test.info().annotations.push({ type: 'link', description: `दिशानिर्देश मिळवा -> ${url}` });
    });

    test('HFN-MR-HS-015 | Centre "वेबसाइटला भेट द्या" opens the centre page (new tab, page loads, closed)', async ({ page }) => {
        await tab(page, T.centres).click();
        const url = await H.verifyNewTab(page, panel(page).getByRole('link', { name: T.website }).first(), /heartfulness\.org\/meditation-places\//);
        expect(await H.loadStatus(page.request, url), 'centre page should load').toBeLessThan(400);
    });

    test('HFN-MR-HS-016 | Centre phone numbers are tel: links and e-mails are mailto: links', async ({ page }) => {
        await tab(page, T.centres).click();
        await expect(panel(page).locator('a[href^="tel:"]').first()).toBeAttached({ timeout: 30000 }); // centre cards render a moment after the tab switch
        const tels = await panel(page).locator('a[href^="tel:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        const mails = await panel(page).locator('a[href^="mailto:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(tels.length).toBeGreaterThan(0);
        for (const t of tels) expect(t).toMatch(/^tel:\+?[\d\s-]{6,}$/);
        for (const m of mails) expect(m).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}$/i);
    });
});

// ======================================================================================
// "संदेश पाठवा" (SEND A MESSAGE) pop-up - every field validated; the form is NEVER submitted (H.blockSubmissions).
test.describe('Heartspots - संदेश पाठवा pop-up (validations only, never submitted)', () => {
    let attempts;
    let fromIndex = 0;
    test.beforeEach(async ({ page }) => {
        attempts = await H.blockSubmissions(page.context());
        fromIndex = attempts.length; // only count requests made during THIS scenario
        await H.openPage(page, 'heartspots/');
        await searchCity(page);
        await panel(page).getByRole('button', { name: T.sendMessage }).first().click(); // first trainer
        await expect(dialog(page)).toBeVisible();
    });
    const field = (page, name) => dialog(page).locator(`input[name="${name}"], textarea[name="${name}"]`);
    const submit = (page) => dialog(page).locator('button').filter({ hasText: 'सबमिट करा' }).first(); // "Submit"
    /** After every pop-up scenario: nothing may have been sent to the server. */
    const noSubmission = () => {
        const mine = attempts.slice(fromIndex);
        if (mine.length) test.info().annotations.push({ type: 'blocked', description: mine.join(' | ') });
        expect(mine.filter((u) => /heartspot|heartfulness|message|contact|enquiry/i.test(u)), 'no form submission may reach production').toEqual([]);
    };

    test('HFN-MR-HS-020 | Trainer "संदेश पाठवा" opens the pop-up with all fields', async ({ page }) => {
        const d = dialog(page);
        await expect(d.getByText(T.sendMessage).first()).toBeVisible();
        await expect(d.getByText(/टीमकडून पडताळणी केल्यानंतर पाठवला जाईल/)).toBeVisible();
        for (const l of ['नाव*', 'ईमेल पत्ता*', 'फोन नंबर', 'स्थान', 'तुमचा संदेश', T.terms]) {
            await expect(d.getByText(l, { exact: false }).first()).toBeVisible();
        }
        for (const n of ['name', 'email', 'location', 'message']) await expect(field(page, n)).toBeVisible();
        await expect(d.locator('input[type="tel"]')).toBeVisible({ timeout: 30000 }); // the phone widget mounts last
        await expect(d.getByRole('checkbox')).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-MR-HS-021 | Empty सबमिट करा shows the consent error and keeps the pop-up open', async ({ page }) => {
        await submit(page).click();
        await expect(dialog(page).getByText(T.consent)).toBeVisible();
        await expect(dialog(page)).toBeVisible();
        noSubmission();
    });

    for (const v of ['12@@', '12345', 'Test123']) {
        test(`HFN-MR-HS-022 | Invalid Name "${v}" shows "${T.badName}"`, async ({ page }) => {
            await field(page, 'name').fill(v);
            await submit(page).click();
            await expect(dialog(page).getByText(T.badName)).toBeVisible();
            noSubmission();
        });
    }
    test('HFN-MR-HS-022 | Blank Name "    " (spaces only) is rejected', async ({ page }) => {
        await field(page, 'name').fill('    ');
        await submit(page).click();
        await expect(dialog(page).getByText(new RegExp(`${T.badName}|${T.nameEmpty}`)).first()).toBeVisible();
        noSubmission();
    });

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-MR-HS-023 | Invalid Email "${v}" shows "${T.badEmail}"`, async ({ page }) => {
            await field(page, 'email').fill(v);
            await submit(page).click();
            await expect(dialog(page).getByText(T.badEmail, { exact: true })).toBeVisible();
            noSubmission();
        });
    }

    test('HFN-MR-HS-024 | Valid Name and Email, consent not ticked -> only the consent error', async ({ page }) => {
        await field(page, 'name').fill('Test Automation');
        await field(page, 'email').fill('qa.automation@example.com');
        await submit(page).click();
        await expect(dialog(page).getByText(T.consent)).toBeVisible();
        await expect(dialog(page).getByText(new RegExp(`${T.badName}|^${T.badEmail}$|${T.nameEmpty}|${T.emailEmpty}`))).toHaveCount(0);
        noSubmission();
    });

    test('HFN-MR-HS-025 | Mandatory नाव* and ईमेल पत्ता* show a "must not be empty" message when left empty', async ({ page }) => {
        await dialog(page).getByRole('checkbox').check();
        await submit(page).click();
        await page.waitForTimeout(1500);
        noSubmission();
        await expect(dialog(page).getByText(T.nameEmpty)).toBeVisible({ timeout: 3000 });
        await expect(dialog(page).getByText(T.emailEmpty)).toBeVisible({ timeout: 3000 });
    });

    test('HFN-MR-HS-026 | Phone: letters are ignored and an invalid number shows "वैध फोन नंबर एंटर करा"', async ({ page }) => {
        const tel = dialog(page).locator('input[type="tel"]');
        await tel.click();
        await tel.pressSequentially('abc');
        await expect(tel).not.toHaveValue(/[a-z]/i);
        await tel.pressSequentially('12');
        await field(page, 'name').fill('Test Automation');
        await submit(page).click();
        await expect(dialog(page).getByText(T.badPhone)).toBeVisible();
        noSubmission();
    });

    test('HFN-MR-HS-027 | Phone country-code picker opens and changes the dial code', async ({ page }) => {
        await dialog(page).locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="us"]').first().click();
        await expect(dialog(page).locator('input[type="tel"]')).toHaveValue(/^\+1/);
    });

    test('HFN-MR-HS-028 | Optional स्थान and तुमचा संदेश accept text without errors', async ({ page }) => {
        await field(page, 'location').fill('Chennai');
        await field(page, 'message').fill('Automation validation check - please ignore (never submitted)');
        await expect(field(page, 'location')).toHaveValue('Chennai');
        await submit(page).click();
        await expect(dialog(page).getByText(new RegExp(`${T.badName}|^${T.badEmail}$|${T.badPhone}`))).toHaveCount(0);
        noSubmission();
    });

    test('HFN-MR-HS-029 | Consent checkbox toggles and "अटी आणि शर्ती" opens in a new tab (verified, closed)', async ({ page }) => {
        const cb = dialog(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
        const url = await H.verifyNewTab(page, dialog(page).getByRole('link', { name: T.terms }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
        await expect(dialog(page)).toBeVisible(); // pop-up still open after the tab is closed
    });

    test('HFN-MR-HS-030 | Fully valid form + consent, without reCAPTCHA, is NOT submitted', async ({ page }) => {
        await field(page, 'name').fill('Test Automation');
        await field(page, 'email').fill('qa.automation@example.com');
        await field(page, 'location').fill('Chennai');
        await field(page, 'message').fill('Automation validation check - please ignore (never submitted)');
        await dialog(page).getByRole('checkbox').check();
        await submit(page).click();
        await page.waitForTimeout(2000);
        await expect(dialog(page)).toBeVisible(); // stays open - nothing sent
        await expect(page.getByText(/message (has been )?sent|thank you|धन्यवाद|संदेश पाठवला/i)).toHaveCount(0);
        noSubmission();
    });

    test('HFN-MR-HS-034 | Pop-up text spells "हार्टस्पॉट्स" (Heartspots) correctly [DEF-MR-HS-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-HS-1', 'संदेश पाठवा pop-up says "हियरस्पॉट्स टीमकडून" ("Hearspots" - same typo as in-en DEF-020) instead of "हार्टस्पॉट्स टीमकडून"');
        await expect(dialog(page).getByText(/हार्टस्पॉट्स टीमकडून पडताळणी/)).toBeVisible({ timeout: 3000 });
    });

    test('HFN-MR-HS-031 | Pop-up closes with the X button', async ({ page }) => {
        await dialog(page).locator('button.absolute').first().click();
        await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-MR-HS-032 | Pop-up closes with Escape', async ({ page }) => {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-MR-HS-033 | Centre "संदेश पाठवा" opens the same pop-up and validates (invalid email, consent)', async ({ page }) => {
        await page.keyboard.press('Escape'); // close the trainer pop-up opened in beforeEach
        await tab(page, T.centres).click();
        await panel(page).getByRole('button', { name: T.sendMessage }).first().click();
        await expect(dialog(page)).toBeVisible();
        await expect(dialog(page).getByText(/टीमकडून पडताळणी केल्यानंतर पाठवला जाईल/)).toBeVisible();
        await field(page, 'email').fill('abc@');
        await submit(page).click();
        await expect(dialog(page).getByText(T.badEmail, { exact: true })).toBeVisible();
        await expect(dialog(page).getByText(T.consent)).toBeVisible();
        noSubmission();
        await page.keyboard.press('Escape');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
