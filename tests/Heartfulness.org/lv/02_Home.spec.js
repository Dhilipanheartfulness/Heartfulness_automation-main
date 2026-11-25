// HFN lv | Home page (Latvian): hero, "Jaunumi" panel (daily thought), why meditate, KLĀTIENĒ / ATTĀLINĀTI cards,
// Latvian events + video, Meet your trainers, Start meditating, Heartfulness Programmas cards, app badges, volunteer.
// lv has its own home page (verified 24-Nov-2026) - ids follow in-en 02_Home where the section matches.
// Daily content (the "Dienas citāts" thought) is read from the page - never hardcoded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/lv/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 02 Home page - all sections, CTAs, videos');

/** Smallest container around a heading that also contains `selector` (e.g. the section's play button). */
async function containerOf(page, heading, selector) {
    const id = heading.replace(/\W+/g, '-').toLowerCase();
    const found = await page.getByRole('heading', { name: heading }).first().evaluate((h, { id, selector }) => {
        let p = h;
        while (p && !p.querySelector(selector)) p = p.parentElement;
        if (p) p.setAttribute('data-qa-section', id);
        return !!p;
    }, { id, selector });
    expect(found, `container of "${heading}" with ${selector}`).toBe(true);
    return page.locator(`[data-qa-section="${id}"]`);
}

const SECTIONS = ['Sirds meditācija tavai ikdienai', 'Kāpēc cilvēki visā pasaulē praktizē Heartfulness meditāciju?',
    'Izmēģini Heartfulness meditāciju', 'Heartfulness pasākumi Latvijā',
    'Apgūsti Heartfulness meditācijas praksi.', 'Heartfulness Programmas', 'Vairāk kā 10 miljoni cilvēku uzticas mums. Izmēģini arī tu!'];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-LV-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        await H.loadLazyContent(page);
        for (const h of SECTIONS) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
    });

    test('HFN-LV-HOME-043 | The page has no "Component Not Found" placeholder heading [DEF-LV-HOME-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-HOME-1', 'lv home page shows a "Component Not Found" heading (h1) - a missing CMS component; the page has no real h1');
        await expect(page.getByText('Component Not Found', { exact: true })).toHaveCount(0);
    });

    test('HFN-LV-HOME-006 | Hero "IZMĒĢINĀT" opens the Individual Practice page (same tab)', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: /^izmēģināt$/i })), /\/lv\/heartfulness-practices\/?$/, { goBack: false });
    });

    test('HFN-LV-HOME-009 | Hero "Jaunumi" panel shows today\'s thought (Dienas citāts) with a link', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(page.getByText('Jaunumi', { exact: true }).first()).toBeVisible();
        await expect(page.getByText('Dienas citāts', { exact: true }).first()).toBeVisible();
        const thought = H.visible(page.locator('a[href*="/lv/one-beautiful-thought-archive"]'));
        expect((await thought.innerText()).trim().length, 'the daily thought has text').toBeGreaterThan(10);
    });

    test('HFN-LV-HOME-014 | Jaunumi > daily thought opens the One Beautiful Thought archive', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const link = H.visible(page.locator('a[href*="/lv/one-beautiful-thought-archive"]'));
        await H.verifySameTab(page, link, /\/lv\/one-beautiful-thought-archive\/?$/, { goBack: false });
    });

    test('HFN-LV-HOME-013 | "Kāpēc ... praktizē Heartfulness meditāciju?" lists the 5 benefits', async ({ page }) => {
        const sec = await containerOf(page, 'Kāpēc cilvēki visā pasaulē praktizē Heartfulness meditāciju?', 'li, p');
        for (const t of ['atslābināmies', 'samazinām trauksmes', 'radām pozitīvu', 'uzlabojam uzmanības', 'palielinām iekšējo']) {
            await expect(sec, t).toContainText(t);
        }
    });

    test('HFN-LV-HOME-010 | "Izmēģini Heartfulness meditāciju" shows the KLĀTIENĒ and ATTĀLINĀTI cards', async ({ page }) => {
        const sec = await containerOf(page, 'Izmēģini Heartfulness meditāciju', 'a[href$="/lv/meditate-online/"]');
        await expect(sec).toContainText(/KLĀTIENĒ/i);
        await expect(sec).toContainText(/ATTĀLINĀTI/i);
    });

    test('HFN-LV-HOME-011 | "KLĀTIENĒ" (in person) card opens Connect With Us', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('main a[href$="/lv/connect-with-us/"]')), /\/lv\/connect-with-us\/?$/, { goBack: false });
    });

    test('HFN-LV-HOME-012 | "ATTĀLINĀTI" (online) card opens Meditate online (Personal Trainer)', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('main a[href$="/lv/meditate-online/"]')), /\/lv\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-LV-HOME-044 | "Heartfulness pasākumi Latvijā" lists the Riga and Valmiera group meditations', async ({ page }) => {
        const sec = await containerOf(page, 'Heartfulness pasākumi Latvijā', 'a[href*="/lv/events"]');
        await expect(sec).toContainText(/Rīgā/);
        await expect(sec).toContainText(/Valmierā/);
    });

    test('HFN-LV-HOME-017 | "VISI PASĀKUMI" opens the Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^visi pasākumi$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/lv\/events\/?$/, { goBack: false });
    });

    test('HFN-LV-HOME-035 | "Heartfulness pasākumi Latvijā" video PLAYS and PAUSES', async ({ page }) => {
        test.setTimeout(180000); // media under parallel load
        const sec = await containerOf(page, 'Heartfulness pasākumi Latvijā', '[aria-label="Open video player"]');
        const btn = sec.getByRole('button', { name: 'Open video player' }).first();
        await H.scrollTo(btn);
        await btn.evaluate((el) => el.click()); // pulsing play circle
        await page.waitForTimeout(2000);
        const native = sec.locator('video').filter({ visible: true }).first();
        if (await native.count()) {
            const r = await H.expectVideoPlaysThenPauses(page, native);
            test.info().annotations.push({ type: 'video', description: `native video played ${r.played}s, paused by ${r.pausedBy}` });
        } else {
            const scope = (await sec.locator('iframe[src*="youtube"]').count()) ? sec : page;
            const src = await H.expectYouTubePlays(page, scope);
            test.info().annotations.push({ type: 'video', description: `YouTube ${src} played and paused` });
        }
        await page.keyboard.press('Escape');
    });

    test('HFN-LV-HOME-039 | "Meet your trainers" section is displayed with a trainer [DEF-LV-HOME-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-HOME-3', '"Meet your trainers" (trainer Dr. Shree Varma) is in the page but never displayed - the section renders with 0 height on desktop and mobile');
        await expect(page.getByRole('heading', { name: 'Meet your trainers', exact: true })).toBeVisible({ timeout: 10000 });
    });

    test('HFN-LV-HOME-019 | "SĀKT MEDITĀCIJU" opens the practices page (new tab)', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^sākt meditāciju$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/lv\/heartfulness-practices\/?$/);
    });

    test('HFN-LV-HOME-020 | Programmas: Heartfulness Yoga card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness Yoga' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-LV-HOME-021 | Programmas: Meditation Masterclass card opens a working Masterclass page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'Meditation Masterclass' }));
        const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
        expect(href).toMatch(/\/masterclass\/?$/);
        expect(await H.linkStatus(page.request, href), `${href} should load`).toBeLessThan(400);
    });

    test('HFN-LV-HOME-022 | Programmas: Heartfulness Learning Platform card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness Learning Platform' })), /learning\.heartfulness\.org/);
    });

    test('HFN-LV-HOME-023 | Programmas "Skatīt vairāk" opens the Initiatives page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'Skatīt vairāk', exact: true }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/lv\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-LV-HOME-024 | App store badges (Play Store / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('main a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect.poll(() => badges.count(), { message: 'app badges' }).toBeGreaterThanOrEqual(2);
        const n = await badges.count();
        for (let i = 0; i < n; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-LV-HOME-025 | "Volunteer at Heartfulness" section is displayed and "JOIN OUR TEAM" opens a working page [DEF-LV-HOME-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-HOME-2', '"Volunteer at Heartfulness" section is never displayed (0 height) and its "JOIN OUR TEAM" link goes to /lv/volunteer/, a 404 "Page Not Found"');
        const link = page.getByRole('link', { name: 'JOIN OUR TEAM' }).first();
        const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
        expect(await H.linkStatus(page.request, href), `${href} should load`).toBeLessThan(400);
        await expect(link).toBeVisible({ timeout: 10000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
