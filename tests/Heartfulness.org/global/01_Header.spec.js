// HFN global | Global header: logo, About / Explore / Insights menus, Events, Donate, Search, Sign In
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN global | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

/** The "Books (New)" entry of the open Insights menu. */
const insightsBooks = (page) => page.locator('header').getByText('Books', { exact: false }).filter({ visible: true }).first();

/** Open Insights and hover "Books" so the books submenu is shown. */
async function openBooksSubmenu(page) {
    await H.openHeaderMenu(page, 'Insights');
    await insightsBooks(page).hover();
    await expect(page.locator('header a[href*="/books/ashtavakra-mahagita"]').filter({ visible: true }).first()).toBeVisible();
}

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-GLOBAL-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of ['About', 'Explore', 'Insights', 'GLOBAL', 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: 'Events', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donate', exact: true }))).toBeVisible();
    });

    test('HFN-GLOBAL-HDR-002 | Logo click from an inner page returns to global home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(/\/global\/?$/);
    });

    test('HFN-GLOBAL-HDR-003 | About menu lists Who We Are and Connect With Us', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await expect(H.visible(page.getByRole('link', { name: 'Who We Are' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Connect With Us' }))).toBeVisible();
    });

    test('HFN-GLOBAL-HDR-004 | About > Who We Are opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Who We Are' })), /\/global\/about-heartfulness\/?$/, { heading: 'What is Heartfulness?', goBack: false });
    });

    test('HFN-GLOBAL-HDR-005 | About > Connect With Us opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Connect With Us' })), /\/global\/connect-with-us\/?$/, { heading: 'Connect with us', goBack: false });
    });

    test('HFN-GLOBAL-HDR-006 | Explore menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        for (const l of ['Individual Practice', 'Personal Trainer', 'Group Sessions', 'Heartfulness Initiatives']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    const exploreItems = [
        ['HFN-GLOBAL-HDR-007', 'Individual Practice', /\/global\/heartfulness-practices\/?$/],
        ['HFN-GLOBAL-HDR-008', 'Personal Trainer', /\/global\/meditate-online\/?$/],
        ['HFN-GLOBAL-HDR-010', 'Heartfulness Initiatives', /\/global\/heartfulness-initiatives\/?$/],
    ];
    for (const [id, name, url] of exploreItems) {
        test(`${id} | Explore > ${name} navigates within global`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Explore');
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-GLOBAL-HDR-009 | Explore > Group Sessions opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const link = H.visible(page.getByRole('link', { name: 'Group Sessions' }));
        // Note: the href is the legacy /in/heartspots/ - the site redirects it to /global/heartspots.
        await H.verifySameTab(page, link, /\/global\/heartspots\/?$/, { heading: /Find Certified Trainers or Meditation Cent(re|er) nearby/, goBack: false });
    });

    // ---------------- Insights menu: every item ----------------
    const INSIGHTS = [
        ['HFN-GLOBAL-HDR-011', 'Dil Se With Daaji', /dilse\.heartfulness\.org/],
        ['HFN-GLOBAL-HDR-022', 'Heartfulness Celebrations', /heartfulness\.org\/in-en\/celebrations\/?/], // global has no Celebrations page
        ['HFN-GLOBAL-HDR-023', 'Vraj Vaibhav Abhiyan', /vrajvaibhav\.org/],
        ['HFN-GLOBAL-HDR-012', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-GLOBAL-HDR-024', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ['HFN-GLOBAL-HDR-013', "Daaji's Messages", /daaji\.org/],
    ];

    test('HFN-GLOBAL-HDR-021 | Insights menu lists all 7 items (6 links + Books)', async ({ page }) => {
        await H.openHeaderMenu(page, 'Insights');
        for (const [, name] of INSIGHTS) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(insightsBooks(page)).toBeVisible();
    });

    for (const [id, name, url] of INSIGHTS) {
        test(`${id} | Insights > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Insights');
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/global\/?$/); // flow continues on global
        });
    }

    // ---------------- Insights > Books submenu: every book ----------------
    // [id, label in the submenu, href fragment, expected new-tab URL, known defect]
    const BOOKS = [
        ['HFN-GLOBAL-HDR-026', 'Ashtavakra Mahagita', '/books/ashtavakra-mahagita', /ashtavakra-mahagita/],
        ['HFN-GLOBAL-HDR-027', 'The Heart Of Jainism', '/books/the-heart-of-jainism', /the-heart-of-jainism/],
        ['HFN-GLOBAL-HDR-028', 'Holy Tirthankar', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-GLOBAL-HDR-029', 'The Power Of Paradox', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-GLOBAL-HDR-030', 'Designing Destiny', 'designing-destiny', /designing-destiny/], // DEF-GLOBAL-015 fixed 18-Nov-2026: now links to heartfulness.org/books/designing-destiny (200)
        ['HFN-GLOBAL-HDR-031', 'Wisdom Bridge', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-GLOBAL-HDR-032', 'Spiritual Anatomy', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-GLOBAL-HDR-033', 'The Heartfulness Way', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-GLOBAL-HDR-034', 'The Heartfulness Way, Book 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-GLOBAL-HDR-025 | Insights > Books (hover) opens the submenu with all 9 books', async ({ page }) => {
        await openBooksSubmenu(page);
        for (const [, label, hrefPart] of BOOKS) {
            const link = bookLink(page, hrefPart);
            await expect(link, `${label} in Books submenu`).toBeVisible();
            await expect(link).toContainText(label);
        }
    });

    for (const [id, label, hrefPart, url, defect] of BOOKS) {
        test(`${id} | Insights > Books > ${label} opens in a new tab (URL + page load verified, tab closed)${defect ? ' [' + defect.split(':')[0] + ']' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect.split(':')[0], defect.split(': ')[1]);
            await openBooksSubmenu(page);
            const opened = await H.verifyNewTab(page, bookLink(page, hrefPart), url);
            expect(await H.loadStatus(page.request, opened), `${label} page should load (HTTP < 400)`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/global\/?$/); // flow continues on global
        });
    }

    test('HFN-GLOBAL-HDR-014 | Events link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Events', exact: true })), /\/global\/events\/?$/, { heading: 'Events', goBack: false });
    });

    // 360° icon (added to the header Dec 2026): only the redirection is checked - the tour itself is not tested
    test('HFN-GLOBAL-HDR-035 | 360° virtual tour icon opens the Virtual Tour page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Open 360° virtual tour' })), /\/global\/virtual-tour\/?$/, { heading: '360° Virtual Tour', goBack: false });
    });

    test('HFN-GLOBAL-HDR-015 | Donate opens a global donation page (not the Indian in-en portal) [DEF-GLOBAL-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-GLOBAL-HDR-1', 'Donate (header + footer) goes to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - global visitors get the India donation page');
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Donate', exact: true })), /contributions\.heartfulness\.org\/(?!in-en)/);
    });

    test('HFN-GLOBAL-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const item = H.visible(page.getByRole('link', { name: 'Personal Trainer' }));
        await expect(item).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Personal Trainer' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-GLOBAL-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-GLOBAL-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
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
    ['HFN-GLOBAL-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-GLOBAL-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-GLOBAL-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-GLOBAL-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-GLOBAL-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-GLOBAL-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-GLOBAL-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-GLOBAL-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-GLOBAL-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-GLOBAL-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-GLOBAL-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-GLOBAL-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-GLOBAL-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-GLOBAL-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-GLOBAL-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-GLOBAL-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-GLOBAL-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-GLOBAL-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'GLOBAL', exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-GLOBAL-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(H.visible(dialog.getByRole('button', { name: label }))).toBeVisible();
        }
    });

    test('HFN-GLOBAL-LANG-002 | Selector closes with Escape and stays on global', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/global\/?$/);
    });

    for (const [id, label, url] of LOCALES) {
        test(`${id} | Selecting "${label}" loads the matching site`, async ({ page }) => {
            const dialog = await openSelector(page);
            const option = H.visible(dialog.getByRole('button', { name: label }));
            // Some regions (e.g. UK) live on another domain and may open in a new tab.
            const popupPromise = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null);
            await option.click();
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
