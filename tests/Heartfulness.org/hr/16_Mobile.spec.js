// HFN hr | Responsive / mobile (iPhone 13 viewport): menu, every page, footer, forms, filters, media
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

async function openMobile(page, path = '') {
    await page.goto(H.BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ timeout: 30000 });
    await H.dismissOverlays(page);
}

test.describe('Mobile', () => {
    test('HFN-HR-RSP-001 | Hamburger menu shows About / Explore / Insights / Events / Donate', async ({ page }) => {
        await openMobile(page);
        await page.getByRole('button', { name: 'Open menu' }).click();
        for (const b of ['O Nama', 'Istraži', 'Uvidi']) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Događaji', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donirajte', exact: true }))).toBeVisible();
    });

    test('HFN-HR-RSP-002 | Mobile menu: Explore > Individual Practice navigates', async ({ page }) => {
        await openMobile(page);
        await page.getByRole('button', { name: 'Open menu' }).click();
        await H.visible(page.getByRole('button', { name: 'Istraži', exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Individualna Praksa' }));
        // OBS-03: on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/hr\/heartfulness-practices\/?$/);
    });


    test('HFN-HR-RSP-004 | Mobile Connect With Us form validates on empty submit', async ({ page }) => {
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
    });

    test('HFN-HR-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        const q = page.getByRole('button', { name: 'Zašto i tko treba meditirati?' });
        await H.scrollTo(q);
        await expect(async () => { // a tap before hydration is ignored - tap again until it expands
            if ((await q.getAttribute('aria-expanded')) !== 'true') await q.click({ force: true });
            await expect(q).toHaveAttribute('aria-expanded', 'true', { timeout: 5000 });
        }, 'FAQ should expand').toPass({ timeout: 60000 });
    });
});

// ---------------------------------------------------------------------------------------------
// Extended phone-size coverage (shared with every locale: tests/Heartfulness.org/_shared/mobile.js)
// ---------------------------------------------------------------------------------------------
// Config shape: id = scenario ID prefix; L = menu labels; pages = every crawled page (RSP-003);
// menu = { section: [[link name, expected URL, known defect?]] }; books = Insights > Books links;
// switchTo = [language option, expected URL]; forms = minimum required errors on an empty submit;
// heartspots / events / masterclass / practices = page labels; defects = mobile-only known defects.
const MOBILE = {
    id: 'HFN-HR-RSP',
    locale: 'hr',
    L: { about: 'O Nama', explore: 'Istraži', insights: 'Uvidi', events: 'Događaji', donate: 'Donirajte', books: 'Knjige' },
    // every hr page that loads (crawl of 02-Dec-2026) + one-beautiful-thought-archive/ (linked only via staging)
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'bhandara-messages/', 'events/', 'youth-are-future/', 'heartful-suggestions/',
        'becoming-whole/', 'masterclass/', 'volunteer/', 'terms/', 'privacy-policy/', 'lalaji/',
        'babuji/', 'chariji/', 'kamlesh-d-patel/', 'kaushalam/', 'heartfulness-blogs/', 'getting-better-sleep/',
        'one-beautiful-thought-archive/', 'universal-prayer/', 'wellness-retreats/',
    ],
    pageDefects: {},
    menu: {
        'O Nama': [['Tko Smo Mi', /\/hr\/about-heartfulness\/?$/], ['Povežite Se S Nama', /\/hr\/connect-with-us\/?$/]],
        Istraži: [
            ['Individualna Praksa', /\/hr\/heartfulness-practices\/?$/],
            ['Osobni Trener', /\/hr\/meditate-online\/?$/],
            ['Grupne Meditacije', /\/hr\/heartspots\/?$/],
            ['Heartfulness Projekti', /\/hr\/heartfulness-initiatives\/?$/],
        ],
        Uvidi: [
            ['Uvidi', /heartfulness\.org\/research/],
            ['Časopis Heartfulness', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['Bhandara Poruke', /\/hr\/bhandara-messages\/?$/],
        ],
    },
    books: [
        ['Ashtavakra Mahagita', /ashtavakra-mahagita/], ['The Heart Of Jainism', /the-heart-of-jainism/], ['Holy Tirthankar', /holy-tirthankar/],
        ['The Power Of Paradox', /the-power-of-paradox/], ['Designing Destiny', /designing-destiny/], ['Wisdom Bridge', /wisdom-bridge/],
        ['Spiritual Anatomy', /spiritual-anatomy/], [/^The Heartfulness Way$/, /the-heartfulness-way\/?$/], ['The Heartfulness Way 2', /the-heartfulness-way-book/],
    ],
    searchQuery: 'meditation',
    switchTo: ['हिंदी', /heartfulness\.org\/in-hi\/?$/],
    signInOptions: ['Signin with Email', 'Signin with Phone'],
    forms: { connect: [['General', 7], ['Tehnički', 8]], volunteer: 6, mcRegister: 4, mcQuestion: 5 },
    heartspots: { placeholder: 'Pretraživanje Mjesto', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRENERICE/, sendMessage: /SEND A MESSAGE|POŠALJI PORUKU/i, submit: 'POŠALJI', consent: 'Molimo prihvatite uvjete i odredbe' },
    events: { filters: /FILTERI|FILTERS/i, empty: /nema događaja|no (events|records|results)/i },
    masterclass: { chooseLanguage: 'ODABERITE SVOJ JEZIK' },
    practices: { listen: 'POSLUŠAJTE AUDIO' },
    defects: {
        iconNames: ['DEF-HR-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button"'],
        filtersName: ['DEF-HR-RSP-2', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
