// HFN us | Responsive / mobile (iPhone 13 viewport): menu, every page, footer, forms, filters, media
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN us | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

async function openMobile(page, path = '') {
    await page.goto(H.BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ timeout: 30000 });
    await H.dismissOverlays(page);
}

test.describe('Mobile', () => {
    test('HFN-US-RSP-001 | Hamburger menu shows About / Explore / Insights / Events / Donate', async ({ page }) => {
        await openMobile(page);
        await page.getByRole('button', { name: 'Open menu' }).click();
        for (const b of ['About', 'Explore', 'Insights']) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Events', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donate', exact: true }))).toBeVisible();
    });

    test('HFN-US-RSP-002 | Mobile menu: Explore > Individual Practice navigates', async ({ page }) => {
        await openMobile(page);
        await page.getByRole('button', { name: 'Open menu' }).click();
        await H.visible(page.getByRole('button', { name: 'Explore', exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Individual Practice' }));
        // OBS-03: on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/us\/heartfulness-practices\/?$/);
    });


    test('HFN-US-RSP-004 | Mobile Connect With Us form validates on empty submit', async ({ page }) => {
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        await f.getByRole('button', { name: 'SUBMIT' }).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(8); // us General: 6 fields + consent + reCAPTCHA
    });

    test('HFN-US-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        const q = page.getByRole('button', { name: 'Why and who should meditate?' });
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
    id: 'HFN-US-RSP',
    locale: 'us',
    L: { about: 'About', explore: 'Explore', insights: 'Insights', events: 'Events', donate: 'Donate', books: 'Books' },
    // main us pages (crawl of 30-Nov-2026) + bhandara-messages/ and wellness-retreats/, which exist on us
    // but are not linked from the us menus
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'bhandara-messages/', 'events/', 'youth-are-future/', 'heartful-suggestions/',
        'becoming-whole/', 'masterclass/', 'volunteer/', 'terms/', 'privacy-policy/', 'refund-policy/', 'lalaji/',
        'babuji/', 'chariji/', 'kamlesh-d-patel/', 'kaushalam/', 'heartfulness-blogs/', 'getting-better-sleep/',
        'one-beautiful-thought-archive/', 'universal-prayer/', 'wellness-retreats/',
    ],
    pageDefects: {
        'heartfulness-blogs/': ['DEF-US-RSP-3', 'Blog list on a phone: the two empty carousel arrow links stick out of the screen (-2..34px and 378..414px on a 412px wide screen)'],
    },
    menu: {
        About: [['Who We Are', /\/us\/about-heartfulness\/?$/], ['Connect With Us', /\/us\/connect-with-us\/?$/]],
        Explore: [
            ['Individual Practice', /\/us\/heartfulness-practices\/?$/],
            ['Personal Trainer', /\/us\/meditate-online\/?$/],
            ['Group Sessions', /\/us\/heartspots\/?$/],
            ['Heartfulness Initiatives', /\/us\/heartfulness-initiatives\/?$/],
        ],
        Insights: [
            ['Heartfulness Research', /heartfulness\.org\/research/],
            ['Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ["Daaji's Messages", /daaji\.org\/(daaji-messages|wisdom\/messages)/], // daaji.org redirects to /wisdom/messages
        ],
    },
    books: [
        ['The Power Of Paradox', /the-power-of-paradox/], ['Designing Destiny', /designing-destiny/], ['Wisdom Bridge', /wisdom-bridge/],
        ['Spiritual Anatomy', /spiritual-anatomy/], [/^The Heartfulness Way$/, /the-heartfulness-way\/?$/], ['The Heartfulness Way, Book 2', /the-heartfulness-way-book/],
    ],
    searchQuery: 'meditation',
    switchTo: ['हिंदी', /heartfulness\.org\/in-hi\/?$/],
    signInOptions: ['Signin with Email', 'Signin with Phone'],
    forms: { connect: [['General', 8], ['Technical', 8]], volunteer: 7, mcRegister: 4, mcQuestion: 6 },
    heartspots: { placeholder: 'Search Location', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRAINERS/, sendMessage: 'SEND A MESSAGE', submit: 'SUBMIT', consent: 'Please agree to the terms and conditions' },
    events: { filters: 'FILTERS', empty: /no (events|records|results)/i },
    masterclass: { chooseLanguage: 'SELECT YOUR LANGUAGE' },
    practices: { listen: 'LISTEN AUDIO' },
    defects: {
        iconNames: ['DEF-US-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button"'],
        filtersName: ['DEF-US-RSP-2', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
