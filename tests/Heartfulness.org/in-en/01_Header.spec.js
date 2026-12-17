// HFN in-en | Global header: logo, About / Explore / Insights menus, Events, Donate, Search, Sign In
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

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

    test('HFN-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of ['About', 'Explore', 'Insights', 'ENGLISH', 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: 'Events', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donate', exact: true }))).toBeVisible();
    });

    test('HFN-HDR-002 | Logo click from an inner page returns to in-en home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(/\/in-en\/?$/);
    });

    test('HFN-HDR-003 | About menu lists Who We Are and Connect With Us', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await expect(H.visible(page.getByRole('link', { name: 'Who We Are' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Connect With Us' }))).toBeVisible();
    });

    test('HFN-HDR-004 | About > Who We Are opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Who We Are' })), /\/in-en\/about-heartfulness\/?$/, { heading: 'What is Heartfulness?', goBack: false });
    });

    test('HFN-HDR-005 | About > Connect With Us opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Connect With Us' })), /\/in-en\/connect-with-us\/?$/, { heading: 'Connect with us', goBack: false });
    });

    test('HFN-HDR-006 | Explore menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        for (const l of ['Individual Practice', 'Personal Trainer', 'Group Sessions', 'Heartfulness Initiatives']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    const exploreItems = [
        ['HFN-HDR-007', 'Individual Practice', /\/in-en\/heartfulness-practices\/?$/],
        ['HFN-HDR-008', 'Personal Trainer', /\/in-en\/meditate-online\/?$/],
        ['HFN-HDR-010', 'Heartfulness Initiatives', /\/in-en\/heartfulness-initiatives\/?$/],
    ];
    for (const [id, name, url] of exploreItems) {
        test(`${id} | Explore > ${name} navigates within in-en`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Explore');
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-HDR-009 | Explore > Group Sessions opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const link = H.visible(page.getByRole('link', { name: 'Group Sessions' }));
        // Note: the href is the legacy /in/heartspots/ - the site redirects it to /in-en/heartspots.
        await H.verifySameTab(page, link, /\/in-en\/heartspots\/?$/, { heading: /Find Certified Trainers or Meditation Cent(re|er) nearby/, goBack: false });
    });

    // ---------------- Insights menu: every item ----------------
    const INSIGHTS = [
        ['HFN-HDR-011', 'Dil Se With Daaji', /dilse\.heartfulness\.org/],
        ['HFN-HDR-022', 'Heartfulness Celebrations', /heartfulness\.org\/in-en\/celebrations\/?/],
        ['HFN-HDR-023', 'Vraj Vaibhav Abhiyan', /vrajvaibhav\.org/],
        ['HFN-HDR-012', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-HDR-024', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ['HFN-HDR-013', "Daaji's Messages", /daaji\.org/],
    ];

    test('HFN-HDR-021 | Insights menu lists all 7 items (6 links + Books)', async ({ page }) => {
        await H.openHeaderMenu(page, 'Insights');
        for (const [, name] of INSIGHTS) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(insightsBooks(page)).toBeVisible();
    });

    for (const [id, name, url] of INSIGHTS) {
        test(`${id} | Insights > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Insights');
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/in-en\/?$/); // flow continues on in-en
        });
    }

    // ---------------- Insights > Books submenu: every book ----------------
    // [id, label in the submenu, href fragment, expected new-tab URL, known defect]
    const BOOKS = [
        ['HFN-HDR-026', 'Ashtavakra Mahagita', '/books/ashtavakra-mahagita', /ashtavakra-mahagita/],
        ['HFN-HDR-027', 'The Heart Of Jainism', '/books/the-heart-of-jainism', /the-heart-of-jainism/],
        ['HFN-HDR-028', 'Holy Tirthankar', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-HDR-029', 'The Power Of Paradox', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-HDR-030', 'Designing Destiny', 'designing-destiny', /designing-destiny/], // DEF-015 fixed 18-Nov-2026: now links to heartfulness.org/books/designing-destiny (200)
        ['HFN-HDR-031', 'Wisdom Bridge', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-HDR-032', 'Spiritual Anatomy', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-HDR-033', 'The Heartfulness Way', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-HDR-034', 'The Heartfulness Way, Book 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-HDR-025 | Insights > Books (hover) opens the submenu with all 9 books', async ({ page }) => {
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
            await expect(page).toHaveURL(/\/in-en\/?$/); // flow continues on in-en
        });
    }

    test('HFN-HDR-014 | Events link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Events', exact: true })), /\/in-en\/events\/?$/, { heading: 'Events', goBack: false });
    });

    // 360° icon (added to the header Dec 2026): only the redirection is checked - the tour itself is not tested
    test('HFN-HDR-035 | 360° virtual tour icon opens the Virtual Tour page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Open 360° virtual tour' })), /\/in-en\/virtual-tour\/?$/, { heading: '360° Virtual Tour', goBack: false });
    });

    test('HFN-HDR-015 | Donate link points to contributions portal (in-en)', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Donate', exact: true })), /contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const item = H.visible(page.getByRole('link', { name: 'Personal Trainer' }));
        await expect(item).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Personal Trainer' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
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
    ['HFN-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'ENGLISH' }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(H.visible(dialog.getByRole('button', { name: label }))).toBeVisible();
        }
    });

    test('HFN-LANG-002 | Selector closes with Escape and stays on in-en', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/in-en\/?$/);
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
