// HFN lv | Responsive / mobile (iPhone 13 viewport): menu, every page, footer, forms, filters, media
//npx playwright test tests/Heartfulness.org/lv/16_Mobile.spec.js --project=chromium --headed
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

async function openMobile(page, path = '') {
    await page.goto(H.BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ timeout: 30000 });
    await H.dismissOverlays(page);
}

test.describe('Mobile', () => {
    test('HFN-LV-RSP-001 | Hamburger menu shows Par Mums / Izmēģini / Ieskaties / Pasākumi / Ziedojumi', async ({ page }) => {
        await openMobile(page);
        await page.getByRole('button', { name: 'Open menu' }).click();
        for (const b of [H.L.about, H.L.explore, H.L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true })), b).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: H.L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: H.L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-LV-RSP-002 | Mobile menu: Izmēģini > Individuālā Prakse navigates', async ({ page }) => {
        await openMobile(page);
        await page.getByRole('button', { name: 'Open menu' }).click();
        await H.visible(page.getByRole('button', { name: H.L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Individuālā Prakse' }));
        await H.verifyLink(page, link, /\/lv\/heartfulness-practices\/?$/);
    });

    test('HFN-LV-RSP-004 | Mobile Connect With Us form validates on empty submit', async ({ page, context }) => {
        await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        await expect(async () => {
            await f.locator('button[type="submit"]').click({ timeout: 10000 });
            await expect.poll(() => H.requiredErrors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(7);
        }, 'empty submit should flag the 7 required fields').toPass({ timeout: 60000 });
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
    id: 'HFN-LV-RSP',
    locale: 'lv',
    // lv has ONE contact form (no tabs): L.singleForm names it in forms.connect
    L: { ...H.L, singleForm: 'Sazināties ar mums', books: 'Books' },
    donateUrl: /\/lv\/ziedojumi\/?$/, // lv "Ziedojumi" opens the lv donations page
    // every lv page that loads (crawl of 24-Nov-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-center/', 'heartfulness-practices/', 'meditate-online/',
        'heartspots/', 'heartfulness-joga/', 'heartfulness-initiatives/', 'events/', 'ziedojumi/', 'one-beautiful-thought-archive/',
        'terms/', 'universal-prayer/',
    ],
    menu: {
        [H.L.about]: [
            ['Kas Ir Heartfulness?', /\/lv\/about-heartfulness\/?$/],
            ['Sazināties Ar Mums', /\/lv\/connect-with-us\/?$/],
            ['Heartfulness Centri Latvijā', /\/lv\/heartfulness-center\/?$/],
        ],
        [H.L.explore]: [
            ['Individuālā Prakse', /\/lv\/heartfulness-practices\/?$/],
            ['Meditēt Ar Treneri Online', /\/lv\/meditate-online\/?$/],
            ['Atrast Meditācijas Centru Sev Tuvumā', /\/lv\/heartspots\/?$/],
            ['Heartfulness Joga', /\/lv\/heartfulness-joga\/?$/],
        ],
        [H.L.insights]: [
            ['Heartfulness Pētījumi', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
            ['Heartfulness Programmas', /\/lv\/heartfulness-initiatives\/?$/],
            ['Heartfulness Žurnāli', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ],
    },
    searchQuery: 'meditation',
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    signInOptions: ['Signin with Email', 'Signin with Phone'],
    // lv: one contact form (first, last, email, city, message, consent + reCAPTCHA); no Volunteer page (404) and no Masterclass
    forms: { connect: [['Sazināties ar mums', 7]], volunteer: null, mcRegister: null, mcQuestion: null },
    heartspots: { placeholder: 'Meklēt Atrašanās vieta', city: 'Riga', cityOption: 'Riga, Latvia', trainers: /^Treneri/i, sendMessage: /nosūtīt ziņu/i, submit: /iesniegt/i, consent: 'Lūdzu, piekrītiet noteikumiem un nosacījumiem' },
    events: { filters: 'Filtri', empty: /Nav notikumu/ },
    masterclass: null,
    practices: { listen: /klausīties audio/i },
    defects: {
        iconNames: ['DEF-LV-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-LV-RSP-2', 'On mobile the Events "Filtri" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
