// HFN in-hi | Global header: logo, हमारे बारे में / जानिए / परिज्ञान menus, आयोजन, दान, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-HI-HDR-xxx, HFN-LANG-xxx -> HFN-HI-LANG-xxx).
// Differences vs in-en (verified on the live in-hi DOM):
//  * Insights (परिज्ञान) only has Research, Magazine and Bhandara Messages - Dil Se, Celebrations, Vraj Vaibhav,
//    Daaji's Messages and the Books submenu do not exist on in-hi, so those scenarios are omitted.
//    Bhandara Messages is in-hi only (HFN-HI-HDR-035).
//  * Sign-in is out of scope for in-hi: only the Sign In button's visibility is checked.
//  * The language selector offers 18 locales (in-en suite: 16) - HR and Global added (HFN-HI-LANG-019/020).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN in-hi | 01 Header - logo, menus, events, donate, search, language selector');

const HOME_RE = /\/in-hi\/?$/;

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-HI-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-HI-HDR-002 | Logo click from an inner page returns to in-hi home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    test('HFN-HI-HDR-003 | हमारे बारे में (About) menu lists हम कौन हैं and हमसे संपर्क करें', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await expect(H.visible(page.getByRole('link', { name: 'हम कौन हैं' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'हमसे संपर्क करें' }))).toBeVisible();
    });

    test('HFN-HI-HDR-004 | About > हम कौन हैं (Who We Are) opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'हम कौन हैं' })), /\/in-hi\/about-heartfulness\/?$/, { heading: 'हार्टफुलनेस क्या है?', goBack: false });
    });

    test('HFN-HI-HDR-005 | About > हमसे संपर्क करें (Connect With Us) opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'हमसे संपर्क करें' })), /\/in-hi\/connect-with-us\/?$/, { heading: H.hiText('हम से जुड़ें'), goBack: false });
    });

    const EXPLORE = [
        ['HFN-HI-HDR-007', 'व्यक्तिगत साधना', 'Individual Practice', /\/in-hi\/heartfulness-practices\/?$/],
        ['HFN-HI-HDR-008', 'निजी प्रशिक्षक', 'Personal Trainer', /\/in-hi\/meditate-online\/?$/],
        ['HFN-HI-HDR-010', 'हार्टफुलनेस पहल', 'Heartfulness Initiatives', /\/in-hi\/heartfulness-initiatives\/?$/],
    ];

    test('HFN-HI-HDR-006 | जानिए (Explore) menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        for (const l of ['व्यक्तिगत साधना', 'निजी प्रशिक्षक', 'सामूहिक सत्र', 'हार्टफुलनेस पहल']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    for (const [id, name, en, url] of EXPLORE) {
        test(`${id} | Explore > ${name} (${en}) navigates within in-hi`, async ({ page }) => {
            await H.openHeaderMenu(page, L.explore);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-HI-HDR-009 | Explore > सामूहिक सत्र (Group Sessions) opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'सामूहिक सत्र' })), /\/in-hi\/heartspots\/?$/,
            { heading: 'अपने आस-पास प्रमाणित प्रशिक्षक या ध्यान केंद्र खोजें', goBack: false });
    });

    // ---------------- परिज्ञान (Insights) menu: every item ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-HI-HDR-012', 'हार्टफुलनेस शोध', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-HI-HDR-024', 'हार्टफुलनेस पत्रिका', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
    ];

    test('HFN-HI-HDR-021 | परिज्ञान (Insights) menu lists all 3 items (Research, Magazine, Bhandara Messages)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        for (const [, name] of INSIGHTS_NEW_TAB) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'भंडारा संदेश' }))).toBeVisible();
    });

    for (const [id, name, en, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Insights > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on in-hi
        });
    }

    test('HFN-HI-HDR-035 | Insights > भंडारा संदेश (Bhandara Messages) opens the in-hi Bhandara Messages page (in-hi only)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'भंडारा संदेश' })), /\/in-hi\/bhandara-messages\/?$/, { heading: 'भंडारा संदेश', goBack: false });
    });

    test('HFN-HI-HDR-014 | आयोजन (Events) link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.events, exact: true })), /\/in-hi\/events\/?$/, { heading: L.events, goBack: false });
    });

    test('HFN-HI-HDR-015 | दान (Donate) link points to contributions portal', async ({ page }) => {
        // in-hi has no own contributions locale (contributions.heartfulness.org/in-hi is 404) - it uses /in-en.
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: L.donate, exact: true })), /contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-HI-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await expect(H.visible(page.getByRole('link', { name: 'निजी प्रशिक्षक' }))).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'निजी प्रशिक्षक' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-HI-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for in-hi)', async ({ page }) => {
        const btn = H.visible(page.getByRole('button', { name: 'Sign In', exact: true }));
        await expect(btn).toBeVisible();
        await expect(btn).toBeEnabled();
    });

    test('HFN-HI-HDR-018 | Search opens Google site search and returns results (Hindi query)', async ({ page }) => {
        const box = page.locator('input.gsc-input').filter({ visible: true }).first();
        await expect(async () => { // a click before hydration is ignored; the Google CSE script loads lazily
            if (!(await box.isVisible())) await page.getByRole('button', { name: 'Type here to search' }).click({ timeout: 10000 });
            await expect(box).toBeVisible({ timeout: 10000 });
        }, 'Google site search box should open').toPass({ timeout: 75000 });
        await box.fill('ध्यान');
        await box.press('Enter');
        await expect(page.locator('.gsc-webResult .gs-title, .gsc-result .gs-title').filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-HI-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-HI-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-HI-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-HI-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-HI-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-HI-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-HI-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-HI-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-HI-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-HI-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-HI-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-HI-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-HI-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-HI-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-HI-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-HI-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-HI-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/], // DEF-HI-HDR-1 fixed 20-Nov-2026: /hr now serves the Croatian site
    ['HFN-HI-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the IN-HI selector; re-clicks until the dialog shows (the button can be clicked before hydration). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: L.locale }).first().click();
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }).toPass({ timeout: 60000 });
    return dialog;
}

// Not exact: the option's accessible name carries more than the label (same matching as in-en).
const option = (dialog, label) => H.visible(dialog.getByRole('button', { name: label }));

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-HI-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-HI-LANG-002 | Selector closes with Escape and stays on in-hi', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(HOME_RE);
    });

    for (const [id, label, url, defect] of LOCALES) {
        test(`${id} | Selecting "${label}" loads the matching site${defect ? ' [' + defect.split(':')[0] + ']' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect.split(':')[0], defect.split(': ')[1]);
            const dialog = await openSelector(page);
            // Some regions (e.g. UK) live on another domain and may open in a new tab.
            const popupPromise = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null);
            await option(dialog, label).click();
            const popup = await popupPromise;
            let landed;
            if (popup) {
                await expect.poll(() => popup.url(), { timeout: 30000 }).toMatch(url);
                landed = popup.url();
                await popup.close();
            } else {
                await expect(page).toHaveURL(url, { timeout: 30000 });
                landed = page.url();
            }
            expect(await H.loadStatus(page.request, landed), `${label} site should load (HTTP < 400)`).toBeLessThan(400);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
