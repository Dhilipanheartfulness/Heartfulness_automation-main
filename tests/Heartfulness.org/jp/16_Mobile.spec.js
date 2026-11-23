// HFN jp | Responsive / mobile (iPhone-size viewport): hamburger menu, layout, forms, FAQ
// Mirrors tests/Heartfulness.org/in-en/16_Mobile.spec.js (IDs: HFN-RSP-xxx -> HFN-JP-RSP-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const { L } = H;
const test = require('./helpers/flow').createFlow('HFN jp | 16 Mobile / responsive');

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
    test('HFN-JP-RSP-001 | Hamburger menu shows はじめに / 体験 / その他活動 / イベント / ご寄付', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        for (const b of [L.about, L.explore, L.insights]) await expect(H.visible(page.getByRole('button', { name: b, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.events, exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('link', { name: L.donate, exact: true }))).toBeVisible();
    });

    test('HFN-JP-RSP-002 | Mobile menu: 体験 > 日々の実践 (Explore > Individual Practice) navigates', async ({ page }) => {
        await openMobile(page);
        await openHamburger(page);
        await H.visible(page.getByRole('button', { name: L.explore, exact: true })).click();
        const link = H.visible(page.getByRole('link', { name: '日々の実践' }));
        // As on in-en (OBS-03): on mobile this link opens a NEW TAB (desktop opens it in the same tab).
        await H.verifyLink(page, link, /\/jp\/heartfulness-practices\/?$/);
    });

    test('HFN-JP-RSP-004 | Mobile お問い合わせ (Connect With Us) form validates on empty submit (nothing is sent)', async ({ page, context }) => {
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

    test('HFN-JP-RSP-005 | Mobile FAQ accordion expands', async ({ page }) => {
        await openMobile(page);
        // in-en: "Why and who should meditate?" = on jp "なぜ、そして誰が瞑想をすべきなのか？".
        const q = page.locator('button[aria-expanded]').filter({ hasText: /^\s*なぜ、そして誰が瞑想/ }).first();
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
const STAGING = ['DEF-JP-HDR-3', 'Insights > "Heartfulness Research (英語)" links to the STAGING server https://awsstaging.heartfulness.org/research instead of https://heartfulness.org/research (desktop and mobile menu)'];
const MOBILE = {
    id: 'HFN-JP-RSP',
    locale: 'jp',
    // jp has ONE contact form (no tabs): L.singleForm names it in forms.connect
    L: { ...L, singleForm: 'お問い合わせ' },
    donateUrl: /\/jp\/donations\/?$/, // jp "ご寄付" opens the jp donations page (not contributions.heartfulness.org)
    // every jp page that loads (crawl of 20-Nov-2026, same list as 15_SiteHealth_Links.spec.js)
    pages: [
        '', 'about-heartfulness/', 'connect-with-us/', 'heartfulness-practices/', 'meditate-online/', 'heartspots/',
        'heartfulness-initiatives/', 'bhandara-messages/', 'events/', 'donations/', 'one-beautiful-thought-archive/',
        'masterclass/', 'volunteer/', 'terms/', 'privacy-cookie-policy-het/', 'lalaji/', 'babuji/', 'chariji/',
        'kamlesh-d-patel/', 'universal-prayer/', 'kaushalam/', 'wellness-retreats/', 'heartfulness-blogs/',
        'youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'getting-better-sleep/',
    ],
    menu: {
        [L.about]: [['Heartfulnessとは', /\/jp\/about-heartfulness\/?$/], ['お問い合わせ', /\/jp\/connect-with-us\/?$/]],
        [L.explore]: [
            ['日々の実践', /\/jp\/heartfulness-practices\/?$/],
            ['オンライン個別体験', /\/jp\/meditate-online\/?$/],
            ['グループセッション', /\/jp\/heartspots\/?$/],
            ['Heartfulness 活動(英)', /\/jp\/heartfulness-initiatives\/?$/],
        ],
        [L.insights]: [
            ['Heartfulness Research (英語)', /\/\/heartfulness\.org\/research/, STAGING],
            ['Heartfulness Magazine', /heartfulnessmagazine\.com|heartfulness\.org\/magazine/],
            ['Bhandara Messages（英語)', /\/jp\/bhandara-messages\/?$/],
        ],
    },
    searchQuery: 'meditation', // Japanese words like "瞑想" find nothing (DEF-JP-HDR-2) - the search itself is checked with a word that works
    switchTo: ['English', /heartfulness\.org\/in-en\/?$/],
    forms: {
        connect: [['お問い合わせ', 6]], // first name, last name, email, phone, postcode + reCAPTCHA
        volunteer: 6, mcRegister: 4, mcQuestion: 6,
        volunteerDefect: ['DEF-JP-VOL-1', 'The jp Volunteer page shows "私たちのチームの一員になりませんか？" and "以下のフォームにご記入ください" (please fill in the form below) but renders NO form - nobody can apply as a volunteer on jp'],
        mcQuestionDefect: ['DEF-JP-MC-2', 'Masterclass "質問" (Questions) section invites questions for Daaji but has NO question form - nobody can send a question on jp'],
    },
    heartspots: { placeholder: '検索 場所', city: 'Chennai', cityOption: 'Chennai, Tamil Nadu, India', trainers: /^トレーナー/, sendMessage: 'メッセージを送信', submit: /^\s*送信\s*$/, consent: '利用規約に同意してください' },
    events: { filters: 'フィルター', empty: /イベントがありません|イベントはありません|no (events|records|results)/i },
    masterclass: { chooseLanguage: '言語を選択してください' },
    practices: { listen: '音声を聞く' },
    defects: {
        iconNames: ['DEF-JP-RSP-1', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)'],
        filtersName: ['DEF-JP-RSP-2', 'On mobile the Events "フィルター" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)'],
    },
};
require('../_shared/mobile').addMobileScenarios(test, H, MOBILE);

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
