// HFN lv | Global header: logo, Par Mums / Izmēģini / Ieskaties menus, Pasākumi, Ziedojumi, Search, Sign In, language selector
// lv has its own (Latvian) menus - verified on the live site 24-Nov-2026:
//   Par Mums  : Kas Ir Heartfulness?, Sazināties Ar Mums, Heartfulness Centri Latvijā
//   Izmēģini  : Individuālā Prakse, Meditēt Ar Treneri Online, Atrast Meditācijas Centru Sev Tuvumā, Heartfulness Joga
//   Ieskaties : Heartfulness Pētījumi (new tab), Heartfulness Programmas, Heartfulness Žurnāli (new tab)
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/lv/01_Header.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

const LOGO = 'HeartfulnessLogo_Blk_Pwd';

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-LV-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: LOGO }).first()).toBeVisible();
        for (const b of [H.L.about, H.L.explore, H.L.insights, H.L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true })), b).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: H.L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: H.L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-LV-HDR-002 | Logo click from an inner page returns to lv home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: LOGO }) }).first().click();
        await expect(page).toHaveURL(/\/lv\/?$/);
    });

    // ---------------- Par Mums (About) ----------------
    const ABOUT = [
        ['HFN-LV-HDR-004', 'Kas Ir Heartfulness?', /\/lv\/about-heartfulness\/?$/],
        ['HFN-LV-HDR-005', 'Sazināties Ar Mums', /\/lv\/connect-with-us\/?$/],
        ['HFN-LV-HDR-019', 'Heartfulness Centri Latvijā', /\/lv\/heartfulness-center\/?$/],
    ];

    test('HFN-LV-HDR-003 | Par Mums menu lists Kas Ir Heartfulness?, Sazināties Ar Mums, Heartfulness Centri Latvijā', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.about);
        for (const [, name] of ABOUT) await expect(H.visible(page.getByRole('link', { name, exact: true })), name).toBeVisible();
    });

    for (const [id, name, url] of ABOUT) {
        test(`${id} | Par Mums > ${name} opens its page (same tab)`, async ({ page }) => {
            await H.openHeaderMenu(page, H.L.about);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name, exact: true })), url, { goBack: false });
        });
    }

    // ---------------- Izmēģini (Explore) ----------------
    const EXPLORE = [
        ['HFN-LV-HDR-007', 'Individuālā Prakse', /\/lv\/heartfulness-practices\/?$/],
        ['HFN-LV-HDR-008', 'Meditēt Ar Treneri Online', /\/lv\/meditate-online\/?$/],
        ['HFN-LV-HDR-009', 'Atrast Meditācijas Centru Sev Tuvumā', /\/lv\/heartspots\/?$/],
        ['HFN-LV-HDR-010', 'Heartfulness Joga', /\/lv\/heartfulness-joga\/?$/],
    ];

    test('HFN-LV-HDR-006 | Izmēģini menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.explore);
        for (const [, name] of EXPLORE) await expect(H.visible(page.getByRole('link', { name, exact: true })), name).toBeVisible();
    });

    for (const [id, name, url] of EXPLORE) {
        test(`${id} | Izmēģini > ${name} navigates within lv`, async ({ page }) => {
            await H.openHeaderMenu(page, H.L.explore);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name, exact: true })), url, { goBack: false });
        });
    }

    // ---------------- Ieskaties (Insights) ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-LV-HDR-012', 'Heartfulness Pētījumi', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-LV-HDR-024', 'Heartfulness Žurnāli', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
    ];

    test('HFN-LV-HDR-021 | Ieskaties menu lists Pētījumi, Programmas, Žurnāli', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.insights);
        for (const name of ['Heartfulness Pētījumi', 'Heartfulness Programmas', 'Heartfulness Žurnāli']) {
            await expect(H.visible(page.getByRole('link', { name, exact: true })), name).toBeVisible();
        }
    });

    for (const [id, name, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Ieskaties > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, H.L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name, exact: true })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/lv\/?$/); // flow continues on lv
        });
    }

    test('HFN-LV-HDR-011 | Ieskaties > Heartfulness Programmas opens the Initiatives page (same tab)', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.insights);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Heartfulness Programmas', exact: true })), /\/lv\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-LV-HDR-014 | Pasākumi link opens the Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: H.L.events, exact: true })), /\/lv\/events\/?$/, { goBack: false });
    });

    test('HFN-LV-HDR-015 | Ziedojumi link opens the lv donations page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: H.L.donate, exact: true })), /\/lv\/ziedojumi\/?$/, { goBack: false });
    });

    test('HFN-LV-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.explore);
        const name = 'Meditēt Ar Treneri Online';
        await expect(H.visible(page.getByRole('link', { name, exact: true }))).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name, exact: true }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-LV-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-LV-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
        const box = page.locator('input.gsc-input').filter({ visible: true }).first();
        await expect(async () => { // a click before hydration is ignored; the Google CSE script loads lazily
            if (!(await box.isVisible())) await page.getByRole('button', { name: 'Type here to search' }).click({ timeout: 10000 });
            await expect(box).toBeVisible({ timeout: 10000 });
        }, 'Google site search box should open').toPass({ timeout: 75000 });
        await box.fill('meditation');
        await box.press('Enter');
        await expect(page.locator('.gsc-webResult .gs-title, .gsc-result .gs-title').filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination]
const LOCALES = [
    ['HFN-LV-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-LV-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-LV-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-LV-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-LV-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-LV-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-LV-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-LV-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-LV-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-LV-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-LV-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-LV-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-LV-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-LV-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-LV-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-LV-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-LV-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: H.L.locale, exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

/** A language option, matched by its visible text (the accessible name may include a flag's alt text). */
const option = (dialog, label) => dialog.getByRole('button').filter({ hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).filter({ visible: true }).first();

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-LV-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with every site', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first(), region).toBeVisible();
        }
        for (const [, label] of LOCALES) await expect(option(dialog, label), label).toBeVisible();
    });

    test('HFN-LV-LANG-002 | Selector closes with Escape and stays on lv', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/lv\/?$/);
    });

    for (const [id, label, url] of LOCALES) {
        test(`${id} | Selecting "${label}" loads the matching site`, async ({ page }) => {
            const dialog = await openSelector(page);
            // Some regions (e.g. UK) live on another domain and may open in a new tab.
            const popupPromise = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null);
            await option(dialog, label).click();
            const popup = await popupPromise;
            if (popup) {
                await expect.poll(() => popup.url(), { timeout: 30000 }).toMatch(url);
                await popup.close();
            } else {
                await expect(page).toHaveURL(url, { timeout: 30000 });
            }
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
