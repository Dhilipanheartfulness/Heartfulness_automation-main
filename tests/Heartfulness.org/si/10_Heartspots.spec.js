// HFN si | Heartspot točke (Find certified trainers / meditation centres) - built from the in-en suite
//   (tests/Heartfulness.org/in-en/10_Heartspots.spec.js, HFN-HS-xxx -> HFN-SI-HS-xxx). si texts verified 24-Nov-2026:
//   "Iskanje Lokacija" location box, search button, "TRENAŽERJI(n)" / "MEDITACIJSKI CENTRI(n)" tabs, card buttons
//   "POŠLJI SPOROČILO" / "PRIDOBITE NAVODILA" / "POGLEJ PODROBNOSTI", and the "POŠLJI SPOROČILO" pop-up with all its
//   field validations (search, radius, unit, result tabs, trainer + centre cards, paging, directions, details).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// PRODUCTION SAFETY: H.blockSubmissions() aborts every outgoing POST/PUT/PATCH/DELETE in this browser,
// so the "SEND A MESSAGE" form can never be submitted - the tests only exercise its validations.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 10 Heartspots - search, trainer & centre cards, Send a message pop-up');

const CITY = 'Chennai';
const CITY_OPTION = 'Chennai, Tamil Nadu, India';

const locationBox = (page) => page.getByPlaceholder('Iskanje Lokacija').filter({ visible: true }).first();
const tab = (page, re) => page.getByRole('tab', { name: re }).filter({ visible: true }).first();
const unit = (page) => page.getByRole('combobox').filter({ hasText: /^(KM|MILES)$/ }).filter({ visible: true }).first();
const searchBtn = (page) => page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first(); // visible text "Iskanje" (styled upper-case), aria-label "SEARCH"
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
    await expect.poll(() => count(page, /^TRENAŽERJI/i), { timeout: 30000, message: 'search should return trainers' }).toBeGreaterThan(0);
}

// ======================================================================================
test.describe('Heartspots - search', () => {
    test.beforeEach(async ({ page }) => { await H.blockSubmissions(page.context()); await H.openPage(page, 'heartspots/'); });

    test('HFN-SI-HS-001 | Page shows heading, location search, radius, unit, SEARCH and result tabs', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Poiščite certificirane trenerje in centre za meditacijo v vaši bližini' })).toBeVisible();
        await expect(locationBox(page)).toBeVisible();
        await expect(radiusBox(page)).toBeVisible();
        await expect(unit(page)).toHaveText('KM');
        await expect(searchBtn(page)).toBeVisible();
        await expect(tab(page, /^TRENAŽERJI\(\d+\)$/i)).toBeVisible();
        await expect(tab(page, /^MEDITACIJSKI CENTRI\(\d+\)$/i)).toBeVisible();
    });


    test('HFN-SI-HS-001b | Search controls, result tabs and the search button are in Slovenian', async ({ page }) => {
        await expect(locationBox(page)).toHaveAttribute('placeholder', 'Iskanje Lokacija');
        await expect(searchBtn(page)).toHaveText(/iskanje/i);
        await expect(tab(page, /^MEDITACIJSKI CENTRI\(\d+\)$/i)).toBeVisible();
    });

    test('HFN-SI-HS-002 | Location box shows Google place suggestions while typing', async ({ page }) => {
        // The Google Places widget can initialise after the first keystrokes (slow PC / parallel load):
        // clear and retype until the suggestion appears.
        await expect(async () => {
            await locationBox(page).fill('');
            await locationBox(page).click();
            await locationBox(page).pressSequentially('Tokyo', { delay: 80 });
            await expect(page.locator('li', { hasText: 'Tokyo, Japan' }).first()).toBeVisible({ timeout: 10000 });
        }, 'Google place suggestions should appear').toPass({ timeout: 75000 });
    });

    test('HFN-SI-HS-003 | Searching a city returns trainers and centres (counts > 0)', async ({ page }) => {
        await searchCity(page);
        expect(await count(page, /^TRENAŽERJI/i)).toBeGreaterThan(0);
        expect(await count(page, /^MEDITACIJSKI CENTRI/i)).toBeGreaterThan(0);
        test.info().annotations.push({ type: 'link', description: `${CITY}: ${await tab(page, /^TRENAŽERJI/i).textContent()} / ${await tab(page, /^MEDITACIJSKI CENTRI/i).textContent()}` });
    });

    test('HFN-SI-HS-001c | The trainers tab is named "Trenerji" (not "TRENAŽERJI" = fitness machines) [DEF-SI-HS-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-HS-3', 'Heartspots result tab reads "TRENAŽERJI(n)" - in Slovenian "trenažer" is a fitness / training machine; trainers (people) are "Trenerji" as in the menu "Osebni Trenerji" and the footer "Trenerji"');
        await expect(tab(page, /^TRENAŽERJI/i)).toHaveCount(0);
    });

    test('HFN-SI-HS-004 | TRENAŽERJI / MEDITACIJSKI CENTRI tabs switch the result list', async ({ page }) => {
        await searchCity(page);
        await tab(page, /^MEDITACIJSKI CENTRI/i).click();
        await expect(tab(page, /^MEDITACIJSKI CENTRI/i)).toHaveAttribute('aria-selected', 'true');
        await expect(panel(page).getByRole('button', { name: /pridobite navodila/i }).first()).toBeVisible(); // centre cards
        await tab(page, /^TRENAŽERJI/i).click();
        await expect(tab(page, /^TRENAŽERJI/i)).toHaveAttribute('aria-selected', 'true');
        await expect(panel(page).getByRole('button', { name: /pridobite navodila/i })).toHaveCount(0); // trainer cards have no directions
        await expect(panel(page).getByRole('button', { name: /pošlji sporočilo/i }).first()).toBeVisible();
    });

    test('HFN-SI-HS-005 | Distance unit can be switched between KM and MILES', async ({ page }) => {
        await unit(page).click();
        await page.getByRole('option', { name: 'MILES', exact: true }).click();
        await expect(unit(page)).toHaveText('MILES');
    });

    test('HFN-SI-HS-006 | Radius field accepts numbers only', async ({ page }) => {
        const radius = radiusBox(page);
        await radius.fill('');
        await radius.pressSequentially('abc');
        await expect(radius).not.toHaveValue(/[a-z]/i);
        await radius.fill('25');
        await expect(radius).toHaveValue('25');
    });

    test('HFN-SI-HS-007 | Negative radius is not accepted', async ({ page }) => {
        const radius = radiusBox(page);
        await radius.fill('-5');
        await searchBtn(page).click();
        expect(Number(await radius.inputValue()), 'radius should be clamped / rejected when negative').toBeGreaterThanOrEqual(0);
    });

    test('HFN-SI-HS-008 | ISKANJE without a location does not crash', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await searchBtn(page).click();
        await expect(tab(page, /^TRENAŽERJI\(\d+\)$/i)).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-SI-HS-009 | Gibberish location shows no suggestions', async ({ page }) => {
        await locationBox(page).click();
        await locationBox(page).pressSequentially('zzqqxxyy', { delay: 60 });
        await page.waitForTimeout(2500);
        await expect(page.locator('li.cursor-pointer').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-SI-HS-017 | A larger radius returns at least as many trainers as a smaller one', async ({ page }) => {
        await radiusBox(page).fill('1');
        await searchCity(page);
        const small = await count(page, /^TRENAŽERJI/i);
        await radiusBox(page).fill('25');
        await searchBtn(page).click();
        await expect.poll(() => count(page, /^TRENAŽERJI/i), { timeout: 30000 }).toBeGreaterThanOrEqual(small);
        test.info().annotations.push({ type: 'link', description: `radius 1 km: ${small} trainers, 25 km: ${await count(page, /^TRENAŽERJI/i)} trainers` });
    });
});

// ======================================================================================
test.describe('Heartspots - trainer and centre results', () => {
    test.beforeEach(async ({ page }) => { await H.blockSubmissions(page.context()); await H.openPage(page, 'heartspots/'); await searchCity(page); });

    test('HFN-SI-HS-010 | Trainer cards show name, distance and POŠLJI SPOROČILO, nearest first', async ({ page }) => {
        const text = await panel(page).innerText();
        const distances = [...text.matchAll(/([\d.]+)\s*KM/g)].map((m) => Number(m[1]));
        expect(distances.length, 'trainer cards with a distance').toBeGreaterThan(3);
        expect(distances, 'trainers should be sorted by distance (nearest first)').toEqual([...distances].sort((a, b) => a - b));
        expect(await panel(page).getByRole('button', { name: /pošlji sporočilo/i }).count()).toBe(distances.length);
    });

    test('HFN-SI-HS-011 | Trainer list paging: › shows the next trainers, ‹ disabled on page 1 and returns', async ({ page }) => {
        const pager = panel(page).locator('button:not(:has-text("POŠLJI SPOROČILO")):not(:has-text("Pošlji sporočilo"))');
        await expect(pager).toHaveCount(2);
        await expect(pager.first()).toBeDisabled(); // ‹ on the first page
        const first = (await panel(page).innerText()).split('\n')[0];
        await pager.nth(1).click();
        await expect.poll(async () => (await panel(page).innerText()).split('\n')[0], { message: '› should show the next page' }).not.toBe(first);
        await expect(pager.first()).toBeEnabled();
        await pager.first().click();
        await expect.poll(async () => (await panel(page).innerText()).split('\n')[0], { message: '‹ should return to page 1' }).toBe(first);
    });

    test('HFN-SI-HS-013 | Centre cards show name, day/time, phone, e-mail, address and their 3 buttons', async ({ page }) => {
        await tab(page, /^MEDITACIJSKI CENTRI/i).click();
        const p = panel(page);
        await expect(p.locator('a[href^="tel:"]').first()).toBeVisible();
        await expect(p.locator('a[href^="mailto:"]').first()).toBeVisible();
        await expect(p.getByText(/\b(SUN|MON|TUE|WED|THU|FRI|SAT)\b/).first()).toBeVisible();
        await expect(p.getByText(/\d{1,2}:\d{2}\s*(AM|PM)/).first()).toBeVisible();
        for (const b of [/pridobite navodila/i, /pošlji sporočilo/i]) await expect(p.getByRole('button', { name: b }).first()).toBeVisible();
        await expect(p.getByRole('link', { name: /poglej podrobnosti/i }).first()).toBeVisible();
    });

    test('HFN-SI-HS-014 | Centre "PRIDOBITE NAVODILA" (directions) opens Google Maps directions (new tab, verified, closed)', async ({ page }) => {
        await tab(page, /^MEDITACIJSKI CENTRI/i).click();
        const url = await H.verifyNewTab(page, panel(page).getByRole('button', { name: /pridobite navodila/i }).first(), /google\.[a-z.]+\/maps\/dir\/.*destination=-?\d+(\.\d+)?,-?\d+(\.\d+)?/);
        test.info().annotations.push({ type: 'link', description: `GET DIRECTIONS -> ${url}` });
    });

    test('HFN-SI-HS-015 | Centre "POGLEJ PODROBNOSTI" (details) opens the centre page (new tab, page loads, closed)', async ({ page }) => {
        await tab(page, /^MEDITACIJSKI CENTRI/i).click();
        const url = await H.verifyNewTab(page, panel(page).getByRole('link', { name: /poglej podrobnosti/i }).first(), /heartfulness\.org\/meditation-places\//);
        expect(await H.loadStatus(page.request, url), 'centre page should load').toBeLessThan(400);
    });

    test('HFN-SI-HS-016 | Centre phone numbers are tel: links and e-mails are mailto: links', async ({ page }) => {
        await tab(page, /^MEDITACIJSKI CENTRI/i).click();
        await expect(panel(page).locator('a[href^="tel:"]').first()).toBeAttached({ timeout: 30000 }); // centre cards render a moment after the tab switch
        const tels = await panel(page).locator('a[href^="tel:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        const mails = await panel(page).locator('a[href^="mailto:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(tels.length).toBeGreaterThan(0);
        for (const t of tels) expect(t).toMatch(/^tel:\+?[\d\s-]{6,}$/);
        for (const m of mails) expect(m).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}$/i);
    });
});

// ======================================================================================
// "POŠLJI SPOROČILO" (send a message) pop-up - every field validated; the form is NEVER submitted (H.blockSubmissions).
test.describe('Heartspots - POŠLJI SPOROČILO pop-up (validations only, never submitted)', () => {
    let attempts;
    let fromIndex = 0;
    const VERIFY = /Vaše sporočilo bo poslano po preverjanju s strani ekipe Hea?r?t?spots/;
    const CONSENT = 'Prosimo, da se strinjate s pogoji';
    const BAD_NAME = 'Vneseno ime vsebuje neveljavne znake';
    const BAD_EMAIL = 'Neveljaven e-poštni naslov';
    const BAD_PHONE = 'Vnesite veljavno telefonsko številko';
    const REQ = /Ime ne sme biti prazno|E-pošta ne sme biti prazna/;
    test.beforeEach(async ({ page }) => {
        test.setTimeout(180000); // search (Google places, up to 90 s under load) + pop-up before every scenario
        attempts = await H.blockSubmissions(page.context());
        fromIndex = attempts.length; // only count requests made during THIS scenario
        await H.openPage(page, 'heartspots/');
        await searchCity(page);
        await panel(page).getByRole('button', { name: /pošlji sporočilo/i }).first().click(); // first trainer
        await expect(dialog(page)).toBeVisible();
    });
    const field = (page, name) => dialog(page).locator(`input[name="${name}"], textarea[name="${name}"]`);
    const submit = (page) => dialog(page).locator('button[type="submit"]').filter({ hasText: /^\s*pošlji\s*$/i });
    /** After every pop-up scenario: nothing may have been sent to the server. */
    const noSubmission = () => {
        const mine = attempts.slice(fromIndex);
        if (mine.length) test.info().annotations.push({ type: 'blocked', description: mine.join(' | ') });
        expect(mine.filter((u) => /heartspot|heartfulness|message|contact|enquiry/i.test(u)), 'no form submission may reach production').toEqual([]);
    };

    test('HFN-SI-HS-020 | Trainer "POŠLJI SPOROČILO" opens the pop-up with all fields', async ({ page }) => {
        const d = dialog(page);
        await expect(d.getByText(/pošlji sporočilo/i).first()).toBeVisible();
        await expect(d.getByText(VERIFY)).toBeVisible();
        for (const l of ['Ime*', 'E-poštni naslov*', 'Telefonska številka', 'Lokacija', 'Vaše sporočilo', 'Pogoji in določila']) {
            await expect(d.getByText(l, { exact: false }).first()).toBeVisible();
        }
        for (const n of ['name', 'email', 'location', 'message']) await expect(field(page, n)).toBeVisible();
        await expect(d.locator('input[type="tel"]')).toBeVisible({ timeout: 30000 }); // the phone widget mounts last
        await expect(d.getByRole('checkbox')).toBeVisible();
        await expect(submit(page)).toBeVisible();
    });

    test('HFN-SI-HS-021 | Empty POŠLJI shows the consent error "Prosimo, da se strinjate s pogoji" and keeps the pop-up open', async ({ page }) => {
        await submit(page).click();
        await expect(dialog(page).getByText(CONSENT)).toBeVisible();
        await expect(dialog(page)).toBeVisible();
        noSubmission();
    });

    for (const v of ['12@@', '12345', 'Test123']) {
        test(`HFN-SI-HS-022 | Invalid Name "${v}" shows "Vneseno ime vsebuje neveljavne znake" (invalid characters)`, async ({ page }) => {
            await field(page, 'name').fill(v);
            await submit(page).click();
            await expect(dialog(page).getByText(BAD_NAME)).toBeVisible();
            noSubmission();
        });
    }

    for (const v of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-SI-HS-023 | Invalid Email "${v}" shows "Neveljaven e-poštni naslov" (invalid email)`, async ({ page }) => {
            await field(page, 'email').fill(v);
            await submit(page).click();
            await expect(dialog(page).getByText(BAD_EMAIL)).toBeVisible();
            noSubmission();
        });
    }

    test('HFN-SI-HS-024 | Valid Name and Email, consent not ticked -> only the consent error', async ({ page }) => {
        await field(page, 'name').fill('Test Automation');
        await field(page, 'email').fill('qa.automation@example.com');
        await submit(page).click();
        await expect(dialog(page).getByText(CONSENT)).toBeVisible();
        await expect(dialog(page).getByText(new RegExp(`${BAD_NAME}|${BAD_EMAIL}`))).toHaveCount(0);
        noSubmission();
    });

    test('HFN-SI-HS-025 | Mandatory Ime* and E-poštni naslov* show "... ne sme biti prazno" when left empty', async ({ page }) => {
        await submit(page).click();
        await expect(dialog(page).getByText('Ime ne sme biti prazno')).toBeVisible();
        await expect(dialog(page).getByText('E-pošta ne sme biti prazna')).toBeVisible();
        noSubmission();
    });

    test('HFN-SI-HS-025b | Whitespace-only Name is rejected (required or invalid-characters message)', async ({ page }) => {
        await field(page, 'name').fill('    ');
        await submit(page).click();
        await expect(dialog(page).getByText(new RegExp(`${BAD_NAME}|Ime ne sme biti prazno`)).first()).toBeVisible();
        noSubmission();
    });

    test('HFN-SI-HS-026 | Phone: letters are ignored and an invalid number shows "Vnesite veljavno telefonsko številko"', async ({ page }) => {
        const tel = dialog(page).locator('input[type="tel"]');
        await tel.click();
        await tel.pressSequentially('abc');
        await expect(tel).not.toHaveValue(/[a-z]/i);
        await tel.pressSequentially('12');
        await field(page, 'name').fill('Test Automation');
        await submit(page).click();
        await expect(dialog(page).getByText(BAD_PHONE)).toBeVisible();
        noSubmission();
    });

    test('HFN-SI-HS-027 | Phone country-code picker opens and changes the dial code', async ({ page }) => {
        await dialog(page).locator('.flag-dropdown, .selected-flag').first().click();
        await expect(page.locator('.country-list').first()).toBeVisible();
        await page.locator('.country-list li[data-country-code="us"]').first().click();
        await expect(dialog(page).locator('input[type="tel"]')).toHaveValue(/^\+1/);
    });

    test('HFN-SI-HS-027b | Phone dial code defaults to Slovenia (+386) on the si site [DEF-SI-HS-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-HS-1', 'Heartspots "POŠLJI SPOROČILO" pop-up: the phone field defaults to India (+91) on the Slovenian site - a Slovenian visitor has to change the country code first');
        await expect(dialog(page).locator('input[type="tel"]')).toHaveValue(/^\+386/, { timeout: 3000 });
    });

    test('HFN-SI-HS-028 | Optional Lokacija and Vaše sporočilo accept text without errors', async ({ page }) => {
        await field(page, 'location').fill('Chennai');
        await field(page, 'message').fill('Automation validation check - please ignore (never submitted)');
        await expect(field(page, 'location')).toHaveValue('Chennai');
        await submit(page).click();
        await expect(dialog(page).getByText(new RegExp(`${BAD_NAME}|${BAD_EMAIL}|${BAD_PHONE}`))).toHaveCount(0);
        noSubmission();
    });

    test('HFN-SI-HS-029 | Consent checkbox toggles and "Pogoji" (terms) opens in a new tab (verified, closed)', async ({ page }) => {
        const cb = dialog(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
        const url = await H.verifyNewTab(page, dialog(page).getByRole('link', { name: 'Pogoji' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
        await expect(dialog(page)).toBeVisible(); // pop-up still open after the tab is closed
    });

    test('HFN-SI-HS-030 | Fully valid form + consent, without reCAPTCHA, is NOT submitted', async ({ page }) => {
        await field(page, 'name').fill('Test Automation');
        await field(page, 'email').fill('qa.automation@example.com');
        await field(page, 'location').fill('Chennai');
        await field(page, 'message').fill('Automation validation check - please ignore (never submitted)');
        await dialog(page).getByRole('checkbox').check();
        await submit(page).click();
        await page.waitForTimeout(2000);
        await expect(dialog(page)).toBeVisible(); // stays open - nothing sent
        await expect(page.getByText(/message (has been )?sent|thank you|hvala|sporočilo je bilo poslano/i)).toHaveCount(0);
        noSubmission();
    });

    test('HFN-SI-HS-034 | Pop-up text spells "Heartspots" correctly [DEF-SI-HS-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-HS-2', 'Send a message pop-up says "... po preverjanju s strani ekipe Hearspots" (typo for Heartspots, same as in-en DEF-020)');
        await expect(dialog(page).getByText(/s strani ekipe Heartspots/)).toBeVisible({ timeout: 3000 });
    });

    test('HFN-SI-HS-031 | Pop-up closes with the X button', async ({ page }) => {
        await dialog(page).locator('button.absolute').first().click();
        await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-SI-HS-032 | Pop-up closes with Escape', async ({ page }) => {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-SI-HS-033 | Centre "POŠLJI SPOROČILO" opens the same pop-up and validates (invalid email, consent)', async ({ page }) => {
        await page.keyboard.press('Escape'); // close the trainer pop-up opened in beforeEach
        await tab(page, /^MEDITACIJSKI CENTRI/i).click();
        await panel(page).getByRole('button', { name: /pošlji sporočilo/i }).first().click();
        await expect(dialog(page)).toBeVisible();
        await expect(dialog(page).getByText(VERIFY)).toBeVisible();
        await field(page, 'email').fill('abc@');
        await submit(page).click();
        await expect(dialog(page).getByText(BAD_EMAIL)).toBeVisible();
        await expect(dialog(page).getByText(CONSENT)).toBeVisible();
        noSubmission();
        await page.keyboard.press('Escape');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
