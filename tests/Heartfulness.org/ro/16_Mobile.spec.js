// HFN ro | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-RO-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN ro | 16 Mobile / responsive');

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
    test('HFN-RO-RSP-001 | Hamburger menu shows Despre Noi / Explorează / Informații / Evenimente / Donații', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-RO-RSP-002 | Mobile menu: Explorează > Practica Individuală (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Practica Individuală' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/ro\/heartfulness-practices\/?$/);
    });

    test('HFN-RO-RSP-004 | Mobile Conectează-te Cu Noi (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
        const blocked = await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        const submit = f.locator('button[type="submit"]').first();
        await expect(submit).toHaveText(L.submit);
        await expect(async () => { // a tap before hydration is ignored - tap again until the errors show
            await submit.click();
            await expect.poll(() => H.requiredErrors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(7);
        }).toPass({ timeout: 60000 });
        // only the site's own form endpoints count - other blocked background calls (Twitter / Facebook pixels) do not
        expect(blocked.filter((u) => /heartfulness|contact|enquiry|submit/i.test(u)), 'no form submission request may be sent').toEqual([]);
    });

    test('HFN-RO-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?" = on ro "De ce și cine ar trebui să mediteze?".
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*De ce și cine ar trebui să mediteze/ }).first();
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
    id: 'HFN-RO-RSP',
    locale: 'ro',
    // ro has the General / Tehnic tabs (forms.connect lists both)
    L: { ...L, books: 'Cărți' }, // ro has the General / Tehnic tabs (Tehnic crashes - DEF-RO-CWU-1)
    // ro "Donații" links to donations.heartfulness.org, which lands on the India in-en portal (DEF-RO-HDR-1)
    donateUrl: /donations\.heartfulness\.org|contributions\.heartfulness\.org/,
    // every ro page that loads (crawl of 27-Nov-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'simple-heartfulness-practices/', 'events/', 'one-beautiful-thought-archive/',
        'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'masterclass/', 'volunteer/', 'terms/',
        'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/', 'universal-prayer/', 'kaushalam/',
        'wellness-retreats/', 'heartfulness-blogs/', 'getting-better-sleep/', 'bhandara-messages/', 'refund-policy/',
    ],
    // (filled from the first mobile run if a page does not fit the phone)
    pageDefects: {},
    menu: {
        [L.about]: [['Cine Suntem?', /\/ro\/about-heartfulness\/?$/], ['Conectează-te Cu Noi', /\/ro\/connect-with-us\/?$/]],
        [L.explore]: [
            ['Practica Individuală', /\/ro\/heartfulness-practices\/?$/],
            ['Meditează Online', /\/ro\/meditate-online\/?$/],
            ['Heartspots', /\/ro\/heartspots\/?$/],
            ['Inițiative Heartfulness', /\/ro\/heartfulness-initiatives\/?$/],
        ],
        [L.insights]: [
            ['Set De Practici Simple', /\/ro\/simple-heartfulness-practices\/?$/],
            ['Research', /\/\/heartfulness\.org\/research/],
            ['Revista Heartfulness', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['Mesajele Lui Daaji', /daaji\.org\/(daaji-messages|wisdom\/messages)/],
        ],
    },
    books: [
        ['Holy Tirthankar', /holy-tirthankar/], ['Puterea Paradoxului', /the-power-of-paradox/], ['Crearea Destinului', /designing-destiny/],
        ['Puntea Înțelepciunii', /wisdom-bridge/], ['Anatomia Spirituală', /spiritual-anatomy/], ['Calea Inimii', /the-heartfulness-way\/?$/],
        ['Calea Heartfulness 2', /the-heartfulness-way-book/],
    ],
    searchQuery: 'meditation', // the Romanian word "meditație" finds nothing (DEF-RO-HDR-3) - the search itself is checked with a word that works
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: {
        // ro has two tabs; "General" validates (7 errors), "Tehnic" crashes the page (DEF-RO-CWU-1)
        connect: [['General', 7], ['Tehnic', 7, ['DEF-RO-CWU-1', 'Clicking the "Tehnic" (Technical) tab crashes the Connect With Us page: "Something went wrong! Cannot read properties of null (reading \'map\')"']]],
        volunteer: 6, mcRegister: 4, mcQuestion: 6, // volunteer: name, email, phone, age group, department + reCAPTCHA
    },
    // the ro Heartspots page is English (10_Heartspots: DEF-RO-HS-2)
    heartspots: { placeholder: 'Search Location', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRAINERS/, sendMessage: 'SEND A MESSAGE', submit: 'SUBMIT', consent: 'Please agree to the terms and conditions' },
    events: { filters: 'FILTRE', empty: /Niciun eveniment|no (events|records|results)/i },
    masterclass: { chooseLanguage: 'SELECTAȚI LIMBA' },
    practices: { listen: 'ASCULTĂ AUDIO' },
    defects: {
        iconNames: ['DEF-RO-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-RO-RSP-2', 'On mobile the Events "FILTRE" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
