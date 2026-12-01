// HFN ua | Global header: logo, Про Нас / Практика / Інформація menus, Події, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-UA-HDR-xxx, HFN-LANG-xxx -> HFN-UA-LANG-xxx).
// Differences vs in-en (verified on the live ua DOM, 01-Dec-2026):
//  * Про Нас (About): Heartfulness В Світі (/ua/about-heartfulness/), Heartfulness В Україні (/ua/about-heartfulness-in-Ukraine/),
//    Центри В Світі (/ua/heartspots/), Зв'язатись Із Нами (/ua/connect-with-us/).
//  * Практика (Explore): Майстер Класи (/ua/masterclasses_ua/), Індивідуальна Практика (/ua/heartfulness-practices/),
//    Молитва За Людство (/ua/universal-prayer/), Медитація Онлайн (/ua/meditate-online/).
//  * Інформація (Insights): Блог, Поширені Запитання (FAQ), Ініціативи (same tab) + Журнал (англ), Дослідження (англ) (new tab).
//    No Books submenu, no Dil Se / Celebrations / Vraj Vaibhav / Daaji's Messages, so those scenarios are omitted.
//  * Top-level link Події (Events). NO Donate in the header (Donate = footer "Пожертви", 03_Footer).
//  * Sign-in is out of scope for ua: only the Sign In button's visibility is checked.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN ua | 01 Header - logo, menus, events, search, language selector');

const HOME_RE = /\/ua\/?$/;

// [id, menu, link text, expected URL, English meaning]
const ABOUT = [
    ['HFN-UA-HDR-004', 'Heartfulness В Світі', /\/ua\/about-heartfulness\/?$/, 'Heartfulness in the world (About Heartfulness)'],
    ['HFN-UA-HDR-004b', 'Heartfulness В Україні', /\/ua\/about-heartfulness-in-Ukraine\/?$/, 'Heartfulness in Ukraine'],
    ['HFN-UA-HDR-004c', 'Центри В Світі', /\/ua\/heartspots\/?$/, 'Centres in the world (Heartspots)'],
    ['HFN-UA-HDR-005', "Зв'язатись Із Нами", /\/ua\/connect-with-us\/?$/, 'Connect With Us'],
];
const EXPLORE = [
    ['HFN-UA-HDR-007', 'Майстер Класи', /\/ua\/masterclasses_ua\/?$/, 'Masterclasses'],
    ['HFN-UA-HDR-008', 'Індивідуальна Практика', /\/ua\/heartfulness-practices\/?$/, 'Individual Practice'],
    ['HFN-UA-HDR-009', 'Молитва За Людство', /\/ua\/universal-prayer\/?$/, 'Prayer for Humanity'],
    ['HFN-UA-HDR-010', 'Медитація Онлайн', /\/ua\/meditate-online\/?$/, 'Meditate Online'],
];
const INSIGHTS_SAME_TAB = [
    ['HFN-UA-HDR-012', 'Блог', /\/ua\/heartfulness-blogs\/?$/, 'Blog'],
    ['HFN-UA-HDR-013', 'Поширені Запитання', /\/ua\/faq\/?$/, 'FAQ'],
    ['HFN-UA-HDR-019', 'Ініціативи', /\/ua\/heartfulness-initiatives\/?$/, 'Initiatives'],
];
const INSIGHTS_NEW_TAB = [
    ['HFN-UA-HDR-024', 'Журнал (англ)', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/, 'Magazine (English)'],
    ['HFN-UA-HDR-020', 'Дослідження (англ)', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/, 'Research (English)'],
];
const menuLink = (page, name) => H.visible(page.getByRole('link', { name, exact: true }));

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-UA-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
    });

    test('HFN-UA-HDR-002 | Logo click from an inner page returns to ua home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    const MENUS = [['HFN-UA-HDR-003', L.about, 'About', ABOUT], ['HFN-UA-HDR-006', L.explore, 'Explore', EXPLORE],
        ['HFN-UA-HDR-021', L.insights, 'Insights', [...INSIGHTS_SAME_TAB, ...INSIGHTS_NEW_TAB]]];
    for (const [id, menu, en, items] of MENUS) {
        test(`${id} | ${menu} (${en}) menu lists all ${items.length} items`, async ({ page }) => {
            await H.openHeaderMenu(page, menu);
            for (const [, name] of items) await expect(menuLink(page, name), name).toBeVisible();
        });
    }

    for (const [menu, items] of [[L.about, ABOUT], [L.explore, EXPLORE], [L.insights, INSIGHTS_SAME_TAB]]) {
        for (const [id, name, url, en] of items) {
            test(`${id} | ${menu} > ${name} (${en}) opens its ua page (same tab)`, async ({ page }) => {
                await H.openHeaderMenu(page, menu);
                await H.verifySameTab(page, menuLink(page, name), url, { goBack: false });
                await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
            });
        }
    }

    for (const [id, name, url, en] of INSIGHTS_NEW_TAB) {
        test(`${id} | ${L.insights} > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, menuLink(page, name), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on ua
        });
    }

    test('HFN-UA-HDR-014 | Події (Events) link opens the Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.events, exact: true })), /\/ua\/events\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: L.events, exact: true }).first()).toBeVisible({ timeout: 45000 });
    });

    test('HFN-UA-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await expect(menuLink(page, 'Медитація Онлайн')).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Медитація Онлайн', exact: true }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-UA-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for ua)', async ({ page }) => {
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

    test('HFN-UA-HDR-018 | Search opens Google site search and returns results (query "meditation")', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('meditation');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-UA-HDR-018b | Search for the Ukrainian word "медитація" (meditation) returns results', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('медитація');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-UA-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-UA-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-UA-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-UA-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-UA-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-UA-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-UA-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-UA-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-UA-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-UA-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-UA-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-UA-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-UA-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-UA-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-UA-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-UA-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-UA-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-UA-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the UA language selector; re-clicks until the dialog shows (the button can be clicked before hydration). */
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

    test('HFN-UA-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-UA-LANG-002 | Selector closes with Escape and stays on ua', async ({ page }) => {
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
