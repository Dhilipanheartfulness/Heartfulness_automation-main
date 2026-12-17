// HFN in-en | Responsive / mobile (iPhone 13 viewport): menu, every page, footer, forms, filters, media
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

async function openMobile(page, path = '') {
    await page.goto(H.BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ timeout: 30000 });
    await H.waitForHydration(page, 'button[aria-label="Open menu"]');
    await H.dismissOverlays(page);
}

/** Open the hamburger menu; a tap that lands before the page is live is ignored, so tap again until it opens. */
async function openMenu(page) {
    const menu = page.getByRole('button', { name: 'Open menu' });
    const explore = page.getByRole('button', { name: 'Explore', exact: true }).filter({ visible: true });
    await expect(async () => {
        if (!(await explore.count())) await menu.click();
        await expect(explore.first()).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
}

test.describe('Mobile', () => {
    test('HFN-RSP-001 | Hamburger menu shows About / Explore / Insights / Events / Donate', async ({ page }) => {
        await openMobile(page);
        await openMenu(page);
        for (const b of ['About', 'Explore', 'Insights']) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Events', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: 'Donate', exact: true }))).toBeVisible();
    });

    test('HFN-RSP-002 | Mobile menu: Explore > Individual Practice navigates', async ({ page }) => {
        await openMobile(page);
        await openMenu(page);
        await H.visible(page.getByRole('button', { name: 'Explore', exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Individual Practice' }));
        // OBS-03: on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/in-en\/heartfulness-practices\/?$/);
    });


    test('HFN-RSP-004 | Mobile Connect With Us form validates on empty submit', async ({ page }) => {
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        await f.getByRole('button', { name: 'SUBMIT' }).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
    });

    test('HFN-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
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
    id: 'HFN-RSP',
    locale: 'in-en',
    L: { about: 'About', explore: 'Explore', insights: 'Insights', events: 'Events', donate: 'Donate', books: 'Books' },
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/',
        'heartfulness-initiatives/', 'celebrations/', 'events/', 'one-beautiful-thought-archive/', 'masterclass/',
        'volunteer/', 'heartspots/', 'terms/', 'privacy-policy/', 'refund-policy/', 'lalaji/', 'babuji/', 'chariji/',
        'kamlesh-d-patel/', 'universal-prayer/', 'retreat/', 'kaushalam/', 'bhandara-messages/', 'heartfulness-blogs/',
        'heartful-suggestions/', 'becoming-whole/', 'youth-are-future/', 'from-self-discovery-to-self-assurance/',
        'the-importance-of-daily-meditation/', 'getting-better-sleep/', 'meditation-made-simple/',
    ],
    pageDefects: {
        'heartfulness-blogs/': ['DEF-024', 'Blogs listing on mobile: the pagination row is wider than the screen - the « (first page) and » (last page) buttons are cut off at the left and right edges'],
    },
    menu: {
        About: [['Who We Are', /\/in-en\/about-heartfulness\/?$/], ['Connect With Us', /\/in-en\/connect-with-us\/?$/]],
        Explore: [
            ['Individual Practice', /\/in-en\/heartfulness-practices\/?$/],
            ['Personal Trainer', /\/in-en\/meditate-online\/?$/],
            ['Group Sessions', /\/in-en\/heartspots\/?$/, ['DEF-003', 'Explore > Group Sessions goes to /in/heartspots/ instead of /in-en/heartspots/ (also in the mobile menu)']],
            ['Heartfulness Initiatives', /\/in-en\/heartfulness-initiatives\/?$/],
        ],
        Insights: [
            ['Dil Se With Daaji', /dilse\.heartfulness\.org/],
            ['Heartfulness Celebrations', /\/in-en\/celebrations\/?/],
            ['Vraj Vaibhav Abhiyan', /vrajvaibhav\.org/],
            ['Heartfulness Research', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
            ['Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ["Daaji's Messages", /daaji\.org/],
        ],
    },
    books: [
        ['Ashtavakra Mahagita', /ashtavakra-mahagita/], ['The Heart Of Jainism', /the-heart-of-jainism/], ['Holy Tirthankar', /holy-tirthankar/],
        ['The Power Of Paradox', /the-power-of-paradox/], ['Designing Destiny', /designing-destiny/], ['Wisdom Bridge', /wisdom-bridge/],
        ['Spiritual Anatomy', /spiritual-anatomy/], [/^The Heartfulness Way$/, /the-heartfulness-way\/?$/], ['The Heartfulness Way, Book 2', /the-heartfulness-way-book/],
    ],
    searchQuery: 'meditation',
    switchTo: ['हिंदी', /heartfulness\.org\/in-hi\/?$/],
    signInOptions: ['Signin with Email', 'Signin with Phone'],
    forms: { connect: [['General', 7], ['Technical', 7]], volunteer: 6, mcRegister: 4, mcQuestion: 6 },
    heartspots: { placeholder: 'Search Location', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRAINERS/, sendMessage: 'SEND A MESSAGE', submit: 'SUBMIT', consent: 'Please agree to the terms and conditions' },
    events: { filters: 'FILTERS', empty: /no (events|records|results)/i },
    masterclass: { chooseLanguage: 'SELECT YOUR LANGUAGE' },
    practices: { listen: 'LISTEN AUDIO' },
    defects: {
        iconNames: ['DEF-022', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button"'],
        filtersName: ['DEF-023', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
