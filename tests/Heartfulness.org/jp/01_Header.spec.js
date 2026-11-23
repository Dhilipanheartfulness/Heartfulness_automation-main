// HFN jp | Global header: logo, はじめに / 体験 / その他活動 menus, イベント, ご寄付, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-JP-HDR-xxx, HFN-LANG-xxx -> HFN-JP-LANG-xxx).
// Differences vs in-en (verified on the live jp DOM, 20-Nov-2026):
//  * Top-level links イベント (Events) and ご寄付 (Donate - the jp donations page, not the contributions portal).
//  * Insights (その他活動) has Research, Magazine and Bhandara Messages (英語 = in English) - no Dil Se, Celebrations,
//    Vraj Vaibhav, Daaji's Messages or Books submenu, so those scenarios are omitted.
//  * Sign-in is out of scope for jp: only the Sign In button's visibility is checked.
//  * The language selector offers 18 locales (in-en suite: 16) - HR and Global added (HFN-JP-LANG-019/020).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN jp | 01 Header - logo, menus, events, donate, search, language selector');

const HOME_RE = /\/jp\/?$/;
const T = {
    whoWeAre: 'Heartfulnessとは',              // Who We Are
    connect: 'お問い合わせ',                    // Connect With Us
    practice: '日々の実践',                     // Individual Practice
    trainer: 'オンライン個別体験',              // Personal Trainer
    group: 'グループセッション',                // Group Sessions
    initiatives: 'Heartfulness 活動(英)',        // Heartfulness Initiatives
};

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-JP-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-JP-HDR-002 | Logo click from an inner page returns to jp home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    test('HFN-JP-HDR-003 | はじめに (About) menu lists Heartfulnessとは and お問い合わせ', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await expect(H.visible(page.getByRole('link', { name: T.whoWeAre }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: T.connect }))).toBeVisible();
    });

    test('HFN-JP-HDR-004 | About > Heartfulnessとは (Who We Are) opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.whoWeAre })), /\/jp\/about-heartfulness\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-JP-HDR-005 | About > お問い合わせ (Connect With Us) opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.connect })), /\/jp\/connect-with-us\/?$/, { goBack: false });
        await expect(page.locator('form input[name="first_name"]').first()).toBeVisible({ timeout: 30000 }); // the contact form
    });

    const EXPLORE = [
        ['HFN-JP-HDR-007', T.practice, 'Individual Practice', /\/jp\/heartfulness-practices\/?$/],
        ['HFN-JP-HDR-008', T.trainer, 'Personal Trainer', /\/jp\/meditate-online\/?$/],
        ['HFN-JP-HDR-010', T.initiatives, 'Heartfulness Initiatives', /\/jp\/heartfulness-initiatives\/?$/],
    ];

    test('HFN-JP-HDR-006 | 体験 (Explore) menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        for (const l of [T.practice, T.trainer, T.group, T.initiatives]) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    for (const [id, name, en, url] of EXPLORE) {
        test(`${id} | Explore > ${name} (${en}) navigates within jp`, async ({ page }) => {
            await H.openHeaderMenu(page, L.explore);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-JP-HDR-009 | Explore > グループセッション (Group Sessions) opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.group })), /\/jp\/heartspots\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-JP-HDR-014 | イベント (Events) link opens the Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.events, exact: true })), /\/jp\/events\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: L.events, exact: true }).first()).toBeVisible({ timeout: 45000 });
    });

    // ---------------- その他活動 (Insights) menu: every item ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-JP-HDR-024', 'Heartfulness Magazine', 'Heartfulness Magazine', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/],
    ];
    const RESEARCH = 'Heartfulness Research';
    const BHANDARA = 'Bhandara Messages';

    test('HFN-JP-HDR-021 | その他活動 (Insights) menu lists all 3 items (Research, Magazine, Bhandara Messages)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        for (const name of [RESEARCH, 'Heartfulness Magazine', BHANDARA]) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
    });

    test('HFN-JP-HDR-012 | Insights > Heartfulness Research opens the production research page (new tab) [DEF-JP-HDR-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-HDR-3', 'Insights > "Heartfulness Research (英語)" links to the STAGING server https://awsstaging.heartfulness.org/research instead of https://heartfulness.org/research (desktop and mobile menu)');
        await H.openHeaderMenu(page, L.insights);
        const link = H.visible(page.getByRole('link', { name: RESEARCH }));
        await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?heartfulness\.org\/research|heartfulnessinstitute\.org\/research/);
        await H.verifyNewTab(page, link, /heartfulness\.org\/research/);
    });

    test('HFN-JP-HDR-035 | Insights > Bhandara Messages opens the jp Bhandara Messages page', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: BHANDARA })), /\/jp\/bhandara-messages\/?$/);
    });

    for (const [id, name, en, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Insights > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on jp
        });
    }

    test('HFN-JP-HDR-015 | ご寄付 (Donate) link opens the jp donations page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.donate, exact: true })), /\/jp\/donations\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: 'ご寄付' }).first()).toBeVisible({ timeout: 45000 });
    });

    test('HFN-JP-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await expect(H.visible(page.getByRole('link', { name: T.trainer }))).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: T.trainer }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-JP-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for jp)', async ({ page }) => {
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

    test('HFN-JP-HDR-018 | Search opens Google site search and returns results (query "meditation")', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('meditation');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-JP-HDR-018b | Search for the Japanese word "瞑想" (meditation) returns results [DEF-JP-HDR-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-HDR-2', 'Site search returns "Your search did not match any results" for Japanese words such as "瞑想" (meditation), "ハートフルネス" and "ダジ" - only English words (e.g. "meditation": 20 results) find anything');
        const box = await openSearch(page);
        await box.fill('瞑想');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-JP-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-JP-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-JP-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-JP-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-JP-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-JP-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-JP-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-JP-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-JP-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-JP-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-JP-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-JP-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-JP-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-JP-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-JP-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-JP-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-JP-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-JP-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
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

    test('HFN-JP-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-JP-LANG-002 | Selector closes with Escape and stays on jp', async ({ page }) => {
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
