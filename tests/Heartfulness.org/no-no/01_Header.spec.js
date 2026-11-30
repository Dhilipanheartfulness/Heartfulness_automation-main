// HFN no-no | Global header: logo, About / Explore / Insights menus, Events, Donate, Search, Sign In
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

/** The "Books (New)" entry of the open Insights menu. */
const insightsBooks = (page) => page.locator('header').getByText(/^\s*(Books|Bøker)/).filter({ visible: true }).first();

/** Open Insights and hover "Books" so the books submenu is shown. */
async function openBooksSubmenu(page) {
    await H.openHeaderMenu(page, 'Innsikt');
    await insightsBooks(page).hover();
    await expect(page.locator('header a[href*="/books/ashtavakra-mahagita"]').filter({ visible: true }).first()).toBeVisible();
}

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-NONO-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of ['Om', 'Utforske', 'Innsikt', 'NO-NO', 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: 'Arrangementer', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donere', exact: true }))).toBeVisible();
    });

    test('HFN-NONO-HDR-002 | Logo click from an inner page returns to no-no home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(/\/no-no\/?$/);
    });

    test('HFN-NONO-HDR-003 | About menu lists Who We Are and Connect With Us', async ({ page }) => {
        await H.openHeaderMenu(page, 'Om');
        await expect(H.visible(page.getByRole('link', { name: 'Hvem Vi Er' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Ta Kontakt Med Oss' }))).toBeVisible();
    });

    test('HFN-NONO-HDR-004 | About > Who We Are opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Om');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Hvem Vi Er' })), /\/no-no\/about-heartfulness\/?$/, { heading: 'Hva er Hjertefølelse?', goBack: false });
    });

    test('HFN-NONO-HDR-005 | About > Connect With Us opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Om');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Ta Kontakt Med Oss' })), /\/no-no\/connect-with-us\/?$/, { heading: 'Ta kontakt med oss', goBack: false });
    });

    test('HFN-NONO-HDR-006 | Explore menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, 'Utforske');
        for (const l of ['Individuell Praksis', 'Personlig Trener', 'Gruppesesjoner', 'Hjertefullhetsinitiativer']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    const exploreItems = [
        ['HFN-NONO-HDR-007', 'Individuell Praksis', /\/no-no\/heartfulness-practices\/?$/],
        ['HFN-NONO-HDR-008', 'Personlig Trener', /\/no-no\/meditate-online\/?$/],
        ['HFN-NONO-HDR-010', 'Hjertefullhetsinitiativer', /\/no-no\/heartfulness-initiatives\/?$/],
    ];
    for (const [id, name, url] of exploreItems) {
        test(`${id} | Explore > ${name} navigates within no-no`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Utforske');
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-NONO-HDR-009 | Explore > Group Sessions opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Utforske');
        const link = H.visible(page.getByRole('link', { name: 'Gruppesesjoner' }));
        // Note: the href is the legacy /in/heartspots/ - the site redirects it to /no-no/heartspots.
        await H.verifySameTab(page, link, /\/no-no\/heartspots\/?$/, { heading: 'Finn sertifiserte trenere eller meditasjons senter i nærheten', goBack: false });
    });

    // ---------------- Insights menu: every item ----------------
    // no-no Insights: Heartfulness Research, Heartfulness Magazine, Bhandara Messages (all open in a new tab) + Books.
    // (in-en's Dil Se With Daaji / Celebrations / Vraj Vaibhav Abhiyan / Daaji's Messages are not on no-no.)
    const INSIGHTS = [
        ['HFN-NONO-HDR-012', 'Hjertefullhetsforskning', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-NONO-HDR-024', 'Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ['HFN-NONO-HDR-013', 'Bhandara-meldinger', /heartfulness\.org\/no-no\/bhandara-messages\/?$/],
    ];

    test('HFN-NONO-HDR-021 | Insights menu lists all 4 items (Research, Magazine, Bhandara Messages + Books)', async ({ page }) => {
        await H.openHeaderMenu(page, 'Innsikt');
        for (const [, name] of INSIGHTS) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(insightsBooks(page)).toBeVisible();
    });

    for (const [id, name, url] of INSIGHTS) {
        test(`${id} | Insights > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Innsikt');
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/no-no\/?$/); // flow continues on no-no
        });
    }

    // ---------------- Insights > Books submenu: every book ----------------
    // [id, label in the submenu, href fragment, expected new-tab URL, known defect]
    const BOOKS = [
        ['HFN-NONO-HDR-026', 'Ashtavakra Mahagita', '/books/ashtavakra-mahagita', /ashtavakra-mahagita/],
        ['HFN-NONO-HDR-027', 'The Heart Of Jainism', '/books/the-heart-of-jainism', /the-heart-of-jainism/],
        ['HFN-NONO-HDR-028', 'Holy Tirthankar', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-NONO-HDR-029', 'The Power Of Paradox', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-NONO-HDR-030', 'Designing Destiny', 'designing-destiny', /designing-destiny/], // DEF-015 fixed 18-Nov-2026: now links to heartfulness.org/books/designing-destiny (200)
        ['HFN-NONO-HDR-031', 'Wisdom Bridge', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-NONO-HDR-032', 'Spiritual Anatomy', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-NONO-HDR-033', 'The Heartfulness Way', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-NONO-HDR-034', 'The Heartfulness Way, Book 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-NONO-HDR-025 | Insights > Books (hover) opens the submenu with all 9 books', async ({ page }) => {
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
            await expect(page).toHaveURL(/\/no-no\/?$/); // flow continues on no-no
        });
    }

    test('HFN-NONO-HDR-014 | Events link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Arrangementer', exact: true })), /\/no-no\/events\/?$/, { heading: 'Arrangementer', goBack: false });
    });

    test('HFN-NONO-HDR-015 | Donate opens a donation page for Norway (not the Indian in-en portal) [DEF-NONO-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-HDR-1', 'Donate links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Norwegian visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: 'Donere', exact: true }));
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

    test('HFN-NONO-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, 'Utforske');
        const item = H.visible(page.getByRole('link', { name: 'Personlig Trener' }));
        await expect(item).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Personlig Trener' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-NONO-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-NONO-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
        const box = page.locator('input.gsc-input').filter({ visible: true }).first();
        await expect(async () => { // a click before hydration is ignored; the Google CSE script loads lazily
            if (!(await box.isVisible())) await page.getByRole('button', { name: 'Type here to search' }).click({ timeout: 10000 });
            await expect(box).toBeVisible({ timeout: 10000 });
        }, 'Google site search box should open').toPass({ timeout: 75000 });
        await box.fill('meditation'); // Google site search - the English query returns results
        await box.press('Enter');
        await expect(page.locator('.gsc-webResult .gs-title, .gsc-result .gs-title').filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination]
const LOCALES = [
    ['HFN-NONO-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-NONO-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-NONO-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-NONO-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-NONO-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-NONO-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-NONO-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-NONO-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-NONO-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-NONO-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-NONO-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-NONO-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-NONO-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-NONO-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-NONO-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-NONO-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-NONO-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-NONO-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'NO-NO', exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-NONO-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(H.visible(dialog.getByRole('button', { name: label }))).toBeVisible();
        }
    });

    test('HFN-NONO-LANG-002 | Selector closes with Escape and stays on no-no', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/no-no\/?$/);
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
