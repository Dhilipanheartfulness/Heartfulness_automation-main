// HFN ro | Global header: logo, Despre Noi / Explorează / Informații menus, Evenimente, Donații, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-RO-HDR-xxx, HFN-LANG-xxx -> HFN-RO-LANG-xxx).
// Differences vs in-en (verified on the live ro DOM, 27-Nov-2026):
//  * Top-level links Evenimente (Events) and Donații (Donate - donations.heartfulness.org).
//  * Informații (Insights) has Set De Practici Simple (/ro/simple-heartfulness-practices/, new tab), Research (label left in
//    English), Revista Heartfulness (Magazine), Mesajele Lui Daaji (daaji.org - opens in the SAME tab, unlike every other
//    external menu link) and the Cărți (Books) hover submenu with 7 books.
//  * Sign-in is out of scope for ro: only the Sign In button's visibility is checked.
//  * The language selector offers 18 locales (in-en suite: 16) - HR and Global added (HFN-RO-LANG-019/020).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN ro | 01 Header - logo, menus, events, donate, search, language selector');

const HOME_RE = /\/ro\/?$/;

/**
 * Open a header menu and return the visible link INSIDE the header. The ro menus have no aria-expanded, so
 * H.openHeaderMenu clicks only once - a click before hydration leaves the menu closed, and then the footer's
 * "Heartspots" / the home page's "Meditează Online" link was clicked instead (HDR-009 missed 1 in 5 runs).
 * Re-click the menu button until its own link shows.
 */
async function menuLink(page, menu, name) {
    const link = page.locator('header').getByRole('link', { name }).filter({ visible: true }).first();
    const button = page.getByRole('button', { name: menu, exact: true }).first();
    await expect(async () => {
        if (!(await link.isVisible())) await button.click({ timeout: 10000 });
        await expect(link).toBeVisible({ timeout: 3000 });
    }, `header menu "${menu}" should open and show "${name}"`).toPass({ timeout: 45000 });
    return link;
}
const T = {
    whoWeAre: 'Cine Suntem?',                     // Who We Are
    connect: 'Conectează-te Cu Noi',              // Connect With Us
    practice: 'Practica Individuală',             // Individual Practice
    trainer: 'Meditează Online',                  // Personal Trainer (meditate online)
    group: 'Heartspots',                          // Group Sessions (find a trainer)
    initiatives: 'Inițiative Heartfulness',       // Heartfulness Initiatives
    books: 'Cărți',                               // Books (hover submenu)
};

/** Open Informații (Insights) and hover Cărți (Books) so the books submenu is shown. */
async function openBooksSubmenu(page) {
    await H.openHeaderMenu(page, L.insights);
    await expect(async () => {
        await page.locator('header').getByText(new RegExp(`^\\s*${T.books}`)).filter({ visible: true }).first().hover();
        await expect(page.locator('header a[href*="/books/holy-tirthankar"]').filter({ visible: true }).first()).toBeVisible({ timeout: 3000 });
    }, 'Books submenu should open on hover').toPass({ timeout: 30000 });
}

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-RO-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-RO-HDR-002 | Logo click from an inner page returns to ro home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    test('HFN-RO-HDR-003 | Despre Noi (About) menu lists Cine Suntem? and Conectează-te Cu Noi', async ({ page }) => {
        await expect(await menuLink(page, L.about, T.whoWeAre)).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: T.connect }))).toBeVisible();
    });

    test('HFN-RO-HDR-004 | About > Cine Suntem? (Who We Are) opens About Heartfulness page', async ({ page }) => {
        await H.verifySameTab(page, await menuLink(page, L.about, T.whoWeAre), /\/ro\/about-heartfulness\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-RO-HDR-005 | About > Conectează-te Cu Noi (Connect With Us) opens contact page', async ({ page }) => {
        await H.verifySameTab(page, await menuLink(page, L.about, T.connect), /\/ro\/connect-with-us\/?$/, { goBack: false });
        await expect(page.locator('form input[name="first_name"]').first()).toBeVisible({ timeout: 30000 }); // the contact form
    });

    const EXPLORE = [
        ['HFN-RO-HDR-007', T.practice, 'Individual Practice', /\/ro\/heartfulness-practices\/?$/],
        ['HFN-RO-HDR-008', T.trainer, 'Personal Trainer', /\/ro\/meditate-online\/?$/],
        ['HFN-RO-HDR-010', T.initiatives, 'Heartfulness Initiatives', /\/ro\/heartfulness-initiatives\/?$/],
    ];

    test('HFN-RO-HDR-006 | Explorează (Explore) menu lists all 4 options', async ({ page }) => {
        await menuLink(page, L.explore, T.practice);
        for (const l of [T.practice, T.trainer, T.group, T.initiatives]) {
            await expect(page.locator('header').getByRole('link', { name: l }).filter({ visible: true })).toHaveCount(1);
        }
    });

    for (const [id, name, en, url] of EXPLORE) {
        test(`${id} | Explore > ${name} (${en}) navigates within ro`, async ({ page }) => {
            await H.verifySameTab(page, await menuLink(page, L.explore, name), url, { goBack: false });
        });
    }

    test('HFN-RO-HDR-009 | Explore > Heartspots (Group Sessions) opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.verifySameTab(page, await menuLink(page, L.explore, T.group), /\/ro\/heartspots\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-RO-HDR-014 | Evenimente (Events) link opens the Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.events, exact: true })), /\/ro\/events\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: L.events, exact: true }).first()).toBeVisible({ timeout: 45000 });
    });

    // ---------------- Informații (Insights) menu: every item ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-RO-HDR-024', 'Revista Heartfulness', 'Heartfulness Magazine', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/],
        ['HFN-RO-HDR-036', 'Set De Practici Simple', 'Simple practices set', /heartfulness\.org\/ro\/simple-heartfulness-practices/],
    ];
    const RESEARCH = 'Research';

    test('HFN-RO-HDR-021 | Informații (Insights) menu lists all 5 items (Set De Practici Simple, Research, Revista, Mesajele Lui Daaji, Cărți)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        for (const name of ['Set De Practici Simple', RESEARCH, 'Revista Heartfulness', 'Mesajele Lui Daaji']) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(page.locator('header').getByText(new RegExp(`^\\s*${T.books}`)).filter({ visible: true }).first()).toBeVisible();
    });

    test('HFN-RO-HDR-021b | Informații > "Research" is translated into Romanian ("Cercetare") [DEF-RO-HDR-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HDR-2', 'The Informații (Insights) menu item "Research" is left in English - every other ro menu item is Romanian (e.g. "Cercetare Heartfulness")');
        await H.openHeaderMenu(page, L.insights);
        await expect(page.getByRole('link', { name: 'Research', exact: true }).filter({ visible: true })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-RO-HDR-035 | Informații > Mesajele Lui Daaji (Daaji\'s Messages) opens daaji.org and the page loads', async ({ page }) => {
        // opens in the SAME tab on ro (other external menu links open a new tab) - verifyLink accepts both
        await H.openHeaderMenu(page, L.insights);
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Mesajele Lui Daaji' })), /daaji\.org\/(daaji-messages|wisdom\/messages)/);
    });

    test('HFN-RO-HDR-012 | Informații > Research opens the production research page (new tab)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        const link = H.visible(page.getByRole('link', { name: RESEARCH }));
        await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?heartfulness\.org\/research|heartfulnessinstitute\.org\/research/);
        await H.verifyNewTab(page, link, /heartfulness\.org\/research/);
    });

    for (const [id, name, en, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Informații > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on ro
        });
    }

    // ---------------- Informații > Cărți (Books) submenu: every book ----------------
    // [id, Russian label in the submenu, href fragment, expected new-tab URL]
    const BOOKS = [
        ['HFN-RO-HDR-028', 'Holy Tirthankar', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-RO-HDR-029', 'Puterea Paradoxului', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-RO-HDR-030', 'Crearea Destinului', 'designing-destiny', /designing-destiny/],
        ['HFN-RO-HDR-031', 'Puntea Înțelepciunii', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-RO-HDR-032', 'Anatomia Spirituală', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-RO-HDR-033', 'Calea Inimii', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-RO-HDR-034', 'Calea Heartfulness 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-RO-HDR-025 | Informații > Cărți (hover) opens the submenu with all 7 books', async ({ page }) => {
        await openBooksSubmenu(page);
        for (const [, label, hrefPart] of BOOKS) {
            const link = bookLink(page, hrefPart);
            await expect(link, `${label} in Cărți submenu`).toBeVisible();
            await expect(link).toContainText(label);
        }
    });

    for (const [id, label, hrefPart, url, defect] of BOOKS) {
        test(`${id} | Informații > Cărți > ${label} opens in a new tab (URL + page load verified, tab closed)${defect ? ' [' + defect.split(':')[0] + ']' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect.split(':')[0], defect.split(': ').slice(1).join(': '));
            await openBooksSubmenu(page);
            const opened = await H.verifyNewTab(page, bookLink(page, hrefPart), url);
            expect(await H.loadStatus(page.request, opened), `${label} page should load`).toBeLessThan(400);
        });
    }

    test('HFN-RO-HDR-015 | Donații (Donate) opens a donation page for Romania (not the Indian in-en portal) [DEF-RO-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HDR-1', 'Donații (Donate) links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Romanian visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: L.donate, exact: true }));
        await expect(link).toHaveAttribute('href', /donations\.heartfulness\.org|contributions\.heartfulness\.org/);
        await link.click();
        await expect(page).not.toHaveURL(/^https:\/\/donations\.heartfulness\.org/, { timeout: 45000 });
        let last = '';
        await expect.poll(async () => { const u = page.url(); const stable = u === last; last = u; return stable; },
            { timeout: 45000, intervals: [3000], message: 'donation redirects should settle' }).toBe(true);
        await page.waitForLoadState('domcontentloaded');
        test.info().annotations.push({ type: 'link', description: `Donații -> ${page.url()}` });
        expect(page.url(), 'donation page for Romania').not.toMatch(/contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-RO-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        // the ro home page has its own visible "Meditează Online" link, so compare with the count before the menu opens
        const shown = () => page.getByRole('link', { name: T.trainer }).filter({ visible: true });
        const before = await shown().count();
        await H.openHeaderMenu(page, L.explore);
        await expect(shown()).toHaveCount(before + 1);
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(shown()).toHaveCount(before);
    });

    test('HFN-RO-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for ro)', async ({ page }) => {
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

    test('HFN-RO-HDR-018 | Search opens Google site search and returns results (query "meditation")', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('meditation');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-RO-HDR-018b | Search for the Romanian word "meditație" (meditation) returns results [DEF-RO-HDR-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HDR-3', 'Site search returns no results for the Romanian word "meditație" (meditation), with or without diacritics - only English words (e.g. "meditation") find anything');
        const box = await openSearch(page);
        await box.fill('meditație');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-RO-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-RO-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-RO-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-RO-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-RO-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-RO-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-RO-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-RO-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-RO-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-RO-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-RO-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-RO-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-RO-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-RO-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-RO-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-RO-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-RO-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-RO-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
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

    test('HFN-RO-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-RO-LANG-002 | Selector closes with Escape and stays on ro', async ({ page }) => {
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
