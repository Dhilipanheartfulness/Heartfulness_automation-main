// HFN si | Global header: logo, O Nas / Razišči / Preglej menus, Dogodki, Donacije, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-SI-HDR-xxx, HFN-LANG-xxx -> HFN-SI-LANG-xxx).
// Differences vs in-en (verified on the live si DOM, 24-Nov-2026):
//  * Top-level links Dogodki (Events) and Donacije (Donate - donations.heartfulness.org, not the contributions portal).
//  * Insights (Preglej) has Raziskave (Research), Revija (Magazine) and Sporočila Ob Bhandarah - no Dil Se, Celebrations,
//    Vraj Vaibhav, Daaji's Messages or Books submenu, so those scenarios are omitted.
//  * Sign-in is out of scope for si: only the Sign In button's visibility is checked.
//  * The language selector offers 18 locales (in-en suite: 16) - HR and Global added (HFN-SI-LANG-019/020).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN si | 01 Header - logo, menus, events, donate, search, language selector');

const HOME_RE = /\/si\/?$/;
const T = {
    whoWeAre: 'Kdo Smo',              // Who We Are
    connect: 'Povežite Se Z Nami',                    // Connect With Us
    practice: 'Samostojna Vadba',                     // Individual Practice
    trainer: 'Osebni Trenerji',              // Personal Trainer
    group: 'Skupinske Aktivnosti',                // Group Sessions
    initiatives: 'Heartfulness Pobude',        // Heartfulness Initiatives
};

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-SI-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-SI-HDR-002 | Logo click from an inner page returns to si home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    test('HFN-SI-HDR-003 | O Nas (About) menu lists Kdo Smo and Povežite Se Z Nami', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await expect(H.visible(page.getByRole('link', { name: T.whoWeAre }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: T.connect }))).toBeVisible();
    });

    test('HFN-SI-HDR-004 | About > Kdo Smo (Who We Are) opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.whoWeAre })), /\/si\/about-heartfulness\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-SI-HDR-005 | About > Povežite Se Z Nami (Connect With Us) opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.connect })), /\/si\/connect-with-us\/?$/, { goBack: false });
        await expect(page.locator('form input[name="first_name"]').first()).toBeVisible({ timeout: 30000 }); // the contact form
    });

    const EXPLORE = [
        ['HFN-SI-HDR-007', T.practice, 'Individual Practice', /\/si\/heartfulness-practices\/?$/],
        ['HFN-SI-HDR-008', T.trainer, 'Personal Trainer', /\/si\/meditate-online\/?$/],
        ['HFN-SI-HDR-010', T.initiatives, 'Heartfulness Initiatives', /\/si\/heartfulness-initiatives\/?$/],
    ];

    test('HFN-SI-HDR-006 | Razišči (Explore) menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        for (const l of [T.practice, T.trainer, T.group, T.initiatives]) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    for (const [id, name, en, url] of EXPLORE) {
        test(`${id} | Explore > ${name} (${en}) navigates within si`, async ({ page }) => {
            await H.openHeaderMenu(page, L.explore);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-SI-HDR-009 | Explore > Skupinske Aktivnosti (Group Sessions) opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.group })), /\/si\/heartspots\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-SI-HDR-014 | Dogodki (Events) link opens the Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.events, exact: true })), /\/si\/events\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: L.events, exact: true }).first()).toBeVisible({ timeout: 45000 });
    });

    // ---------------- Preglej (Insights) menu: every item ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-SI-HDR-024', 'Heartfulness Revija', 'Heartfulness Magazine', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/],
    ];
    const RESEARCH = 'Heartfulness Raziskave';
    const BHANDARA = 'Sporočila Ob Bhandarah';

    test('HFN-SI-HDR-021 | Preglej (Insights) menu lists all 3 items (Raziskave, Revija, Sporočila Ob Bhandarah)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        for (const name of [RESEARCH, 'Heartfulness Revija', BHANDARA]) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
    });

    test('HFN-SI-HDR-012 | Preglej > Heartfulness Raziskave opens the production research page (new tab)', async ({ page }) => {
        // (jp DEF-JP-HDR-3 - link to the staging server - does not occur on si)
        await H.openHeaderMenu(page, L.insights);
        const link = H.visible(page.getByRole('link', { name: RESEARCH }));
        await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?heartfulness\.org\/research|heartfulnessinstitute\.org\/research/);
        await H.verifyNewTab(page, link, /heartfulness\.org\/research/);
    });

    test('HFN-SI-HDR-035 | Preglej > Sporočila Ob Bhandarah opens the si Bhandara Messages page', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: BHANDARA })), /\/si\/bhandara-messages\/?$/);
    });

    for (const [id, name, en, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Insights > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on si
        });
    }

    test('HFN-SI-HDR-015 | Donacije (Donate) opens a donation page for Slovenia (not the Indian in-en portal) [DEF-SI-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-HDR-1', 'Donacije (Donate) links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Slovenian visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: L.donate, exact: true }));
        await expect(link).toHaveAttribute('href', /donations\.heartfulness\.org|contributions\.heartfulness\.org/);
        await link.click();
        // donations.heartfulness.org redirects: wait for the page the visitor finally lands on
        await expect(page).not.toHaveURL(/^https:\/\/donations\.heartfulness\.org/, { timeout: 45000 });
        await page.waitForLoadState('domcontentloaded');
        test.info().annotations.push({ type: 'link', description: `Donacije -> ${page.url()}` });
        expect(page.url(), 'donation page for Slovenia').not.toMatch(/contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-SI-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await expect(H.visible(page.getByRole('link', { name: T.trainer }))).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: T.trainer }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-SI-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for si)', async ({ page }) => {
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

    test('HFN-SI-HDR-018 | Search opens Google site search and returns results (query "meditation")', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('meditation');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-SI-HDR-018b | Search for the Slovenian word "Meditacija" (meditation) returns results [DEF-SI-HDR-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-HDR-2', 'Site search returns no results for the Slovenian word "Meditacija" (meditation) - only English words (e.g. "meditation") find anything');
        const box = await openSearch(page);
        await box.fill('Meditacija');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-SI-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-SI-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-SI-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-SI-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-SI-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-SI-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-SI-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-SI-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-SI-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-SI-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-SI-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-SI-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-SI-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-SI-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-SI-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-SI-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-SI-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-SI-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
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

    test('HFN-SI-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-SI-LANG-002 | Selector closes with Escape and stays on si', async ({ page }) => {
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
