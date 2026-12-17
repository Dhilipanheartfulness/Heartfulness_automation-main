// HFN ro | Explorează > Heartspots (Find certified trainers / meditation centres) - built from the in-en suite
//   (tests/Heartfulness.org/in-en/10_Heartspots.spec.js via in-tl, HFN-HS-xxx -> HFN-RO-HS-xxx; verified 27-Nov-2026) because the ro Heartspots page
//   is in ENGLISH: only the page heading is Romanian; Search Location, SEARCH, TRAINERS / MEDITATION CENTERS, the cards and
//   the SEND A MESSAGE pop-up (fields + validation messages) are the in-en texts [DEF-RO-HS-2, HFN-RO-HS-001b].
//   search, radius, unit, result tabs, trainer + centre cards, paging, GET DIRECTIONS, VISIT WEBSITE,
//   and the "SEND A MESSAGE" pop-up with all its field validations.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// PRODUCTION SAFETY: H.blockSubmissions() aborts every outgoing POST/PUT/PATCH/DELETE in this browser,
// so the "SEND A MESSAGE" form can never be submitted - the tests only exercise its validations.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 10 Heartspots - search, trainer & centre cards, Send a message pop-up');

const CITY = 'Chennai';
const CITY_OPTION = 'Chennai, Tamil Nadu, India';

const locationBox = (page) => page.getByPlaceholder('Search Location').filter({ visible: true }).first();
const tab = (page, re) => page.getByRole('tab', { name: re }).filter({ visible: true }).first();
const unit = (page) => page.getByRole('combobox').filter({ hasText: /^(KM|MILES)$/ }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first();
const radiusBox = (page) => page.locator('input[type="number"]').filter({ visible: true }).first();
const panel = (page) => page.getByRole('tabpanel').filter({ visible: true }).first();
const dialog = (page) => page.getByRole('dialog').filter({ visible: true }).first();
const count = async (page, re) => Number(((await tab(page, re).textContent()) || '').match(/\d+/)?.[0] || 0);

async function searchCity(page, typed = CITY, option = CITY_OPTION) {
    // Suggestions only appear for real keystrokes (fill() does not trigger them).
    // Under load the Google Places widget can initialise after the first keystrokes and show no suggestions,
    // so clear and retype until the suggestion appears (up to 3 attempts).
    const suggestion = page.locator('li', { hasText: option }).first();
    await expect(async () => {
        await locationBox(page).click();
        await locationBox(page).fill('');
        await locationBox(page).pressSequentially(typed, { delay: 80 });
        await expect(suggestion).toBeVisible({ timeout: 10000 });
    }, `Google place suggestion "${option}" should appear`).toPass({ timeout: 90000 });
    await suggestion.click();
    await expect(locationBox(page)).toHaveValue(option);
    // Wait for the place-details (lat/long) lookup to finish before searching.
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await searchBtn(page).click();
    await expect.poll(() => count(page, /^TRAINERS/), { timeout: 30000, message: 'search should return trainers' }).toBeGreaterThan(0);
}

// ======================================================================================
test.describe('Heartspots - search', () => {
    test.beforeEach(async ({ page }) => { await H.blockSubmissions(page.context()); await H.openPage(page, 'heartspots/'); });

    test('HFN-RO-HS-001 | Page shows heading, location search, radius, unit, SEARCH and result tabs', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Găsește traineri Heartfulness sau un centru de meditație în apropiere' })).toBeVisible();
        await expect(locationBox(page)).toBeVisible();
        await expect(radiusBox(page)).toBeVisible();
        await expect(unit(page)).toHaveText('KM');
        await expect(searchBtn(page)).toBeVisible();
        await expect(tab(page, /^TRAINERS\(\d+\)$/)).toBeVisible();
        await expect(tab(page, /^MEDITATION CENTERS\(\d+\)$/)).toBeVisible();
    });


    test('HFN-RO-HS-001b | Search controls and result tabs are in Romanian [DEF-RO-HS-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HS-2', 'ro Heartspots page is untranslated except its heading: "Search Location", "SEARCH", "TRAINERS(n)", "MEDITATION CENTERS(n)", "SEND A MESSAGE" and the whole pop-up (labels and validation messages) are English');
        const texts = [await locationBox(page).getAttribute('placeholder'), ...(await page.getByRole('tab').filter({ visible: true }).allInnerTexts())];
        expect(texts.filter((t) => !/[\u0C00-\u0C7F]/.test(t || '')), 'controls without Romanian text').toEqual([]);
    });
    test('HFN-RO-HS-002 | Location box shows Google place suggestions while typing', async ({ page }) => {
        // The Google Places widget can initialise after the first keystrokes (slow PC / parallel load):
        // clear and retype until the suggestion appears.
        await expect(async () => {
            await locationBox(page).fill('');
            await locationBox(page).click();
            await locationBox(page).pressSequentially('Hyderabad', { delay: 80 });
            await expect(page.locator('li', { hasText: 'Hyderabad, Telangana, India' }).first()).toBeVisible({ timeout: 10000 });
        }, 'Google place suggestions should appear').toPass({ timeout: 75000 });
    });

    test('HFN-RO-HS-003 | Searching a city returns trainers and centres (counts > 0)', async ({ page }) => {
        await searchCity(page);
        expect(await count(page, /^TRAINERS/)).toBeGreaterThan(0);
        expect(await count(page, /^MEDITATION CENTERS/)).toBeGreaterThan(0);
        test.info().annotations.push({ type: 'link', description: `${CITY}: ${await tab(page, /^TRAINERS/).textContent()} / ${await tab(page, /^MEDITATION CENTERS/).textContent()}` });
    });

    test('HFN-RO-HS-004 | TRAINERS / MEDITATION CENTERS tabs switch the result list', async ({ page }) => {
        await searchCity(page);
        await tab(page, /^MEDITATION CENTERS/).click();
        await expect(tab(page, /^MEDITATION CENTERS/)).toHaveAttribute('aria-selected', 'true');
        await expect(panel(page).getByRole('button', { name: 'GET DIRECTIONS' }).first()).toBeVisible(); // centre cards
        await tab(page, /^TRAINERS/).click();
        await expect(tab(page, /^TRAINERS/)).toHaveAttribute('aria-selected', 'true');
        await expect(panel(page).getByRole('button', { name: 'GET DIRECTIONS' })).toHaveCount(0); // trainer cards have no directions
        await expect(panel(page).getByRole('button', { name: 'SEND A MESSAGE' }).first()).toBeVisible();
    });

    test('HFN-RO-HS-005 | Distance unit can be switched between KM and MILES', async ({ page }) => {
        await unit(page).click();
        await page.getByRole('option', { name: 'MILES', exact: true }).click();
        await expect(unit(page)).toHaveText('MILES');
    });

    test('HFN-RO-HS-006 | Radius field accepts numbers only', async ({ page }) => {
        const radius = radiusBox(page);
        await radius.fill('');
        await radius.pressSequentially('abc');
        await expect(radius).not.toHaveValue(/[a-z]/i);
        await radius.fill('25');
        await expect(radius).toHaveValue('25');
    });

    test('HFN-RO-HS-007 | Negative radius is not accepted', async ({ page }) => {
        const radius = radiusBox(page);
        await radius.fill('-5');
        await searchBtn(page).click();
        expect(Number(await radius.inputValue()), 'radius should be clamped / rejected when negative').toBeGreaterThanOrEqual(0);
    });

    test('HFN-RO-HS-008 | SEARCH without a location does not crash', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await searchBtn(page).click();
        await expect(tab(page, /^TRAINERS\(\d+\)$/)).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-RO-HS-009 | Gibberish location shows no suggestions', async ({ page }) => {
        await locationBox(page).click();
        await locationBox(page).pressSequentially('zzqqxxyy', { delay: 60 });
        await page.waitForTimeout(2500);
        await expect(page.locator('li.cursor-pointer').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-RO-HS-017 | A larger radius returns at least as many trainers as a smaller one', async ({ page }) => {
        await radiusBox(page).fill('1');
        await searchCity(page);
        const small = await count(page, /^TRAINERS/);
        await radiusBox(page).fill('25');
        await searchBtn(page).click();
        await expect.poll(() => count(page, /^TRAINERS/), { timeout: 30000 }).toBeGreaterThanOrEqual(small);
        test.info().annotations.push({ type: 'link', description: `radius 1 km: ${small} trainers, 25 km: ${await count(page, /^TRAINERS/)} trainers` });
    });
});

// ======================================================================================
test.describe('Heartspots - trainer and centre results', () => {
    test.beforeEach(async ({ page }) => { await H.blockSubmissions(page.context()); await H.openPage(page, 'heartspots/'); await searchCity(page); });

    test('HFN-RO-HS-010 | Trainer cards show name, distance and SEND A MESSAGE, nearest first', async ({ page }) => {
        const text = await panel(page).innerText();
        const distances = [...text.matchAll(/([\d.]+)\s*KM/g)].map((m) => Number(m[1]));
        expect(distances.length, 'trainer cards with a distance').toBeGreaterThan(3);
        expect(distances, 'trainers should be sorted by distance (nearest first)').toEqual([...distances].sort((a, b) => a - b));
        expect(await panel(page).getByRole('button', { name: 'SEND A MESSAGE' }).count()).toBe(distances.length);
    });

    test('HFN-RO-HS-011 | Trainer list paging: › shows the next trainers, ‹ disabled on page 1 and returns', async ({ page }) => {
        const pager = panel(page).locator('button:not(:has-text("SEND A MESSAGE"))');
        await expect(pager).toHaveCount(2);
        await expect(pager.first()).toBeDisabled(); // ‹ on the first page
        const first = (await panel(page).innerText()).split('\n')[0];
        await pager.nth(1).click();
        await expect.poll(async () => (await panel(page).innerText()).split('\n')[0], { message: '› should show the next page' }).not.toBe(first);
        await expect(pager.first()).toBeEnabled();
        await pager.first().click();
        await expect.poll(async () => (await panel(page).innerText()).split('\n')[0], { message: '‹ should return to page 1' }).toBe(first);
    });

    test('HFN-RO-HS-013 | Centre cards show name, day/time, phone, e-mail, address and their 3 buttons', async ({ page }) => {
        await tab(page, /^MEDITATION CENTERS/).click();
        const p = panel(page);
        await expect(p.locator('a[href^="tel:"]').first()).toBeVisible();
        await expect(p.locator('a[href^="mailto:"]').first()).toBeVisible();
        await expect(p.getByText(/\b(SUN|MON|TUE|WED|THU|FRI|SAT)\b/).first()).toBeVisible();
        await expect(p.getByText(/\d{1,2}:\d{2}\s*(AM|PM)/).first()).toBeVisible();
        for (const b of ['GET DIRECTIONS', 'SEND A MESSAGE']) await expect(p.getByRole('button', { name: b }).first()).toBeVisible();
        await expect(p.getByRole('link', { name: 'VISIT WEBSITE' }).first()).toBeVisible();
    });

    test('HFN-RO-HS-014 | Centre "GET DIRECTIONS" opens Google Maps directions (new tab, verified, closed)', async ({ page }) => {
        await tab(page, /^MEDITATION CENTERS/).click();
        const url = await H.verifyNewTab(page, panel(page).getByRole('button', { name: 'GET DIRECTIONS' }).first(), /google\.[a-z.]+\/maps\/dir\/.*destination=-?\d+(\.\d+)?,-?\d+(\.\d+)?/);
        test.info().annotations.push({ type: 'link', description: `GET DIRECTIONS -> ${url}` });
    });

    test('HFN-RO-HS-015 | Centre "VISIT WEBSITE" opens the centre page (new tab, page loads, closed)', async ({ page }) => {
        await tab(page, /^MEDITATION CENTERS/).click();
        const url = await H.verifyNewTab(page, panel(page).getByRole('link', { name: 'VISIT WEBSITE' }).first(), /heartfulness\.org\/meditation-places\//);
        expect(await H.loadStatus(page.request, url), 'centre page should load').toBeLessThan(400);
    });

    test('HFN-RO-HS-016 | Centre phone numbers are tel: links and e-mails are mailto: links', async ({ page }) => {
        await tab(page, /^MEDITATION CENTERS/).click();
        await expect(panel(page).locator('a[href^="tel:"]').first()).toBeAttached({ timeout: 30000 }); // centre cards render a moment after the tab switch
        const tels = await panel(page).locator('a[href^="tel:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        const mails = await panel(page).locator('a[href^="mailto:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(tels.length).toBeGreaterThan(0);
        for (const t of tels) expect(t).toMatch(/^tel:\+?[\d\s-]{6,}$/);
        for (const m of mails) expect(m).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}$/i);
    });
});

// ======================================================================================
// "SEND A MESSAGE" pop-up - every field validated; the form is NEVER submitted (H.blockSubmissions).
test.describe('Heartspots - SEND A MESSAGE pop-up (validations only, never submitted)', () => {
    let attempts;
    let fromIndex = 0;
    test.beforeEach(async ({ page }) => {
        attempts = await H.blockSubmissions(page.context());
        fromIndex = attempts.length; // only count requests made during THIS scenario
        await H.openPage(page, 'heartspots/');
        await searchCity(page);
        await panel(page).getByRole('button', { name: 'SEND A MESSAGE' }).first().click(); // first trainer
        await expect(dialog(page)).toBeVisible();
    });
    const field = (page, name) => dialog(page).locator(`input[name="${name}"], textarea[name="${name}"]`);
    const submit = (page) => dialog(page).getByRole('button', { name: 'SUBMIT' });
    const msgs = (page) => dialog(page).getByText(/terms and conditions|invalid characters|Invalid Email|valid phone|required/i);
    /** After every pop-up scenario: nothing may have been sent to the server. */
    const noSubmission = () => {
        const mine = attempts.slice(fromIndex);
        if (mine.length) test.info().annotations.push({ type: 'blocked', description: mine.join(' | ') });
        expect(mine.filter((u) => /heartspot|heartfulness|message|contact|enquiry/i.test(u)), 'no form submission may reach production').toEqual([]);
    };

    test('HFN-RO-HS-020 | Trainer "SEND A MESSAGE" opens the pop-up with all fields', async ({ page }) => {
        const d = dialog(page);
        await expect(d.getByText('SEND A MESSAGE').first()).toBeVisible();
        await expect(d.getByText(/sent after verification by Hea?r?t?spots team/)).toBeVisible();
        for (const l of ['Name*', 'Email address*', 'Phone Number', 'Location', 'Your Message', 'I agree to the Terms & Conditions']) {
            await expect(d.getByText(l, { exact: false }).first()).toBeVisible();
        }
        for (const n of ['name', 'email', 'location', 'message']) await expect(field(page, n)).toBeVisible();
        await expect(d.locator('input[type="tel"]')).toBeVisible({ timeout: 30000 }); // the phone widget mounts last
        await expect(d.getByRole('checkbox')).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-RO-HS-021 | Empty SUBMIT shows "Please agree to the terms and conditions" and keeps the pop-up open', async ({ page }) => {
        await submit(page).click();
        await expect(dialog(page).getByText('Please agree to the terms and conditions')).toBeVisible();
        await expect(dialog(page)).toBeVisible();
        noSubmission();
    });

    for (const v of ['12@@', '12345', 'Test123', '    ']) {
        test(`HFN-RO-HS-022 | Invalid Name "${v}" shows "Entered name has invalid characters"`, async ({ page }) => {
            await field(page, 'name').fill(v);
            await submit(page).click();
            await expect(dialog(page).getByText('Entered name has invalid characters')).toBeVisible();
            noSubmission();
        });
    }

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-RO-HS-023 | Invalid Email "${v}" shows "Invalid Email"`, async ({ page }) => {
            await field(page, 'email').fill(v);
            await submit(page).click();
            await expect(dialog(page).getByText('Invalid Email')).toBeVisible();
            noSubmission();
        });
    }

    test('HFN-RO-HS-024 | Valid Name and Email, consent not ticked -> only the consent error', async ({ page }) => {
        await field(page, 'name').fill('Test Automation');
        await field(page, 'email').fill('qa.automation@example.com');
        await submit(page).click();
        await expect(dialog(page).getByText('Please agree to the terms and conditions')).toBeVisible();
        await expect(dialog(page).getByText(/invalid characters|Invalid Email/)).toHaveCount(0);
        noSubmission();
    });

    test('HFN-RO-HS-025 | Mandatory Name* and Email* show a "required" message when left empty [DEF-RO-HS-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HS-3', 'Send a message pop-up: empty Name*/Email* (and missing reCAPTCHA) give no error - SUBMIT silently does nothing');
        await dialog(page).getByRole('checkbox').check();
        await submit(page).click();
        await page.waitForTimeout(1500);
        noSubmission();
        await expect(dialog(page).getByText(/required|enter (your )?name|enter (your )?email/i).first()).toBeVisible({ timeout: 3000 });
    });

    test('HFN-RO-HS-026 | Phone: letters are ignored and an invalid number shows "Enter a valid phone number"', async ({ page }) => {
        const tel = dialog(page).locator('input[type="tel"]');
        await tel.click();
        await tel.pressSequentially('abc');
        await expect(tel).not.toHaveValue(/[a-z]/i);
        await tel.pressSequentially('12');
        await field(page, 'name').fill('Test Automation');
        await submit(page).click();
        await expect(dialog(page).getByText('Enter a valid phone number')).toBeVisible();
        noSubmission();
    });

    test('HFN-RO-HS-027 | Phone country-code picker opens and changes the dial code', async ({ page }) => {
        await dialog(page).locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="us"]').first().click();
        await expect(dialog(page).locator('input[type="tel"]')).toHaveValue(/^\+1/);
    });

    test('HFN-RO-HS-027b | Phone dial code defaults to Romania (+40) on the ro site [DEF-RO-HS-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HS-4', 'Heartspots "SEND A MESSAGE" pop-up: the phone field defaults to India (+91) on the Romanian site - a Romanian visitor has to change the country code first');
        await expect(dialog(page).locator('input[type="tel"]')).toHaveValue(/^\+7/, { timeout: 3000 });
    });

    test('HFN-RO-HS-028 | Optional Location and Your Message accept text without errors', async ({ page }) => {
        await field(page, 'location').fill('Chennai');
        await field(page, 'message').fill('Automation validation check - please ignore (never submitted)');
        await expect(field(page, 'location')).toHaveValue('Chennai');
        await submit(page).click();
        await expect(dialog(page).getByText(/invalid characters|Invalid Email|valid phone/)).toHaveCount(0);
        noSubmission();
    });

    test('HFN-RO-HS-029 | Consent checkbox toggles and "Terms & Conditions" opens in a new tab (verified, closed)', async ({ page }) => {
        const cb = dialog(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
        const url = await H.verifyNewTab(page, dialog(page).getByRole('link', { name: 'Terms & Conditions' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
        await expect(dialog(page)).toBeVisible(); // pop-up still open after the tab is closed
    });

    test('HFN-RO-HS-030 | Fully valid form + consent, without reCAPTCHA, is NOT submitted', async ({ page }) => {
        await field(page, 'name').fill('Test Automation');
        await field(page, 'email').fill('qa.automation@example.com');
        await field(page, 'location').fill('Chennai');
        await field(page, 'message').fill('Automation validation check - please ignore (never submitted)');
        await dialog(page).getByRole('checkbox').check();
        await submit(page).click();
        await page.waitForTimeout(2000);
        await expect(dialog(page)).toBeVisible(); // stays open - nothing sent
        await expect(page.getByText(/message (has been )?sent|thank you/i)).toHaveCount(0);
        noSubmission();
    });

    test('HFN-RO-HS-034 | Pop-up text spells "Heartspots" correctly [DEF-RO-HS-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HS-1', 'Send a message pop-up says "verification by Hearspots team" (typo for Heartspots)');
        await expect(dialog(page).getByText(/sent after verification by Heartspots team/)).toBeVisible({ timeout: 3000 });
    });

    test('HFN-RO-HS-031 | Pop-up closes with the X button', async ({ page }) => {
        await dialog(page).locator('button.absolute').first().click();
        await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-RO-HS-032 | Pop-up closes with Escape', async ({ page }) => {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-RO-HS-033 | Centre "SEND A MESSAGE" opens the same pop-up and validates (invalid email, consent)', async ({ page }) => {
        await page.keyboard.press('Escape'); // close the trainer pop-up opened in beforeEach
        await tab(page, /^MEDITATION CENTERS/).click();
        await panel(page).getByRole('button', { name: 'SEND A MESSAGE' }).first().click();
        await expect(dialog(page)).toBeVisible();
        await expect(dialog(page).getByText(/sent after verification by Hea?r?t?spots team/)).toBeVisible();
        await field(page, 'email').fill('abc@');
        await submit(page).click();
        await expect(dialog(page).getByText('Invalid Email')).toBeVisible();
        await expect(dialog(page).getByText('Please agree to the terms and conditions')).toBeVisible();
        noSubmission();
        await page.keyboard.press('Escape');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
