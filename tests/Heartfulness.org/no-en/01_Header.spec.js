// HFN no-en | Global header: logo, About / Explore / Insights menus, Events, Donate, Search, Sign In
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-en | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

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

    test('HFN-NOEN-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of ['About', 'Explore', 'Insights', 'NO-EN', 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: 'Events', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donate', exact: true }))).toBeVisible();
    });

    test('HFN-NOEN-HDR-002 | Logo click from an inner page returns to no-en home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(/\/no-en\/?$/);
    });

    test('HFN-NOEN-HDR-003 | About menu lists Who We Are and Connect With Us', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await expect(H.visible(page.getByRole('link', { name: 'Who We Are' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Connect With Us' }))).toBeVisible();
    });

    test('HFN-NOEN-HDR-004 | About > Who We Are opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Who We Are' })), /\/no-en\/about-heartfulness\/?$/, { heading: 'What is Heartfulness?', goBack: false });
    });

    test('HFN-NOEN-HDR-005 | About > Connect With Us opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, 'About');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Connect With Us' })), /\/no-en\/connect-with-us\/?$/, { heading: 'Connect with us', goBack: false });
    });

    test('HFN-NOEN-HDR-006 | Explore menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        for (const l of ['Individual Practice', 'Personal Trainer', 'Group Sessions', 'Heartfulness Initiatives']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    const exploreItems = [
        ['HFN-NOEN-HDR-007', 'Individual Practice', /\/no-en\/heartfulness-practices\/?$/],
        ['HFN-NOEN-HDR-008', 'Personal Trainer', /\/no-en\/meditate-online\/?$/],
        ['HFN-NOEN-HDR-010', 'Heartfulness Initiatives', /\/no-en\/heartfulness-initiatives\/?$/],
    ];
    for (const [id, name, url] of exploreItems) {
        test(`${id} | Explore > ${name} navigates within no-en`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Explore');
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-NOEN-HDR-009 | Explore > Group Sessions opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const link = H.visible(page.getByRole('link', { name: 'Group Sessions' }));
        // Note: the href is the legacy /in/heartspots/ - the site redirects it to /no-en/heartspots.
        await H.verifySameTab(page, link, /\/no-en\/heartspots\/?$/, { heading: /Find Certified Trainers or Meditation Cent(re|er) nearby/, goBack: false });
    });

    // ---------------- Insights menu: every item ----------------
    // no-en Insights: Heartfulness Research, Heartfulness Magazine, Bhandara Messages (all open in a new tab) + Books.
    // (in-en's Dil Se With Daaji / Celebrations / Vraj Vaibhav Abhiyan / Daaji's Messages are not on no-en.)
    const INSIGHTS = [
        ['HFN-NOEN-HDR-012', 'Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-NOEN-HDR-024', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ['HFN-NOEN-HDR-013', 'Bhandara Messages', /heartfulness\.org\/no-en\/bhandara-messages\/?$/],
    ];

    test('HFN-NOEN-HDR-021 | Insights menu lists all 4 items (Research, Magazine, Bhandara Messages + Books)', async ({ page }) => {
        await H.openHeaderMenu(page, 'Insights');
        for (const [, name] of INSIGHTS) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(insightsBooks(page)).toBeVisible();
    });

    for (const [id, name, url] of INSIGHTS) {
        test(`${id} | Insights > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Insights');
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/no-en\/?$/); // flow continues on no-en
        });
    }

    // ---------------- Insights > Books submenu: every book ----------------
    // [id, label in the submenu, href fragment, expected new-tab URL, known defect]
    const BOOKS = [
        ['HFN-NOEN-HDR-026', 'Ashtavakra Mahagita', '/books/ashtavakra-mahagita', /ashtavakra-mahagita/],
        ['HFN-NOEN-HDR-027', 'The Heart Of Jainism', '/books/the-heart-of-jainism', /the-heart-of-jainism/],
        ['HFN-NOEN-HDR-028', 'Holy Tirthankar', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-NOEN-HDR-029', 'The Power Of Paradox', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-NOEN-HDR-030', 'Designing Destiny', 'designing-destiny', /designing-destiny/], // DEF-015 fixed 18-Nov-2026: now links to heartfulness.org/books/designing-destiny (200)
        ['HFN-NOEN-HDR-031', 'Wisdom Bridge', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-NOEN-HDR-032', 'Spiritual Anatomy', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-NOEN-HDR-033', 'The Heartfulness Way', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-NOEN-HDR-034', 'The Heartfulness Way, Book 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-NOEN-HDR-025 | Insights > Books (hover) opens the submenu with all 9 books', async ({ page }) => {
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
            await expect(page).toHaveURL(/\/no-en\/?$/); // flow continues on no-en
        });
    }

    test('HFN-NOEN-HDR-014 | Events link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Events', exact: true })), /\/no-en\/events\/?$/, { heading: 'Events', goBack: false });
    });

    test('HFN-NOEN-HDR-015 | Donate opens a donation page for Norway (not the Indian in-en portal) [DEF-NOEN-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NOEN-HDR-1', 'Donate links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Norwegian visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: 'Donate', exact: true }));
        await expect(link).toHaveAttribute('href', /donations\.heartfulness\.org|contributions\.heartfulness\.org/);
        await link.click();
        await expect(page).not.toHaveURL(/^https:\/\/donations\.heartfulness\.org/, { timeout: 45000 });
        let last = '';
        await expect.poll(async () => { const u = page.url(); const stable = u === last; last = u; return stable; },
            { timeout: 45000, intervals: [3000], message: 'donation redirects should settle' }).toBe(true);
        await page.waitForLoadState('domcontentloaded');
        test.info().annotations.push({ type: 'link', description: `Donate -> ${page.url()}` });
        expect(page.url(), 'donation page for Norway').not.toMatch(/contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-NOEN-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, 'Explore');
        const item = H.visible(page.getByRole('link', { name: 'Personal Trainer' }));
        await expect(item).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Personal Trainer' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-NOEN-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-NOEN-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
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
    ['HFN-NOEN-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-NOEN-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-NOEN-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-NOEN-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-NOEN-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-NOEN-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-NOEN-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-NOEN-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-NOEN-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-NOEN-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-NOEN-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-NOEN-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-NOEN-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-NOEN-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-NOEN-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-NOEN-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-NOEN-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-NOEN-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'NO-EN', exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-NOEN-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(H.visible(dialog.getByRole('button', { name: label }))).toBeVisible();
        }
    });

    test('HFN-NOEN-LANG-002 | Selector closes with Escape and stays on no-en', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/no-en\/?$/);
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
