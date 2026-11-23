// HFN in-hi | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-HI-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN in-hi | 16 Mobile / responsive');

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
    test('HFN-HI-RSP-001 | Hamburger menu shows हमारे बारे में / जानिए / परिज्ञान / आयोजन / दान', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-HI-RSP-002 | Mobile menu: जानिए > व्यक्तिगत साधना (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'व्यक्तिगत साधना' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/in-hi\/heartfulness-practices\/?$/);
    });


    test('HFN-HI-RSP-004 | Mobile हम से जुड़ें (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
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

    test('HFN-HI-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?". On in-hi this FAQ is the one starting with "ध्यान".
        // (accordion headers carry aria-expanded; the "ध्यान का अनुभव करें।" CTA buttons do not)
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
    id: 'HFN-HI-RSP',
    locale: 'in-hi',
    L,
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'bhandara-messages/', 'events', 'one-beautiful-thought-archive/', 'heartful-suggestions/',
        'youth-are-future/', 'becoming-whole/', 'masterclass/', 'terms/', 'privacy-policy/', 'refund-policy/',
        'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/', 'getting-better-sleep/',
        'healing-power-of-trees/', 'babuji/', 'lalaji/', 'chariji/', 'kamlesh-d-patel/', 'volunteer/',
    ],
    menu: {
        [L.about]: [['हम कौन हैं', /\/in-hi\/about-heartfulness\/?$/], ['हमसे संपर्क करें', /\/in-hi\/connect-with-us\/?$/]],
        [L.explore]: [
            ['व्यक्तिगत साधना', /\/in-hi\/heartfulness-practices\/?$/],
            ['निजी प्रशिक्षक', /\/in-hi\/meditate-online\/?$/],
            ['सामूहिक सत्र', /\/in-hi\/heartspots\/?$/],
            ['हार्टफुलनेस पहल', /\/in-hi\/heartfulness-initiatives\/?$/],
        ],
        [L.insights]: [
            ['हार्टफुलनेस शोध', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
            ['हार्टफुलनेस पत्रिका', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['भंडारा संदेश', /\/in-hi\/bhandara-messages\/?$/],
        ],
    },
    searchQuery: 'ध्यान',
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: { connect: [[L.general, 5], [L.technical, 5]], volunteer: 6, mcRegister: 4, mcQuestion: 6 },
    heartspots: { placeholder: 'खोज जगह', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^प्रशिक्षकों/, sendMessage: 'एक संदेश भेजो', submit: L.submit, consent: 'कृपया नियम व शर्तों की सहमति दें' },
    events: { filters: 'फिल्टर', empty: /कोई घटनाएँ नहीं|no (events|records|results)/i },
    masterclass: {
        chooseLanguage: 'अपनी भाषा चुनें',
        defect: ['DEF-HI-RSP-3', 'Masterclass on mobile: the सारणी (schedule) section is empty - the 3-day schedule with the "अपनी भाषा चुनें" language video lists is desktop-only (d-none d-md-block) and has no mobile version, so phone users cannot open any masterclass video (in-en / in-mr show it on mobile)'],
    },
    practices: { listen: 'ऑडियो सुनें' },
    defects: {
        iconNames: ['DEF-HI-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-HI-RSP-2', 'On mobile the Events "फिल्टर" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
