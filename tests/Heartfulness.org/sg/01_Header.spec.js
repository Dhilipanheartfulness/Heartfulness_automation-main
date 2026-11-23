// HFN sg | Global header: logo, About / Find Us / Explore (+ Insights submenu) / Events menus, Donate, Search, Sign In,
// language selector. Mirrors in-en 01_Header (HFN-HDR-xxx -> HFN-SG-HDR-xxx); sg has its own menu structure.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/01_Header.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 01 Header - logo, menus, donate, search, sign-in, language selector');

const LOGO = 'HeartfulnessLogo_Blk_Pwd';
const menuLink = (page, name) => H.visible(page.locator('header').getByRole('link', { name, exact: true }));

/** Open Explore and hover "Insights" so its submenu is shown. */
async function openInsightsSubmenu(page) {
    await H.openHeaderMenu(page, H.L.explore);
    const insights = page.locator('header').getByText('Insights', { exact: true }).filter({ visible: true }).first();
    await expect(async () => {
        await insights.hover();
        await expect(menuLink(page, 'Heartfulness Research')).toBeVisible({ timeout: 3000 });
    }, 'Explore > Insights submenu should open').toPass({ timeout: 30000 });
}

// [menu, [ [id, item, expected URL, expected heading] ]]
const MENUS = [
    ['About', 'HFN-SG-HDR-003', [
        ['HFN-SG-HDR-004', 'Who We Are', /\/sg\/about-heartfulness\/?$/, 'What is Heartfulness?'],
        ['HFN-SG-HDR-005', 'Experiences', /\/sg\/experiences\/?$/, /Experiences/i],
    ]],
    ['Find Us', 'HFN-SG-HDR-035', [
        ['HFN-SG-HDR-036', 'Contact Us', /\/sg\/contact-us\/?$/, 'Contact Us'],
        ['HFN-SG-HDR-037', 'Singapore Heartfulness Center', /\/sg\/sg-hfn-center\/?$/, /Singapore.s Heartfulness Center/i],
        ['HFN-SG-HDR-038', 'Meditation Timings & Locations', /\/sg\/timings-locations\/?$/, /Meditation Session/i],
    ]],
    ['Explore', 'HFN-SG-HDR-006', [
        ['HFN-SG-HDR-007', 'Individual Practice', /\/sg\/practice\/?$/, 'Four daily practices'],
        ['HFN-SG-HDR-008', 'Personal Trainer', /\/sg\/meditate-online\/?$/, 'Meditate online'],
        ['HFN-SG-HDR-009', 'Group Sessions', /\/sg\/timings-locations\/?$/, /Meditation Session/i],
    ]],
    ['Events', 'HFN-SG-HDR-019', [
        ['HFN-SG-HDR-014', 'Our Journey So Far', /\/sg\/event-history\/?$/, /Highlights & Happenings/i],
        ['HFN-SG-HDR-020', "What's Next", /\/sg\/events\/?$/, 'Events'],
    ]],
];

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-SG-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: LOGO }).first()).toBeVisible();
        for (const b of [H.L.about, H.L.findUs, H.L.explore, H.L.events, H.L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true })), `header button "${b}"`).toBeVisible();
        }
        await expect(menuLink(page, H.L.donate)).toBeVisible();
    });

    test('HFN-SG-HDR-002 | Logo click from an inner page returns to sg home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: LOGO }) }).first().click();
        await expect(page).toHaveURL(/\/sg\/?$/);
    });

    for (const [menu, listId, items] of MENUS) {
        test(`${listId} | ${menu} menu lists ${items.map((i) => i[1]).join(', ')}`, async ({ page }) => {
            await H.openHeaderMenu(page, menu);
            for (const [, name] of items) await expect(menuLink(page, name), `${menu} > ${name}`).toBeVisible();
        });
        for (const [id, name, url, heading] of items) {
            test(`${id} | ${menu} > ${name} opens ${url.source.replace(/\\/g, '').replace(/\?\$$/, '')}`, async ({ page }) => {
                await H.openHeaderMenu(page, menu);
                await H.verifySameTab(page, menuLink(page, name), url, { goBack: false });
                await expect(H.visible(page.getByRole('heading', { name: heading })), `heading ${heading}`).toBeVisible({ timeout: 20000 });
            });
        }
    }

    // ---------------- Explore > Insights submenu: every item ----------------
    const INSIGHTS = [
        ['HFN-SG-HDR-012', 'Heartfulness Research', /heartfulness\.org\/research/, true],
        ['HFN-SG-HDR-010', 'Heartfulness Initiatives', /heartfulness\.org\/sg\/heartfulness-initiatives\/?$/, false],
        ['HFN-SG-HDR-024', 'Heartfulness Magazine', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/, true],
        ['HFN-SG-HDR-013', "Daaji's Messages", /daaji\.org/, true],
    ];

    test('HFN-SG-HDR-021 | Explore > Insights (hover) opens the submenu with all 4 items', async ({ page }) => {
        await openInsightsSubmenu(page);
        for (const [, name] of INSIGHTS) await expect(menuLink(page, name), `Insights > ${name}`).toBeVisible();
    });

    for (const [id, name, url, newTab] of INSIGHTS) {
        test(`${id} | Explore > Insights > ${name} ${newTab ? 'opens in a new tab (URL + page load verified, tab closed)' : 'opens in the same tab'}`, async ({ page }) => {
            await openInsightsSubmenu(page);
            if (newTab) {
                const opened = await H.verifyNewTab(page, menuLink(page, name), url);
                expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
                await expect(page).toHaveURL(/\/sg\/?$/); // flow continues on sg
            } else {
                await H.verifySameTab(page, menuLink(page, name), url, { heading: 'Explore. Experience. Evolve.', goBack: false });
            }
        });
    }

    test('HFN-SG-HDR-015 | Donate opens the sg Donate page', async ({ page }) => {
        await H.verifySameTab(page, menuLink(page, H.L.donate), /\/sg\/donate\/?$/, { heading: 'Make a Meaningful Contribution', goBack: false });
    });

    test('HFN-SG-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, H.L.explore);
        await expect(menuLink(page, 'Personal Trainer')).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.locator('header').getByRole('link', { name: 'Personal Trainer' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-SG-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-SG-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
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
    ['HFN-SG-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-SG-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-SG-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-SG-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-SG-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-SG-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-SG-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-SG-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-SG-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-SG-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-SG-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-SG-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-SG-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-SG-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-SG-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-SG-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-SG-LANG-020', 'Global', /heartfulness\.org\/(global\/?)?$/],
    ['HFN-SG-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
];

/** A site option in the selector, matched by its visible label (its accessible name also carries the flag image). */
const option = (dialog, label) => H.visible(dialog.locator('button').filter({ hasText: new RegExp(`^\\s*${H.esc(label)}\\s*$`) }));

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: H.L.locale, exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-SG-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with every site', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `option "${label}"`).toBeAttached();
        }
    });

    test('HFN-SG-LANG-002 | Selector closes with Escape and stays on sg', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/sg\/?$/);
    });

    for (const [id, label, url] of LOCALES) {
        test(`${id} | Selecting "${label}" loads the matching site`, async ({ page }) => {
            const dialog = await openSelector(page);
            const opt = option(dialog, label);
            await opt.scrollIntoViewIfNeeded(); // the dialog body scrolls (Africa / Global are below the fold)
            // Some regions (e.g. UK) live on another domain and may open in a new tab.
            const popupPromise = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null);
            await opt.click();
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
