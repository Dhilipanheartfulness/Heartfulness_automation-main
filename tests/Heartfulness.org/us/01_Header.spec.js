// HFN us | Global header: logo, About / Explore / Insights menus, Events, Donate, Search, Sign In
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN us | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

/** The "Books (New)" entry of the open Insights menu. */
const insightsBooks = (page) => page.locator('header').getByText('Books', { exact: false }).filter({ visible: true }).first();

/** Open Insights and hover "Books" so the books submenu is shown. */
async function openBooksSubmenu(page) {
    await H.openHeaderMenu(page, 'Insights');
    await insightsBooks(page).hover();
    await expect(page.locator('header a[href*="/books/the-power-of-paradox"]').filter({ visible: true }).first()).toBeVisible();
}

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-US-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of ['About', 'Explore', 'Insights', 'US', 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: 'Events', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donate', exact: true }))).toBeVisible();
    });

    test('HFN-US-HDR-002 | Logo click from an inner page returns to us home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(/\/us\/?$/);
    });

    test('HFN-US-HDR-003 | About menu lists Who We Are and Connect With Us', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await expect(H.visible(page.getByRole('link', { name: 'Who We Are' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Connect With Us' }))).toBeVisible();
    });

    test('HFN-US-HDR-004 | About > Who We Are opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Who We Are' })), /\/us\/about-heartfulness\/?$/, { heading: 'What is Heartfulness', goBack: false });
    });

    test('HFN-US-HDR-005 | About > Connect With Us opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Connect With Us' })), /\/us\/connect-with-us\/?$/, { heading: 'Connect with us', goBack: false });
    });

    test('HFN-US-HDR-006 | Explore menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        for (const l of ['Individual Practice', 'Personal Trainer', 'Group Sessions', 'Heartfulness Initiatives']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    const exploreItems = [
        ['HFN-US-HDR-007', 'Individual Practice', /\/us\/heartfulness-practices\/?$/],
        ['HFN-US-HDR-008', 'Personal Trainer', /\/us\/meditate-online\/?$/],
        ['HFN-US-HDR-010', 'Heartfulness Initiatives', /\/us\/heartfulness-initiatives\/?$/],
    ];
    for (const [id, name, url] of exploreItems) {
        test(`${id} | Explore > ${name} navigates within us`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Explore');
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-US-HDR-009 | Explore > Group Sessions opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const link = H.visible(page.getByRole('link', { name: 'Group Sessions' }));
        // Note: the href is the legacy /in/heartspots/ - the site redirects it to /us/heartspots.
        await H.verifySameTab(page, link, /\/us\/heartspots\/?$/, { heading: /Find Certified Trainers or Meditation Cent(re|er) nearby/, goBack: false });
    });

    // ---------------- Insights menu: every item ----------------
    // us Insights: Heartfulness Research, Heartfulness Magazine, Daaji's Messages (daaji.org) (all open in a new tab) + Books.
    // (no Bhandara Messages on us - no-en has it)
    // (in-en's Dil Se With Daaji / Celebrations / Vraj Vaibhav Abhiyan / Daaji's Messages are not on us.)
    const INSIGHTS = [
        ['HFN-US-HDR-012', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-US-HDR-024', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ['HFN-US-HDR-013', "Daaji's Messages", /daaji\.org\/(daaji-messages|wisdom\/messages)/], // daaji.org redirects to /wisdom/messages
    ];

    test('HFN-US-HDR-021 | Insights menu lists all 4 items (Research, Magazine, Daaji\'s Messages + Books)', async ({ page }) => {
        await H.openHeaderMenu(page, 'Insights');
        for (const [, name] of INSIGHTS) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(insightsBooks(page)).toBeVisible();
    });

    for (const [id, name, url] of INSIGHTS) {
        test(`${id} | Insights > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Insights');
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/us\/?$/); // flow continues on us
        });
    }

    // ---------------- Insights > Books submenu: every book ----------------
    // [id, label in the submenu, href fragment, expected new-tab URL, known defect]
    const BOOKS = [
        ['HFN-US-HDR-029', 'The Power Of Paradox', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-US-HDR-030', 'Designing Destiny', 'designing-destiny', /designing-destiny/], // DEF-015 fixed 18-Nov-2026: now links to heartfulness.org/books/designing-destiny (200)
        ['HFN-US-HDR-031', 'Wisdom Bridge', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-US-HDR-032', 'Spiritual Anatomy', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-US-HDR-033', 'The Heartfulness Way', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-US-HDR-034', 'The Heartfulness Way, Book 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-US-HDR-025 | Insights > Books (hover) opens the submenu with all 6 books', async ({ page }) => {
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
            await expect(page).toHaveURL(/\/us\/?$/); // flow continues on us
        });
    }

    test('HFN-US-HDR-014 | Events link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Events', exact: true })), /\/us\/events\/?$/, { heading: 'Events', goBack: false });
    });

    test('HFN-US-HDR-015 | Donate opens a donation page for the US (not the Indian in-en portal) [DEF-US-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-US-HDR-1', 'Donate (header + footer) links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - US visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: 'Donate', exact: true }));
        await expect(link).toHaveAttribute('href', /donations\.heartfulness\.org|contributions\.heartfulness\.org/);
        await link.click();
        await expect(page).not.toHaveURL(/\/us\/?$/, { timeout: 45000 });
        let last = '';
        await expect.poll(async () => { const u = page.url(); const stable = u === last; last = u; return stable; },
            { timeout: 45000, intervals: [3000], message: 'donation redirects should settle' }).toBe(true);
        await page.waitForLoadState('domcontentloaded');
        test.info().annotations.push({ type: 'link', description: `Donate -> ${page.url()}` });
        expect(page.url(), 'donation page for the US').not.toMatch(/contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-US-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const item = H.visible(page.getByRole('link', { name: 'Personal Trainer' }));
        await expect(item).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Personal Trainer' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-US-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-US-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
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
    ['HFN-US-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-US-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-US-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-US-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-US-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-US-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-US-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-US-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-US-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-US-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-US-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-US-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-US-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-US-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-US-LANG-017', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-US-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-US-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-US-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'US', exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-US-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(H.visible(dialog.getByRole('button', { name: label }))).toBeVisible();
        }
    });

    test('HFN-US-LANG-002 | Selector closes with Escape and stays on us', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/us\/?$/);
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
