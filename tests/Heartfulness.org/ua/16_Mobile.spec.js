// HFN ua | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-UA-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN ua | 16 Mobile / responsive');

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
    test('HFN-UA-RSP-001 | Hamburger menu shows Про Нас / Практика / Інформація / Події (ua has no Donate in the menu)', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
    });

    test('HFN-UA-RSP-002 | Mobile menu: Практика > Індивідуальна Практика (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Індивідуальна Практика' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/ua\/heartfulness-practices\/?$/);
    });

    test("HFN-UA-RSP-004 | Mobile Зв'язатись з нами (Connect With Us) form validates on empty submit (nothing is sent)", async ({ page, context }) => {
        const blocked = await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        const submit = f.locator('button[type="submit"]').first();
        await expect(submit).toHaveText(new RegExp(L.submit, 'i'));
        await expect(async () => { // a tap before hydration is ignored - tap again until the errors show
            await submit.click();
            await expect.poll(() => H.requiredErrors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(7);
        }).toPass({ timeout: 60000 });
        // only the site's own form endpoints count - other blocked background calls (Twitter / Facebook pixels) do not
        expect(blocked.filter((u) => /heartfulness|contact|enquiry|submit/i.test(u)), 'no form submission request may be sent').toEqual([]);
    });

    test('HFN-UA-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?" = on ua "Навіщо і кому слід медитувати?".
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*Навіщо і кому слід медитувати/ }).first();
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
    id: 'HFN-UA-RSP',
    locale: 'ua',
    // ua has ONE contact form (no tabs): L.singleForm names it in forms.connect; no Donate in the mobile menu (donate: null)
    L: { ...L, singleForm: "Зв'язатись з нами", donate: null },
    // every ua page that loads (crawl of 01-Dec-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'about-heartfulness-in-Ukraine/', 'heartspots/', 'connect-with-us/', 'masterclasses_ua/',
        'heartfulness-practices/', 'universal-prayer/', 'meditate-online/', 'heartfulness-blogs/', 'faq/', 'heartfulness-initiatives/',
        'events/', 'becoming-whole/', 'heartful-suggestions/', 'the-art-of-right-understanding/', 'kaushalam/', 'volunteer/',
        'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/', 'youth-are-future/',
        'getting-better-sleep/', 'wellness-retreats/', 'one-beautiful-thought-archive/',
    ],
    pageDefects: {
        'masterclasses_ua/': ['DEF-UA-RSP-3', 'On a phone the masterclass page cuts off its "День" (Day) label: it starts 19 px left of the screen edge'],
    },
    menu: {
        [L.about]: [
            ['Heartfulness В Світі', /\/ua\/about-heartfulness\/?$/],
            ['Heartfulness В Україні', /\/ua\/about-heartfulness-in-Ukraine\/?$/],
            ['Центри В Світі', /\/ua\/heartspots\/?$/],
            ["Зв'язатись Із Нами", /\/ua\/connect-with-us\/?$/],
        ],
        [L.explore]: [
            ['Майстер Класи', /\/ua\/masterclasses_ua\/?$/],
            ['Індивідуальна Практика', /\/ua\/heartfulness-practices\/?$/],
            ['Молитва За Людство', /\/ua\/universal-prayer\/?$/],
            ['Медитація Онлайн', /\/ua\/meditate-online\/?$/],
        ],
        [L.insights]: [
            ['Блог', /\/ua\/heartfulness-blogs\/?$/],
            ['Поширені Запитання', /\/ua\/faq\/?$/],
            ['Ініціативи', /\/ua\/heartfulness-initiatives\/?$/],
            ['Журнал (англ)', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['Дослідження (англ)', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
        ],
    },
    searchQuery: 'медитація', // the Ukrainian word for meditation
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    // ua: one contact form (first, last, email, phone, town, message + reCAPTCHA); Volunteer (name, email, phone, age, department
    // + reCAPTCHA); the Ukrainian masterclass page has no forms
    forms: { connect: [["Зв'язатись з нами", 7]], volunteer: 6, mcRegister: null, mcQuestion: null },
    heartspots: { placeholder: 'Пошук Розташування', city: 'Kyiv', cityOption: /Kyiv|Київ/, trainers: /^ТРЕНЕРИ/i, sendMessage: /надіслати повідомлення|send a message/i, submit: /подати|submit/i, consent: /згод|agree/i },
    events: { filters: /ФІЛЬТРИ|FILTERS/i, empty: /Немає подій/ },
    masterclass: null, // no language picker on the ua masterclass page
    practices: { listen: /СЛУХАТИ АУДІО/i },
    defects: {
        iconNames: ['DEF-UA-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-UA-RSP-2', 'On mobile the Events filters toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
