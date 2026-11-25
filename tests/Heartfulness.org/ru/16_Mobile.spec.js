// HFN ru | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-RU-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN ru | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

async function openMobile(page, path = '') {
    await page.goto(H.BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ timeout: 30000 });
    await H.dismissOverlays(page);
}

/** Open the hamburger menu; re-clicks until the menu content shows (the button can be clicked before hydration). */
async function openHamburger(page) {
    const about = page.getByRole('button', { name: L.about, exact: true }).filter({ visible: true });
    await expect(async () => {
        if (!(await about.count())) await page.getByRole('button', { name: 'Open menu' }).click();
        await expect(about.first()).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20000 });
}

test.describe('Mobile', () => {
    test('HFN-RU-RSP-001 | Hamburger menu shows О Нас / Исследовать / Материалы / События / Поддержать', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-RU-RSP-002 | Mobile menu: Исследовать > Индивидуальная Практика (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Индивидуальная Практика' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/ru\/heartfulness-practices\/?$/);
    });

    test('HFN-RU-RSP-004 | Mobile Свяжитесь С Нами (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
        const blocked = await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        const submit = f.locator('button[type="submit"]').first();
        await expect(submit).toHaveText(L.submit);
        await expect(async () => { // a tap before hydration is ignored - tap again until the errors show
            await submit.click();
            await expect.poll(() => H.requiredErrors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(9);
        }).toPass({ timeout: 60000 });
        // only the site's own form endpoints count - other blocked background calls (Twitter / Facebook pixels) do not
        expect(blocked.filter((u) => /heartfulness|contact|enquiry|submit/i.test(u)), 'no form submission request may be sent').toEqual([]);
    });

    test('HFN-RU-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?" = on ru "Зачем и кому следует медитировать?".
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*Зачем и кому следует медитировать/ }).first();
        await H.scrollTo(q);
        await expect(async () => { // a tap before hydration is ignored - tap again until it expands
            if ((await q.getAttribute('aria-expanded')) !== 'true') await q.click({ force: true });
            await expect(q).toHaveAttribute('aria-expanded', 'true', { timeout: 5000 });
        }, 'FAQ should expand').toPass({ timeout: 60000 });
    });
});

// ---------------------------------------------------------------------------------------------
// Extended phone-size coverage (shared with every locale: tests/Heartfulness.org/_shared/mobile.js;
// config shape documented in tests/Heartfulness.org/in-en/16_Mobile.spec.js)
// ---------------------------------------------------------------------------------------------
const MOBILE = {
    id: 'HFN-RU-RSP',
    locale: 'ru',
    // ru has ONE contact form (no tabs): L.singleForm names it in forms.connect
    L: { ...L, singleForm: 'Свяжитесь С Нами', books: 'Книги' },
    // ru "Поддержать" links to donations.heartfulness.org, which lands on the India in-en portal (DEF-RU-HDR-1)
    donateUrl: /donations\.heartfulness\.org|contributions\.heartfulness\.org/,
    // every ru page that loads (crawl of 25-Nov-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'events/', 'becoming-whole/', 'heartful-suggestions/', 'youth-are-future/',
        'masterclass/', 'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/',
        'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/', 'getting-better-sleep/',
        'volunteer/', 'bhandara-messages/', 'one-beautiful-thought-archive/',
    ],
    // (si DEF-SI-RSP-3 - Kaushalam testimonials overflow - does not occur on ru: the ru Kaushalam fits the phone)
    pageDefects: {
        'masterclass/': ['DEF-RU-RSP-3', 'Masterclass on a phone: the hero block ("Мастерство / Быть", "Пусть ваш день начинается с Единства", "Существование" and its intro text) is ~600 px wide on a 390 px screen - its headings and text run off both sides of the screen'],
    },
    menu: {
        [L.about]: [['Кто Мы?', /\/ru\/about-heartfulness\/?$/], ['Свяжитесь С Нами', /\/ru\/connect-with-us\/?$/]],
        [L.explore]: [
            ['Индивидуальная Практика', /\/ru\/heartfulness-practices\/?$/],
            ['Личный Тренер', /\/ru\/meditate-online\/?$/],
            ['Групповые Занятия', /\/ru\/heartspots\/?$/],
            ['Инициативы Heartfulness', /\/ru\/heartfulness-initiatives\/?$/],
        ],
        [L.insights]: [
            ['Исследования Heartfulness', /\/\/heartfulness\.org\/research/],
            ['Журнал Heartfulness', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['Послания Дааджи', /daaji\.org\/(daaji-messages|wisdom\/messages)/],
        ],
    },
    books: [
        ['Святые Тиртханкары', /holy-tirthankar/], ['Сила Парадокса', /the-power-of-paradox/], ['Создать Свою Судьбу', /designing-destiny/],
        ['Мост Мудрости', /wisdom-bridge/], ['Духовная Анатомия', /spiritual-anatomy/], [/^Путь Сердца$/, /the-heartfulness-way\/?$/],
        ['Путь Сердца 2', /the-heartfulness-way-book/],
    ],
    searchQuery: 'медитация', // the Russian word for meditation (finds results on ru)
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: {
        connect: [['Свяжитесь С Нами', 9]], // first, last, email, phone, country, gender, consent, city + reCAPTCHA
        volunteer: 6, mcRegister: 4, mcQuestion: 6,
        // the ru Volunteer page renders no form at all (07_Volunteer: DEF-RU-VOL-1)
        volunteerDefect: ['DEF-RU-VOL-1', 'The ru Volunteer page shows "Хотите стать частью нашей команды?" and "Пожалуйста, заполните форму ниже." but renders NO form - nobody can apply as a volunteer on ru'],
    },
    // the ru Heartspots page is English (10_Heartspots: DEF-RU-HS-2)
    heartspots: { placeholder: 'Search Location', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRAINERS/, sendMessage: 'SEND A MESSAGE', submit: 'SUBMIT', consent: 'Please agree to the terms and conditions' },
    events: { filters: 'FILTERS', empty: /нет мероприятий|no (events|records|results)/i },
    masterclass: { chooseLanguage: 'ВЫБЕРИТЕ ЯЗЫК' },
    practices: { listen: 'СЛУШАТЬ АУДИО' },
    defects: {
        iconNames: ['DEF-RU-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-RU-RSP-2', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
