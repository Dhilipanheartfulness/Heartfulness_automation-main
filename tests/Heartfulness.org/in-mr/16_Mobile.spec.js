// HFN in-mr | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-MR-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN in-mr | 16 Mobile / responsive');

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
    test('HFN-MR-RSP-001 | Hamburger menu shows आमच्या बद्दल / सविस्तर पहा / अंतर्दृष्टी / कार्यक्रम / देणगी', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-MR-RSP-002 | Mobile menu: सविस्तर पहा > वैयक्तिक सराव (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'वैयक्तिक सराव' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/in-mr\/heartfulness-practices\/?$/);
    });


    test('HFN-MR-RSP-004 | Mobile आमच्या सोबत जुडा (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
        const blocked = await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        // The button shows "प्रस्तुत करें" but its accessible name (aria-label) is "Submit".
        const submit = f.getByRole('button', { name: 'Submit' });
        await expect(submit).toHaveText(L.submit);
        await submit.click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
        // only the site's own form endpoints count - other blocked background calls (Twitter / Facebook pixels) do not
        expect(blocked.filter((u) => /heartfulness|contact|enquiry|submit/i.test(u)), 'no form submission request may be sent').toEqual([]);
    });

    test('HFN-MR-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?". On in-mr this FAQ is the one starting with "ध्यान".
        // (accordion headers carry aria-expanded; the "ध्यानाचा अनुभव घ्या" CTA buttons do not)
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*ध्यान / }).first();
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
    id: 'HFN-MR-RSP',
    locale: 'in-mr',
    L,
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'bhandara-messages/', 'events', 'one-beautiful-thought-archive/', 'heartful-suggestions/',
        'youth-are-future/', 'becoming-whole/', 'masterclass/', 'terms/', 'privacy-cookie-policy-het/', 'refund-policy/',
        'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/', 'getting-better-sleep/',
        'babuji/', 'lalaji/', 'chariji/', 'kamlesh-d-patel/', 'volunteer/',
    ],
    pageDefects: {
        'kaushalam/': ['DEF-MR-RSP-3', 'Kaushalam testimonials (प्रशस्तिपत्र): the quote is one line that does not wrap on a phone - the text is cut off on both sides of the screen (-305..695 px on a 390 px screen); in-en wraps it correctly'],
    },
    menu: {
        [L.about]: [['आम्ही कोण आहोत', /\/in-mr\/about-heartfulness\/?$/], ['आमच्या सोबत जुडा', /\/in-mr\/connect-with-us\/?$/]],
        [L.explore]: [
            ['वैयक्तिक सराव', /\/in-mr\/heartfulness-practices\/?$/],
            ['वैयक्तिक प्रशिक्षक', /\/in-mr\/meditate-online\/?$/],
            ['गट सत्रे', /\/in-mr\/heartspots\/?$/],
            ['हार्टफुलनेस उपक्रम', /\/in-mr\/heartfulness-initiatives\/?$/],
        ],
        [L.insights]: [
            ['हार्टफुलनेस रिसर्च', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
            ['हार्टफुलनेस मासिक', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['भंडारा संदेश', /\/in-mr\/bhandara-messages\/?$/],
        ],
    },
    searchQuery: 'ध्यान',
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: { connect: [[L.general, 5], [L.technical, 5]], volunteer: 5, mcRegister: 5, mcQuestion: 6 },
    heartspots: { placeholder: 'शोध स्थान', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^प्रशिक्षक/, sendMessage: 'संदेश पाठवा', submit: 'सबमिट करा', consent: 'कृपया अटी आणि शर्तींशी सहमत व्हा.' },
    events: { filters: 'फिल्टर', empty: /कोणतेही कार्यक्रम नाहीत|no (events|records|results)/i },
    masterclass: { chooseLanguage: 'तुमची भाषा निवडा' },
    practices: { listen: 'ऑडिओ ऐका' },
    defects: {
        iconNames: ['DEF-MR-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-MR-RSP-2', 'On mobile the Events "फिल्टर" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
