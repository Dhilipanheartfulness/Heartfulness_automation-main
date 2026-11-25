// HFN si | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-SI-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN si | 16 Mobile / responsive');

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
    test('HFN-SI-RSP-001 | Hamburger menu shows O Nas / Razišči / Preglej / Dogodki / Donacije', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-SI-RSP-002 | Mobile menu: Razišči > Samostojna Vadba (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'Samostojna Vadba' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/si\/heartfulness-practices\/?$/);
    });

    test('HFN-SI-RSP-004 | Mobile Povežite Se Z Nami (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
        const blocked = await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        const submit = f.locator('button[type="submit"]').first();
        await expect(submit).toHaveText(L.submit);
        await expect(async () => { // a tap before hydration is ignored - tap again until the errors show
            await submit.click();
            await expect.poll(() => H.requiredErrors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(6);
        }).toPass({ timeout: 60000 });
        // only the site's own form endpoints count - other blocked background calls (Twitter / Facebook pixels) do not
        expect(blocked.filter((u) => /heartfulness|contact|enquiry|submit/i.test(u)), 'no form submission request may be sent').toEqual([]);
    });

    test('HFN-SI-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?" = on si "Zakaj meditirati in kdo lahko meditira?".
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*Zakaj meditirati in kdo lahko meditira/ }).first();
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
    id: 'HFN-SI-RSP',
    locale: 'si',
    // si has ONE contact form (no tabs): L.singleForm names it in forms.connect
    L: { ...L, singleForm: 'Povežite Se Z Nami' },
    // si "Donacije" links to donations.heartfulness.org, which lands on the India in-en portal (DEF-SI-HDR-1)
    donateUrl: /donations\.heartfulness\.org|contributions\.heartfulness\.org/,
    // every si page that loads (crawl of 24-Nov-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'bhandara-messages/', 'events/', 'one-beautiful-thought-archive/',
        'masterclass/', 'volunteer/', 'terms/', 'privacy-policy/', 'lalaji/', 'babuji/', 'chariji/',
        'kamlesh-d-patel/', 'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/',
        'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'getting-better-sleep/',
    ],
    pageDefects: {
        'kaushalam/': ['DEF-SI-RSP-3', 'Kaushalam on a phone: the testimonials section "Odzivi udeležencev" is ~1200 px wide - its heading and the testimonial texts run off both sides of the screen (in-en Kaushalam fits)'],
    },
    menu: {
        [L.about]: [['Kdo Smo', /\/si\/about-heartfulness\/?$/], ['Povežite Se Z Nami', /\/si\/connect-with-us\/?$/]],
        [L.explore]: [
            ['Samostojna Vadba', /\/si\/heartfulness-practices\/?$/],
            ['Osebni Trenerji', /\/si\/meditate-online\/?$/],
            ['Skupinske Aktivnosti', /\/si\/heartspots\/?$/],
            ['Heartfulness Pobude', /\/si\/heartfulness-initiatives\/?$/],
        ],
        [L.insights]: [
            ['Heartfulness Raziskave', /\/\/heartfulness\.org\/research/],
            ['Heartfulness Revija', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['Sporočila Ob Bhandarah', /\/si\/bhandara-messages\/?$/],
        ],
    },
    searchQuery: 'meditation', // the Slovenian word "Meditacija" finds nothing (DEF-SI-HDR-2) - the search itself is checked with a word that works
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: {
        connect: [['Povežite Se Z Nami', 6]], // first name, last name, email, phone, postcode + reCAPTCHA
        volunteer: 6, mcRegister: 4, mcQuestion: 6, // volunteer: name, email, phone, age group, department + reCAPTCHA
    },
    heartspots: { placeholder: 'Iskanje Lokacija', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRENAŽERJI/i, sendMessage: /pošlji sporočilo/i, submit: /^\s*pošlji\s*$/i, consent: 'Prosimo, da se strinjate s pogoji' },
    events: { filters: 'Filtri', empty: /Ni dogodkov|no (events|records|results)/i },
    masterclass: { chooseLanguage: 'IZBERITE SVOJ JEZIK' },
    practices: { listen: /poslušaj zvok/i },
    defects: {
        iconNames: ['DEF-SI-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-SI-RSP-2', 'On mobile the Events "Filtri" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
