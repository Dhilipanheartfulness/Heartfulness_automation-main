// HFN hr | Global header: logo, About / Explore / Insights menus, Events, Donate, Search, Sign In
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 01 Header - logo, menus, events, donate, search, sign-in, language selector');

/** The "Books (New)" entry of the open Insights menu. */
const insightsBooks = (page) => page.locator('header').getByText(/^\s*Knjige/).filter({ visible: true }).first();

/** Open Insights and hover "Books" so the books submenu is shown. */
async function openBooksSubmenu(page) {
    await H.openHeaderMenu(page, 'Uvidi');
    await insightsBooks(page).hover();
    await expect(page.locator('header a[href*="/books/ashtavakra-mahagita"]').filter({ visible: true }).first()).toBeVisible();
}

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-HR-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of ['O Nama', 'Istraži', 'Uvidi', 'HR', 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: 'Događaji', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donirajte', exact: true }))).toBeVisible();
    });

    test('HFN-HR-HDR-002 | Logo click from an inner page returns to hr home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(/\/hr\/?$/);
    });

    test('HFN-HR-HDR-003 | About menu lists Who We Are and Connect With Us', async ({ page }) => {
        await H.openHeaderMenu(page, 'O Nama');
        await expect(H.visible(page.getByRole('link', { name: 'Tko Smo Mi' }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Povežite Se S Nama' }))).toBeVisible();
    });

    test('HFN-HR-HDR-004 | About > Who We Are opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, 'O Nama');
        // hr opens it in a NEW tab (DEF-HR-HDR-2, HFN-HR-HDR-004b) - accept either, verify the page itself
        const link = H.visible(page.getByRole('link', { name: 'Tko Smo Mi' }));
        if ((await link.getAttribute('target')) === '_blank') {
            const opened = await H.verifyNewTab(page, link, /\/hr\/about-heartfulness\/?$/);
            expect(await H.loadStatus(page.request, opened), 'About page should load').toBeLessThan(400);
        } else {
            await H.verifySameTab(page, link, /\/hr\/about-heartfulness\/?$/, { heading: 'Što je Heartfulness?', goBack: false });
        }
    });

    test('HFN-HR-HDR-004b | About > Who We Are opens in the same tab like every other menu item [DEF-HR-HDR-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-HDR-2', 'About > "Tko Smo Mi" (Who We Are) opens the hr About page in a NEW browser tab (target=_blank), while every other header menu item that leads to an hr page opens in the same tab');
        await H.openHeaderMenu(page, 'O Nama');
        const link = H.visible(page.getByRole('link', { name: 'Tko Smo Mi' }));
        expect(await link.getAttribute('target'), '"Tko Smo Mi" link target').not.toBe('_blank');
    });

    test('HFN-HR-HDR-005 | About > Connect With Us opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, 'O Nama');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Povežite Se S Nama' })), /\/hr\/connect-with-us\/?$/, { heading: 'Povežite se s nama', goBack: false });
    });

    test('HFN-HR-HDR-006 | Explore menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, 'Istraži');
        for (const l of ['Individualna Praksa', 'Osobni Trener', 'Grupne Meditacije', 'Heartfulness Projekti']) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    const exploreItems = [
        ['HFN-HR-HDR-007', 'Individualna Praksa', /\/hr\/heartfulness-practices\/?$/],
        ['HFN-HR-HDR-008', 'Osobni Trener', /\/hr\/meditate-online\/?$/],
        ['HFN-HR-HDR-010', 'Heartfulness Projekti', /\/hr\/heartfulness-initiatives\/?$/],
    ];
    for (const [id, name, url] of exploreItems) {
        test(`${id} | Explore > ${name} navigates within hr`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Istraži');
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-HR-HDR-009 | Explore > Group Sessions opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, 'Istraži');
        const link = H.visible(page.getByRole('link', { name: 'Grupne Meditacije' }));
        // Note: the href is the legacy /in/heartspots/ - the site redirects it to /hr/heartspots.
        await H.verifySameTab(page, link, /\/hr\/heartspots\/?$/, { heading: 'Pronađite certificirane trenere i centar za meditaciju u svojoj blizini', goBack: false });
    });

    // ---------------- Insights menu: every item ----------------
    // hr Insights: Heartfulness Research, Heartfulness Magazine, Bhandara Messages (all open in a new tab) + Books.
    // (in-en's Dil Se With Daaji / Celebrations / Vraj Vaibhav Abhiyan / Daaji's Messages are not on hr.)
    const INSIGHTS = [
        ['HFN-HR-HDR-012', 'Uvidi', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ['HFN-HR-HDR-024', 'Časopis Heartfulness', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
    ];
    // Bhandara Poruke is an hr page: it opens in the SAME tab (target=_self, verified 02-Dec-2026).
    const BHANDARA = ['HFN-HR-HDR-013', 'Bhandara Poruke', /heartfulness\.org\/hr\/bhandara-messages\/?$/];

    test('HFN-HR-HDR-021 | Insights menu lists all 4 items (Research, Magazine, Bhandara Messages + Books)', async ({ page }) => {
        await H.openHeaderMenu(page, 'Uvidi');
        for (const [, name] of [...INSIGHTS, BHANDARA]) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(insightsBooks(page)).toBeVisible();
    });

    test('HFN-HR-HDR-035 | Insights > Research item is labelled "Research" (Istraživanje), not "Insights" [DEF-HR-HDR-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-HDR-3', 'The Research item of the Insights ("Uvidi") menu is labelled "Uvidi" too - the same word as the menu itself - instead of "Istraživanje" / "Heartfulness istraživanje"; visitors cannot tell it leads to Heartfulness Research');
        await H.openHeaderMenu(page, 'Uvidi');
        const research = page.locator('header a[href*="/research"]').filter({ visible: true }).first();
        await expect(research).toBeVisible();
        expect((await research.innerText()).trim(), 'Research menu item label').not.toBe('Uvidi');
    });

    for (const [id, name, url] of INSIGHTS) {
        test(`${id} | Insights > ${name} opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, 'Uvidi');
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${name} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/hr\/?$/); // flow continues on hr
        });
    }

    test(`${BHANDARA[0]} | Insights > ${BHANDARA[1]} opens the hr Bhandara messages page in the same tab`, async ({ page }) => {
        await H.openHeaderMenu(page, 'Uvidi');
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: BHANDARA[1] })), BHANDARA[2], { goBack: false });
        await H.openPage(page); // flow continues on hr home
    });

    // ---------------- Insights > Books submenu: every book ----------------
    // [id, label in the submenu, href fragment, expected new-tab URL, known defect]
    const BOOKS = [
        ['HFN-HR-HDR-026', 'Ashtavakra Mahagita', '/books/ashtavakra-mahagita', /ashtavakra-mahagita/],
        ['HFN-HR-HDR-027', 'The Heart Of Jainism', '/books/the-heart-of-jainism', /the-heart-of-jainism/],
        ['HFN-HR-HDR-028', 'Holy Tirthankar', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-HR-HDR-029', 'The Power Of Paradox', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-HR-HDR-030', 'Designing Destiny', 'designing-destiny', /designing-destiny/, ['DEF-HR-HDR-4', 'Insights > Books > Designing Destiny links to https://www.daaji.org/designing-destiny/, which returns 404 Not Found (in-en fixed the same link on 18-Nov-2026 by pointing it to https://heartfulness.org/books/designing-destiny)']],
        ['HFN-HR-HDR-031', 'Wisdom Bridge', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-HR-HDR-032', 'Spiritual Anatomy', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-HR-HDR-033', 'The Heartfulness Way', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-HR-HDR-034', 'The Heartfulness Way 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-HR-HDR-025 | Insights > Books (hover) opens the submenu with all 9 books', async ({ page }) => {
        await openBooksSubmenu(page);
        for (const [, label, hrefPart] of BOOKS) {
            const link = bookLink(page, hrefPart);
            await expect(link, `${label} in Books submenu`).toBeVisible();
            await expect(link).toContainText(label);
        }
    });

    for (const [id, label, hrefPart, url, defect] of BOOKS) {
        test(`${id} | Insights > Books > ${label} opens in a new tab (URL + page load verified, tab closed)${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, ...defect); // defect = [id, text]
            await openBooksSubmenu(page);
            const opened = await H.verifyNewTab(page, bookLink(page, hrefPart), url);
            expect(await H.loadStatus(page.request, opened), `${label} page should load (HTTP < 400)`).toBeLessThan(400);
            await expect(page).toHaveURL(/\/hr\/?$/); // flow continues on hr
        });
    }

    test('HFN-HR-HDR-014 | Events link opens Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Događaji', exact: true })), /\/hr\/events\/?$/, { heading: 'Događaji', goBack: false });
    });

    test('HFN-HR-HDR-015 | Donate opens a donation page for Croatia (not the Indian in-en portal) [DEF-HR-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-HDR-1', 'Donate links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Croatian visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: 'Donirajte', exact: true }));
        await expect(link).toHaveAttribute('href', /donations\.heartfulness\.org|contributions\.heartfulness\.org/);
        await link.click();
        await expect(page).not.toHaveURL(/^https:\/\/donations\.heartfulness\.org/, { timeout: 45000 });
        let last = '';
        await expect.poll(async () => { const u = page.url(); const stable = u === last; last = u; return stable; },
            { timeout: 45000, intervals: [3000], message: 'donation redirects should settle' }).toBe(true);
        await page.waitForLoadState('domcontentloaded');
        test.info().annotations.push({ type: 'link', description: `Donate -> ${page.url()}` });
        expect(page.url(), 'donation page for Croatia').not.toMatch(/contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-HR-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, 'Istraži');
        const item = H.visible(page.getByRole('link', { name: 'Osobni Trener' }));
        await expect(item).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: 'Osobni Trener' }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-HR-HDR-017 | Sign In dropdown offers Email and Phone sign-in', async ({ page }) => {
        // The panel renders in the page or inside an iframe - signInOption() handles both.
        await expect(await H.signInOption(page, 'Signin with Email')).toBeVisible();
        await expect(await H.signInOption(page, 'Signin with Phone')).toBeVisible();
    });

    test('HFN-HR-HDR-018 | Search opens Google site search and returns results', async ({ page }) => {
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
    ['HFN-HR-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-HR-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-HR-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-HR-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-HR-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-HR-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-HR-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-HR-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-HR-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-HR-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-HR-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-HR-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-HR-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-HR-LANG-016', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-HR-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-HR-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-HR-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-HR-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
];

/** Open the language selector; re-clicks until the dialog shows (a click before hydration is ignored). */
async function openSelector(page) {
    const dialog = page.getByRole('dialog');
    await expect(async () => {
        if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'HR', exact: true }).first().click({ timeout: 10000 });
        await expect(dialog).toBeVisible({ timeout: 5000 });
    }, 'language selector should open').toPass({ timeout: 60000 });
    return dialog;
}

test.describe('Language selector', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-HR-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(H.visible(dialog.getByRole('button', { name: label }))).toBeVisible();
        }
    });

    test('HFN-HR-LANG-002 | Selector closes with Escape and stays on hr', async ({ page }) => {
        const dialog = await openSelector(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/hr\/?$/);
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
