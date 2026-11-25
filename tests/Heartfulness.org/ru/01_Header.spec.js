// HFN ru | Global header: logo, О Нас / Исследовать / Материалы menus, События, Поддержать, Search, language selector
// Mirrors tests/Heartfulness.org/in-en/01_Header.spec.js (IDs: HFN-HDR-xxx -> HFN-RU-HDR-xxx, HFN-LANG-xxx -> HFN-RU-LANG-xxx).
// Differences vs in-en (verified on the live ru DOM, 25-Nov-2026):
//  * Top-level links События (Events) and Поддержать (Donate - donations.heartfulness.org).
//  * Insights (Материалы) has Исследования Heartfulness (Research), Журнал Heartfulness (Magazine), Послания Дааджи
//    (Daaji's Messages - daaji.org, new tab) and the Книги (Books) hover submenu with 7 books (in-en: 9 - no Ashtavakra
//    Mahagita, no The Heart Of Jainism). No Dil Se, Celebrations or Vraj Vaibhav, so those scenarios are omitted.
//  * Sign-in is out of scope for ru: only the Sign In button's visibility is checked.
//  * The language selector offers 18 locales (in-en suite: 16) - HR and Global added (HFN-RU-LANG-019/020).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN ru | 01 Header - logo, menus, events, donate, search, language selector');

const HOME_RE = /\/ru\/?$/;
const T = {
    whoWeAre: 'Кто Мы?',                          // Who We Are
    connect: 'Свяжитесь С Нами',                  // Connect With Us
    practice: 'Индивидуальная Практика',          // Individual Practice
    trainer: 'Личный Тренер',                     // Personal Trainer
    group: 'Групповые Занятия',                   // Group Sessions
    initiatives: 'Инициативы Heartfulness',       // Heartfulness Initiatives
    books: 'Книги',                               // Books (hover submenu)
};

/** Open Материалы (Insights) and hover Книги (Books) so the books submenu is shown. */
async function openBooksSubmenu(page) {
    await H.openHeaderMenu(page, L.insights);
    await expect(async () => {
        await page.locator('header').getByText(new RegExp(`^\\s*${T.books}`)).filter({ visible: true }).first().hover();
        await expect(page.locator('header a[href*="/books/holy-tirthankar"]').filter({ visible: true }).first()).toBeVisible({ timeout: 3000 });
    }, 'Books submenu should open on hover').toPass({ timeout: 30000 });
}

test.describe('Header navigation', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); });

    test('HFN-RU-HDR-001 | Header shows logo and all primary controls', async ({ page }) => {
        const header = page.locator('header').first();
        await expect(header.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }).first()).toBeVisible();
        for (const b of [L.about, L.explore, L.insights, L.locale, 'Sign In', 'Type here to search']) {
            await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        }
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-RU-HDR-002 | Logo click from an inner page returns to ru home', async ({ page }) => {
        await H.openPage(page, 'events/');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'HeartfulnessLogo_Blk_Pwd' }) }).first().click();
        await expect(page).toHaveURL(HOME_RE);
    });

    test('HFN-RU-HDR-003 | O Nas (About) menu lists Kdo Smo and Povežite Se Z Nami', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await expect(H.visible(page.getByRole('link', { name: T.whoWeAre }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: T.connect }))).toBeVisible();
    });

    test('HFN-RU-HDR-004 | About > Kdo Smo (Who We Are) opens About Heartfulness page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.whoWeAre })), /\/ru\/about-heartfulness\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-RU-HDR-005 | About > Povežite Se Z Nami (Connect With Us) opens contact page', async ({ page }) => {
        await H.openHeaderMenu(page, L.about);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.connect })), /\/ru\/connect-with-us\/?$/, { goBack: false });
        await expect(page.locator('form input[name="first_name"]').first()).toBeVisible({ timeout: 30000 }); // the contact form
    });

    const EXPLORE = [
        ['HFN-RU-HDR-007', T.practice, 'Individual Practice', /\/ru\/heartfulness-practices\/?$/],
        ['HFN-RU-HDR-008', T.trainer, 'Personal Trainer', /\/ru\/meditate-online\/?$/],
        ['HFN-RU-HDR-010', T.initiatives, 'Heartfulness Initiatives', /\/ru\/heartfulness-initiatives\/?$/],
    ];

    test('HFN-RU-HDR-006 | Razišči (Explore) menu lists all 4 options', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        for (const l of [T.practice, T.trainer, T.group, T.initiatives]) {
            await expect(H.visible(page.getByRole('link', { name: l }))).toBeVisible();
        }
    });

    for (const [id, name, en, url] of EXPLORE) {
        test(`${id} | Explore > ${name} (${en}) navigates within ru`, async ({ page }) => {
            await H.openHeaderMenu(page, L.explore);
            await H.verifySameTab(page, H.visible(page.getByRole('link', { name })), url, { goBack: false });
        });
    }

    test('HFN-RU-HDR-009 | Explore > Skupinske Aktivnosti (Group Sessions) opens the Heartspots (find a trainer) page', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: T.group })), /\/ru\/heartspots\/?$/, { goBack: false });
        await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
    });

    test('HFN-RU-HDR-014 | Dogodki (Events) link opens the Events page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: L.events, exact: true })), /\/ru\/events\/?$/, { goBack: false });
        await expect(page.getByRole('heading', { name: L.events, exact: true }).first()).toBeVisible({ timeout: 45000 });
    });

    // ---------------- Материалы (Insights) menu: every item ----------------
    const INSIGHTS_NEW_TAB = [
        ['HFN-RU-HDR-024', 'Журнал Heartfulness', 'Heartfulness Magazine', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/],
        ['HFN-RU-HDR-035', 'Послания Дааджи', "Daaji's Messages", /daaji\.org\/(daaji-messages|wisdom\/messages)/],
    ];
    const RESEARCH = 'Исследования Heartfulness';

    test('HFN-RU-HDR-021 | Материалы (Insights) menu lists all 4 items (Research, Magazine, Послания Дааджи, Книги)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        for (const name of [RESEARCH, 'Журнал Heartfulness', 'Послания Дааджи']) await expect(H.visible(page.getByRole('link', { name }))).toBeVisible();
        await expect(page.locator('header').getByText(new RegExp(`^\\s*${T.books}`)).filter({ visible: true }).first()).toBeVisible();
    });

    test('HFN-RU-HDR-012 | Материалы > Исследования Heartfulness opens the production research page (new tab)', async ({ page }) => {
        await H.openHeaderMenu(page, L.insights);
        const link = H.visible(page.getByRole('link', { name: RESEARCH }));
        await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?heartfulness\.org\/research|heartfulnessinstitute\.org\/research/);
        await H.verifyNewTab(page, link, /heartfulness\.org\/research/);
    });

    for (const [id, name, en, url] of INSIGHTS_NEW_TAB) {
        test(`${id} | Материалы > ${name} (${en}) opens in a new tab (URL + page load verified, tab closed)`, async ({ page }) => {
            await H.openHeaderMenu(page, L.insights);
            const opened = await H.verifyNewTab(page, H.visible(page.getByRole('link', { name })), url);
            expect(await H.loadStatus(page.request, opened), `${en} page should load`).toBeLessThan(400);
            await expect(page).toHaveURL(HOME_RE); // flow continues on ru
        });
    }

    // ---------------- Материалы > Книги (Books) submenu: every book ----------------
    // [id, Russian label in the submenu, href fragment, expected new-tab URL]
    const BOOKS = [
        ['HFN-RU-HDR-028', 'Святые Тиртханкары', '/books/holy-tirthankar', /holy-tirthankar/],
        ['HFN-RU-HDR-029', 'Сила Парадокса', '/books/the-power-of-paradox', /the-power-of-paradox/],
        ['HFN-RU-HDR-030', 'Создать Свою Судьбу', 'designing-destiny', /designing-destiny/, 'DEF-RU-HDR-2: Материалы > Книги > "Создать Свою Судьбу" (Designing Destiny) links to www.daaji.org/designing-destiny, which is a 404 page (in-en was fixed on 18-Nov-2026 to heartfulness.org/books/designing-destiny)'],
        ['HFN-RU-HDR-031', 'Мост Мудрости', 'the-wisdom-bridge', /wisdom-bridge/],
        ['HFN-RU-HDR-032', 'Духовная Анатомия', 'spiritual-anatomy', /spiritual-anatomy/],
        ['HFN-RU-HDR-033', 'Путь Сердца', '/global/the-heartfulness-way', /the-heartfulness-way/],
        ['HFN-RU-HDR-034', 'Путь Сердца 2', '/books/the-heartfulness-way-book', /the-heartfulness-way-book/],
    ];
    const bookLink = (page, hrefPart) => page.locator(`header a[href*="${hrefPart}"]`).filter({ visible: true }).first();

    test('HFN-RU-HDR-025 | Материалы > Книги (hover) opens the submenu with all 7 books', async ({ page }) => {
        await openBooksSubmenu(page);
        for (const [, label, hrefPart] of BOOKS) {
            const link = bookLink(page, hrefPart);
            await expect(link, `${label} in Книги submenu`).toBeVisible();
            await expect(link).toContainText(label);
        }
    });

    for (const [id, label, hrefPart, url, defect] of BOOKS) {
        test(`${id} | Материалы > Книги > ${label} opens in a new tab (URL + page load verified, tab closed)${defect ? ' [' + defect.split(':')[0] + ']' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect.split(':')[0], defect.split(': ').slice(1).join(': '));
            await openBooksSubmenu(page);
            const opened = await H.verifyNewTab(page, bookLink(page, hrefPart), url);
            expect(await H.loadStatus(page.request, opened), `${label} page should load`).toBeLessThan(400);
        });
    }

    test('HFN-RU-HDR-015 | Поддержать (Donate) opens a donation page for Russia (not the Indian in-en portal) [DEF-RU-HDR-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-HDR-1', 'Поддержать (Donate) links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Russian visitors get the India donation page');
        const link = H.visible(page.getByRole('link', { name: L.donate, exact: true }));
        await expect(link).toHaveAttribute('href', /donations\.heartfulness\.org|contributions\.heartfulness\.org/);
        await link.click();
        // donations.heartfulness.org redirects (several hops): wait until the URL stops changing on the final page
        await expect(page).not.toHaveURL(/^https:\/\/donations\.heartfulness\.org/, { timeout: 45000 });
        let last = '';
        await expect.poll(async () => { const u = page.url(); const stable = u === last; last = u; return stable; },
            { timeout: 45000, intervals: [3000], message: 'donation redirects should settle' }).toBe(true);
        await page.waitForLoadState('domcontentloaded');
        test.info().annotations.push({ type: 'link', description: `Поддержать -> ${page.url()}` });
        expect(page.url(), 'donation page for Russia').not.toMatch(/contributions\.heartfulness\.org\/in-en/);
    });

    test('HFN-RU-HDR-016 | Menus close with Escape / outside click', async ({ page }) => {
        await H.openHeaderMenu(page, L.explore);
        await expect(H.visible(page.getByRole('link', { name: T.trainer }))).toBeVisible();
        await page.keyboard.press('Escape');
        await page.mouse.click(10, 600);
        await expect(page.getByRole('link', { name: T.trainer }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-RU-HDR-017 | Sign In button is visible (sign-in flow itself is out of scope for ru)', async ({ page }) => {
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

    test('HFN-RU-HDR-018 | Search opens Google site search and returns results (query "meditation")', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('meditation');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });

    test('HFN-RU-HDR-018b | Search for the Russian word "медитация" (meditation) returns results', async ({ page }) => {
        const box = await openSearch(page);
        await box.fill('медитация');
        await box.press('Enter');
        await expect(results(page).first()).toBeVisible({ timeout: 20000 });
    });
});

// [id, option label in the dialog, expected destination, known defect]
const LOCALES = [
    ['HFN-RU-LANG-003', 'English', /heartfulness\.org\/in-en\/?$/],
    ['HFN-RU-LANG-004', 'हिंदी', /heartfulness\.org\/in-hi\/?$/],
    ['HFN-RU-LANG-005', 'मराठी', /heartfulness\.org\/in-mr\/?$/],
    ['HFN-RU-LANG-006', 'JP', /heartfulness\.org\/jp\/?$/],
    ['HFN-RU-LANG-007', 'SG', /heartfulness\.org\/sg\/?$/],
    ['HFN-RU-LANG-008', 'తెలుగు', /heartfulness\.org\/in-tl\/?$/],
    ['HFN-RU-LANG-009', 'UK', /heartfulness\.uk/],
    ['HFN-RU-LANG-010', 'LV', /heartfulness\.org\/lv\/?$/],
    ['HFN-RU-LANG-011', 'UA', /heartfulness\.org\/ua\/?$/],
    ['HFN-RU-LANG-012', 'SI', /heartfulness\.org\/si\/?$/],
    ['HFN-RU-LANG-013', 'RU', /heartfulness\.org\/ru\/?$/],
    ['HFN-RU-LANG-014', 'RO', /heartfulness\.org\/ro\/?$/],
    ['HFN-RU-LANG-015', 'NO-EN', /heartfulness\.org\/no-en\/?$/],
    ['HFN-RU-LANG-016', 'NO-NO', /heartfulness\.org\/no-no\/?$/],
    ['HFN-RU-LANG-017', 'KE', /heartfulness\.org\/ke\/?$/],
    ['HFN-RU-LANG-018', 'US', /heartfulness\.org\/us\/?$/],
    ['HFN-RU-LANG-019', 'HR', /heartfulness\.org\/hr\/?$/],
    ['HFN-RU-LANG-020', 'Global', /heartfulness\.org\/global\/?$/],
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

    test('HFN-RU-LANG-001 | Selector shows Asia Pacific, Europe, Africa and Global regions with all 18 locales', async ({ page }) => {
        const dialog = await openSelector(page);
        for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) {
            await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
        }
        for (const [, label] of LOCALES) {
            await expect(option(dialog, label), `${label} option`).toBeVisible();
        }
    });

    test('HFN-RU-LANG-002 | Selector closes with Escape and stays on ru', async ({ page }) => {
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
