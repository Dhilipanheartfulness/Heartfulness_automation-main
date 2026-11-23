// HFN in-tl | Responsive / mobile (iPhone 13 viewport): menu, every page, footer, forms, filters, media
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-TL-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN in-tl | 16 Mobile / responsive');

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
    test('HFN-TL-RSP-001 | Hamburger menu shows పరిచయం / అన్వేషించండి / లోతుగా శోధించండి / ఆర్ధిక సహకారం (Events is inside Explore)', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-TL-RSP-002 | Mobile menu: అన్వేషించండి > వ్యక్తిగత సాధన (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: 'వ్యక్తిగత సాధన' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/in-tl\/heartfulness-practices\/?$/);
    });


    test('HFN-TL-RSP-004 | Mobile మాతో కనెక్ట్ అవ్వండి (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
        const blocked = await H.blockSubmissions(context);
        await openMobile(page, 'connect-with-us/');
        const f = page.locator('form').filter({ has: page.locator('input[name="first_name"]') }).first();
        // The button shows "సమర్పించు" but its accessible name (aria-label) is "Submit".
        const submit = f.getByRole('button', { name: 'Submit' });
        await expect(submit).toHaveText(L.submit);
        await submit.click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(7);
        // only the site's own form endpoints count - other blocked background calls (Twitter / Facebook pixels) do not
        expect(blocked.filter((u) => /heartfulness|contact|enquiry|submit/i.test(u)), 'no form submission request may be sent').toEqual([]);
    });

    test('HFN-TL-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?" = on in-tl "ధ్యానం ఎవరు చేయవచ్చు? ధ్యానం ఎందుకు చేయాలి?".
        // (accordion headers carry aria-expanded; the "ధ్యానం అనుభూతి చెందండి" CTA buttons do not)
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*ధ్యానం ఎవరు/ }).first();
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
    id: 'HFN-TL-RSP',
    locale: 'in-tl',
    // no top-level Events link on in-tl: Events ("కార్యకలాపాలు") is listed under Explore below
    L: { ...L, events: null },
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'events/', 'one-beautiful-thought-archive/', 'masterclass/', 'volunteer/',
        'terms/', 'privacy-policy/', 'refund-policy/', 'lalaji/', 'babuji/', 'chariji/', 'kamlesh-d-patel/',
        'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/',
        'jan-24/', 'february-23/', 'march-2023/', 'april-23/', 'june-23/', 'july-23/', 'august-23/', 'september-2003/',
        'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'ప్రపంచ-అతి-పెద్ద-ధ్యాన-కే/', 'ఉగాది-శుభాకాంక్షలు/',
        'జీవితంలోని-రంగులన్నింటి/', 'అందరికీ-గురు-పూర్ణిమ-శుభ/', 'ధరిత్రి-ఎప్పుడూ-ఉంది-ఉంట/', 'బుద్ధుని-వ్యవసాయం/',
        'బాబూజీ-గురించి/', 'నేను-సిద్ధంగా-ఉన్నాను/',
    ],
    menu: {
        [L.about]: [['హార్ట్‌ఫుల్‌నెస్ గురించి', /\/in-tl\/about-heartfulness\/?$/], ['మాతో కనెక్ట్ అవ్వండి', /\/in-tl\/connect-with-us\/?$/]],
        [L.explore]: [
            ['వ్యక్తిగత సాధన', /\/in-tl\/heartfulness-practices\/?$/],
            ['ప్రశిక్షకునితో ధ్యాన సాధన', /\/in-tl\/meditate-online\/?$/],
            ['సామూహిక ధ్యాన సాధన', /\/in-tl\/heartspots\/?$/],
            ['హార్ట్‌ఫుల్‌నెస్ సేవలు', /\/in-tl\/heartfulness-initiatives\/?$/],
            ['కార్యకలాపాలు', /\/in-tl\/events\/?$/],
        ],
        [L.insights]: [
            ['హార్ట్‌ఫుల్‌నెస్ రీసెర్చ్', /heartfulness\.org\/research|heartfulnessinstitute\.org\/research/],
            ['హార్ట్‌ఫుల్‌నెస్ మ్యాగజైన్', /heartfulness\.org\/magazine/],
            ['దాజీ సందేశాలు', /daaji\.org/],
        ],
    },
    searchQuery: 'దాజీ', // Telugu words like "ధ్యానం" find nothing (DEF-TL-HDR-2) - the search itself is checked with a word that works
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: {
        connect: [
            [L.general, 7],
            [L.technical, 5, ['DEF-TL-CWU-10', 'Clicking the "సాంకేతిక" (Technical) tab crashes the page: "Something went wrong! Cannot read properties of null (reading \'map\')"']],
        ],
        volunteer: 6, mcRegister: 4, mcQuestion: 6,
    },
    // the in-tl Heartspots page is in English (DEF-TL-HS-2)
    heartspots: { placeholder: 'Search Location', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^TRAINERS/, sendMessage: 'SEND A MESSAGE', submit: 'SUBMIT', consent: 'Please agree to the terms and conditions' },
    events: { filters: 'ఫిల్టర్లు', empty: /కార్యక్రమాలు లేవు|no (events|records|results)/i },
    masterclass: { chooseLanguage: 'మీ భాషను ఎంచుకోండి' },
    practices: { listen: 'ఆడియో వినండి' },
    defects: {
        iconNames: ['DEF-TL-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-TL-RSP-2', 'On mobile the Events "ఫిల్టర్లు" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
