// HFN sg | Responsive / mobile (iPhone 13 viewport): menu, every page, footer, forms, filters, media
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/16_Mobile.spec.js --project=chromium --headed
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

async function openMobile(page, path = '') {
    await page.goto(H.BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ timeout: 30000 });
    await H.dismissOverlays(page);
}

/** Open the hamburger menu (re-taps until the panel shows - a tap before hydration is ignored). */
async function openMenu(page) {
    const about = page.getByRole('button', { name: H.L.about, exact: true }).filter({ visible: true });
    await expect(async () => {
        if (!(await about.count())) await page.getByRole('button', { name: 'Open menu' }).click();
        await expect(about.first()).toBeVisible({ timeout: 3000 });
    }, 'hamburger menu should open').toPass({ timeout: 30000 });
}

test.describe('Mobile', () => {
    test('HFN-SG-RSP-001 | Hamburger menu shows About / Find Us / Explore / Events / Donate', async ({ page }) => {
        await openMobile(page);
        await openMenu(page);
        for (const b of [H.L.about, H.L.findUs, H.L.explore, H.L.events]) await expect(H.visible(page.getByRole('button', { name: b, exact: true })), b).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: H.L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-SG-RSP-002 | Mobile menu: Explore > Individual Practice navigates', async ({ page }) => {
        await openMobile(page);
        await openMenu(page);
        await H.visible(page.getByRole('button', { name: H.L.explore, exact: true })).click();
        // on mobile the menu links open a NEW TAB (desktop: same tab) - verifyLink handles both
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Individual Practice' })), /\/sg\/practice\/?$/);
    });

    test('HFN-SG-RSP-004 | Mobile Contact Us: phone and e-mail links are tappable and fit the screen', async ({ page }) => {
        await openMobile(page, 'contact-us/');
        const links = page.locator('a[href^="tel:"], a[href^="mailto:"]').filter({ visible: true });
        expect(await links.count()).toBeGreaterThanOrEqual(3);
        for (let i = 0; i < await links.count(); i++) {
            const box = await links.nth(i).boundingBox();
            expect(box.x >= 0 && box.x + box.width <= page.viewportSize().width, `link ${i} inside the screen`).toBe(true);
        }
    });

    test('HFN-SG-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        const q = page.getByRole('button', { name: 'What to expect', exact: true });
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
// sg: Events is a menu SECTION (no top-level link -> L.events null); the Insights submenu sits in Explore, so it
// is configured through the shared sub-menu mechanism (L.insights = parent section 'Explore', L.books = 'Insights').
// ---------------------------------------------------------------------------------------------
const MOBILE = {
    id: 'HFN-SG-RSP',
    locale: 'sg',
    L: { about: H.L.about, explore: H.L.explore, insights: H.L.explore, books: 'Insights', events: null, donate: H.L.donate },
    donateUrl: /\/sg\/donate\/?$/,
    innerPage: 'contact-us/',
    practicesPath: 'practice/',
    homeVideo: false,
    // every sg page (crawl of 23-Nov-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'experiences/', 'contact-us/', 'sg-hfn-center/', 'timings-locations/', 'practice/',
        'meditate-online/', 'heartfulness-initiatives/', 'event-history/', 'events/', 'donate/', 'one-beautiful-thought-archive/',
        'heartspots/', 'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/', 'universal-prayer/',
        'masterclass/', 'kaushalam/',
    ],
    menu: {
        [H.L.about]: [['Who We Are', /\/sg\/about-heartfulness\/?$/], ['Experiences', /\/sg\/experiences\/?$/]],
        [H.L.findUs]: [
            ['Contact Us', /\/sg\/contact-us\/?$/],
            ['Singapore Heartfulness Center', /\/sg\/sg-hfn-center\/?$/],
            ['Meditation Timings & Locations', /\/sg\/timings-locations\/?$/],
        ],
        [H.L.explore]: [
            ['Individual Practice', /\/sg\/practice\/?$/],
            ['Personal Trainer', /\/sg\/meditate-online\/?$/],
            ['Group Sessions', /\/sg\/timings-locations\/?$/],
        ],
        [H.L.events]: [['Our Journey So Far', /\/sg\/event-history\/?$/], ["What's Next", /\/sg\/events\/?$/]],
    },
    // Explore > Insights (the shared "books" sub-menu mechanism)
    books: [
        ['Heartfulness Research', /heartfulness\.org\/research/],
        ['Heartfulness Initiatives', /\/sg\/heartfulness-initiatives\/?$/],
        ['Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
        ["Daaji's Messages", /daaji\.org/],
    ],
    searchQuery: 'meditation',
    switchTo: ['हिंदी', /heartfulness\.org\/in-hi\/?$/],
    signInOptions: ['Signin with Email', 'Signin with Phone'],
    // sg has no Connect With Us form and no Volunteer page; the Masterclass forms are the same as in-en
    forms: { connect: [], volunteer: null, mcRegister: 4, mcQuestion: 6 },
    heartspots: { placeholder: 'Search Location', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRAINERS/, sendMessage: 'SEND A MESSAGE', submit: 'SUBMIT', consent: 'Please agree to the terms and conditions' },
    events: { filters: 'FILTERS', empty: /no (events|records|results)/i },
    masterclass: { chooseLanguage: 'SELECT YOUR LANGUAGE' },
    practices: { listen: 'LISTEN AUDIO' },
    defects: {
        iconNames: ['DEF-SG-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-SG-RSP-2', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
