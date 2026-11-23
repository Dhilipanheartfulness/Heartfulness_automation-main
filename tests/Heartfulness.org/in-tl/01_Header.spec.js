// HFN in-tl | Global header: logo, పరిచయం / అన్వేషించండి / లోతుగా శోధించండి menus, ఆర్ధిక సహకారం, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-TL-HDR-xxx, HFN-LANG-xxx -> HFN-TL-LANG-xxx).
// Differences vs in-en (verified on the live in-tl DOM, 20-Nov-2026):
//  * There is no top-level Events link: Events ("కార్యకలాపాలు") is the 5th item of the Explore menu and opens in a new tab
//    (HFN-TL-HDR-014).
//  * Insights (లోతుగా శోధించండి) has Research, Magazine (Telugu editions) and Daaji's Messages - Dil Se, Celebrations,
//    Vraj Vaibhav and the Books submenu do not exist on in-tl, so those scenarios are omitted.
//  * Sign-in is out of scope for in-tl: only the Sign In button's visibility is checked.
//  * The language selector offers 18 locales (in-en suite: 16) - HR and Global added (HFN-TL-LANG-019/020).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN in-tl | 01 Header - logo, menus, events, donate, search, language selector');

const HOME_RE = /\/in-tl\/?$/;
const T = {
    whoWeAre: 'హార్ట్‌ఫుల్‌నెస్ గురించి',          // Who We Are
    connect: 'మాతో కనెక్ట్ అవ్వండి',              // Connect With Us
    practice: 'వ్యక్తిగత సాధన',                  // Individual Practice
    trainer: 'ప్రశిక్షకునితో ధ్యాన సాధన',          // Personal Trainer
    group: 'సామూహిక ధ్యాన సాధన',                // Group Sessions
    initiatives: 'హార్ట్‌ఫుల్‌నెస్ సేవలు',          // Heartfulness Initiatives
    events: 'కార్యకలాపాలు',                      // Events (inside Explore)
    eventsHeading: 'సంఘటనలు',                    // heading of the Events page
};

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-TL-HDR-001 | Header shows logo and all primary controls (no top-level Events link on in-tl)', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-TL-HDR-002 | Logo click from an inner page returns to in-tl home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    test('HFN-TL-HDR-003 | పరిచయం (About) menu lists హార్ట్‌ఫుల్‌నెస్ గురించి and మాతో కనెక్ట్ అవ్వండి', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await expect(H.visible(page.getByRole('link', { name: T.whoWeAre }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: T.connect }))).toBeVisible();
    });

    test('HFN-TL-HDR-004 | About > హార్ట్‌ఫుల్‌నెస్ గురించి (Who We Are) opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.whoWeAre })), /\/in-tl\/about-heartfulness\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-TL-HDR-005 | About > మాతో కనెక్ట్ అవ్వండి (Connect With Us) opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.connect })), /\/in-tl\/connect-with-us\/?$/, { goBack: false });
        await expect(page.getByRole('tab', { name: L.general }).first()).toBeVisible({ timeout: 30000 });
    });

    const EXPLORE = [
        ['HFN-TL-HDR-007', T.practice, 'Individual Practice', /\/in-tl\/heartfulness-practices\/?$/],
        ['HFN-TL-HDR-008', T.trainer, 'Personal Trainer', /\/in-tl\/meditate-online\/?$/],
        ['HFN-TL-HDR-010', T.initiatives, 'Heartfulness Initiatives', /\/in-tl\/heartfulness-initiatives\/?$/],
    ];

    test('HFN-TL-HDR-006 | అన్వేషించండి (Explore) menu lists all 5 options (incl. కార్యకలాపాలు / Events)', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        for (const l of [T.practice, T.trainer, T.group, T.initiatives, T.events]) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    for (const [id, name, en, url] of EXPLORE) {
        test(`${id} | Explore > ${name} (${en}) navigates within in-tl`, async ({ page }) => {
            await H.openHeaderMenu(page, L.explore);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-TL-HDR-009 | Explore > సామూహిక ధ్యాన సాధన (Group Sessions) opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.group })), /\/in-tl\/heartspots\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-TL-HDR-014 | Explore > కార్యకలాపాలు (Events) opens the Events page (new tab, URL + heading verified, tab closed)', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await H.verifyNewTab(page, H.visible(page.getByRole('link', { name: T.events })), /\/in-tl\/events\/?$/, {
            inspect: async (tab) => expect(tab.getByRole('heading', { name: T.eventsHeading }).first()).toBeVisible({ timeout: 45000 }),
        });
        await expect(page).toHaveURL(HOME_RE);
    });

    // ---------------- లోతుగా శోధించండి (Insights) menu: every item ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-TL-HDR-012', 'హార్ట్‌ఫుల్‌నెస్ రీసెర్చ్', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-TL-HDR-024', 'హార్ట్‌ఫుల్‌నెస్ మ్యాగజైన్', 'Heartfulness Magazine', /heartfulness\.org\/magazine/], // links /magazine/te/editions, which redirects to /magazine/editions
        ['HFN-TL-HDR-013', 'దాజీ సందేశాలు', "Daaji's Messages", /daaji\.org/],
    ];

    test('HFN-TL-HDR-021 | లోతుగా శోధించండి (Insights) menu lists all 3 items (Research, Magazine, Daaji\'s Messages)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        for (const [, name] of INSIGHTS_NEW_TAB) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
    });

    for (const [id, name, en, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Insights > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on in-tl
        });
    }

    test('HFN-TL-HDR-015 | ఆర్ధిక సహకారం (Donate) link points to contributions portal', async ({ page }) => {
        // in-tl has no own contributions locale - it uses /in-en (as in-hi / in-mr).
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: L.donate, exact: true })), /contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-TL-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await expect(H.visible(page.getByRole('link', { name: T.trainer }))).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: T.trainer }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-TL-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for in-tl)', async ({ page }) => {
        const btn = H.visible(page.getByRole('button', { name: 'Sign In', exact: true }));
        await expect(btn).toBeVisible();
        await expect(btn).toBeEnabled();
    });

    /** Open the Google site search box (a click before hydration is ignored; the Google CSE script loads lazily). */
    async function openSearch(page) {
        const box = page.locator('input.gsc-input').filter({ visible: true }).first();
        await expect(async () => {
            if (!(await box.isVisible())) await page.getByRole('button', { name: 'Type here to search' }).click({ timeout: 10000 });
            await expect(box).toBeVisible({ timeout: 10000 });
        }, 'Google site search box should open').toPass({ timeout: 75000 });
        return box;
    }
    const results = (page) => page.locator('.gsc-webResult .gs-title, .gsc-result .gs-title').filter({ visible: true });

    test('HFN-TL-HDR-018 | Search opens Google site search and returns results (Telugu query "దాజీ")', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('దాజీ');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-TL-HDR-018b | Search for the Telugu word "ధ్యానం" (meditation) returns results [DEF-TL-HDR-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-HDR-2', 'Site search returns "Your search did not match any results" for common Telugu words such as "ధ్యానం" (meditation) and "హార్ట్‌ఫుల్‌నెస్" - Telugu content is not found, while the Hindi word "ध्यान" returns 20 results on in-hi / in-mr');
        const box = await openSearch(page);
        await box.fill('ధ్యానం');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-TL-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-TL-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-TL-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-TL-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-TL-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-TL-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-TL-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-TL-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-TL-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-TL-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-TL-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-TL-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-TL-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-TL-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-TL-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-TL-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-TL-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-TL-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the IN-TL selector; re-clicks until the dialog shows (the button can be clicked before hydration). */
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

    test('HFN-TL-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-TL-LANG-002 | Selector closes with Escape and stays on in-tl', async ({ page }) => {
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
