// HFN ua | Home page: hero + "Що нового" (What's new) panel, videos (Для чого практикувати Heartfulness, Діпак Чопра,
// Молитва за Україну), "З чого почати" (Where to start) cards, "Перлини мудрості" (Pearls of wisdom) posts, trainers, start-meditating
// CTA, Сердечні Ініціативи (initiatives), app link, Volunteer block, FAQ.
// Built from the in-en home suite (HFN-HOME-xxx -> HFN-UA-HOME-xxx), every text read from the live Ukrainian page (01-Dec-2026).
// Not on ua: hero book carousel / dots / arrows, Guinness and WATCH NOW banners, the "Popular in Past" tab, the events block and
// the Heartfulness stories carousel - those scenarios are omitted.
// The news panel changes all the time: its items are read from the page, never hard-coded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ua/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 02 Home page - all sections, CTAs, videos, FAQ');

const S = {
    hero: 'Привнесіть рівновагу до свого життя та ясність у свій розум', // Bring balance to your life and clarity to your mind
    why: 'Для чого практикувати Heartfulness', // Why practise Heartfulness
    chopra: 'Діпак Чопра', // Deepak Chopra (video)
    start: 'З чого почати', // Where to start
    prayer: 'Молитва за Україну', // Prayer for Ukraine (video)
    pearls: 'Перлини мудрості', // Pearls of wisdom
    trainers: 'Познайомтеся із своїми інструкторами', // Meet your trainers
    meditate: 'Почніть медитувати у спосіб Heartfulness', // Start meditating the Heartfulness way
    initiatives: 'Сердечні Ініціативи', // Heartful initiatives
    trusted: 'Нам довіряють понад 10 мільйонів людей.', // Trusted by more than 10 million people
    volunteer: 'Волонтер у Heartfulness', // Volunteer at Heartfulness
    more: 'Детальніше про Heartfulness', // More about Heartfulness (FAQ)
};

/** Smallest container around a heading that also contains `selector` (e.g. the section's play button). */
async function containerOf(page, heading, selector) {
    const id = heading.replace(/[^A-Za-z0-9Ѐ-ӿ]+/g, '-').toLowerCase();
    const found = await page.getByRole('heading', { name: heading }).first().evaluate((h, { id, selector }) => {
        let p = h;
        while (p && !p.querySelector(selector)) p = p.parentElement;
        if (p) p.setAttribute('data-qa-section', id);
        return !!p;
    }, { id, selector });
    expect(found, `container of "${heading}" with ${selector}`).toBe(true);
    return page.locator(`[data-qa-section="${id}"]`);
}

/** The hero "Що нового" (What's new) panel. */
const newsPanel = (page) => page.locator('h4', { hasText: 'Що нового' }).first().locator('xpath=..');

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-UA-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        await expect(H.visible(page.getByRole('heading', { name: S.hero }))).toBeVisible({ timeout: 20000 });
        await H.loadLazyContent(page);
        for (const h of [S.why, S.chopra, S.start, S.prayer, S.pearls, S.trainers, S.meditate, S.initiatives, S.trusted, S.volunteer, S.more]) {
            await expect(H.visible(page.getByRole('heading', { name: h })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
    });

    test('HFN-UA-HOME-006 | Hero "СПРОБУВАТИ МЕДИТАЦІЮ" (TRY MEDITATION) opens the practices page', async ({ page }) => {
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: /^спробувати медитацію$/i })), /\/ua\/heartfulness-practices\/?$/);
    });

    test('HFN-UA-HOME-014 | Hero "Що нового" (What\'s new) panel lists current items, each opening in a new tab', async ({ page }) => {
        const panel = newsPanel(page);
        await expect(panel).toBeVisible({ timeout: 20000 });
        await expect(panel.getByText('Статті', { exact: true })).toBeVisible(); // "Articles" tab
        const links = panel.locator('a[href]');
        // The items are read from the page (they change all the time); ua currently shows the panel with no items at all.
        for (let i = 0; i < 15 && !(await links.count()); i++) await page.waitForTimeout(1000); // items load client-side
        const n = await links.count();
        if (!n) H.knownDefect(test, 'DEF-UA-HOME-1', 'Home: the hero "Що нового" (What\'s new) panel shows only its "Статті" (Articles) tab and no items - the panel is empty');
        expect(n, 'news items').toBeGreaterThan(0);
        for (let i = 0; i < n; i++) {
            const link = links.nth(i);
            const text = (await link.innerText()).trim();
            expect(text.length, `news item ${i + 1} has a title`).toBeGreaterThan(5);
            await expect(link).toHaveAttribute('target', '_blank');
            const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
            expect(await H.linkStatus(page.request, href), `news "${text.slice(0, 60)}" should load`).toBeLessThan(400);
            test.info().annotations.push({ type: 'link', description: `Що нового: ${text.slice(0, 80)} -> ${href.slice(0, 120)}` });
        }
    });

    // ---------------- "З чого почати" (Where to start) cards ----------------
    const START_CARDS = [
        ['HFN-UA-HOME-011', 'Базові практики з супроводом', 'Guided basic practices', /\/ua\/heartfulness-practices\/?$/],
        ['HFN-UA-HOME-011b', 'Майстер-класи', 'Masterclasses', /\/ua\/masterclasses_ua\/?$/],
        ['HFN-UA-HOME-012', 'Інструктори в Україні', 'Trainers in Ukraine', /\/ua\/about-heartfulness-in-Ukraine\/?$/],
    ];
    for (const [id, name, en, url] of START_CARDS) {
        test(`${id} | "${S.start}" card "${name}" (${en}) opens its ua page`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { goBack: false });
            await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
        });
    }

    // ---------------- "Перлини мудрості" (Pearls of wisdom) post cards ----------------
    const STORY_CARDS = [
        ['HFN-UA-HOME-010', 'Сердечні припущення', /\/ua\/heartful-suggestions\/?$/],
        ['HFN-UA-HOME-027', 'Стати цілісним', /\/ua\/becoming-whole\/?$/],
        ['HFN-UA-HOME-028', 'Мистецтво вірного розуміння', /\/ua\/the-art-of-right-understanding\/?$/],
    ];
    for (const [id, name, url] of STORY_CARDS) {
        test(`${id} | "${S.pearls}" card "${name}" opens its ua post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { goBack: false });
            await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
        });
    }

    // ---------------- Page videos ----------------
    const VIDEOS = [
        ['HFN-UA-HOME-013', S.why],
        ['HFN-UA-HOME-013b', S.chopra],
        ['HFN-UA-HOME-035', S.prayer],
    ];
    for (const [id, heading] of VIDEOS) {
        test(`${id} | "${heading}" video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under load
            const sec = await containerOf(page, heading, '[aria-label="Open video player"]');
            const btn = sec.getByLabel('Open video player').first();
            await H.scrollTo(btn);
            await btn.evaluate((el) => el.click()); // pulsing play circle
            await page.waitForTimeout(2000);
            // The click opens a player: a native <video> in the section, otherwise a YouTube embed.
            const native = sec.locator('video').filter({ visible: true }).first();
            if (await native.count()) {
                const r = await H.expectVideoPlaysThenPauses(page, native);
                test.info().annotations.push({ type: 'video', description: `${heading}: native video played ${r.played}s, paused by ${r.pausedBy}` });
            } else {
                const scope = (await sec.locator('iframe[src*="youtube"]').count()) ? sec : page;
                const src = await H.expectYouTubePlays(page, scope); // plays (time advances), then pauses
                test.info().annotations.push({ type: 'video', description: `${heading}: YouTube ${src} played and paused` });
            }
            await page.keyboard.press('Escape');
        });
    }

    test(`HFN-UA-HOME-030 | "${S.trainers}" (Meet your trainers) shows a trainer and the carousel arrows`, async ({ page }) => {
        const h = H.visible(page.getByRole('heading', { name: S.trainers }));
        await H.scrollTo(h);
        await expect(h).toBeVisible();
        await expect(page.locator('main h3').filter({ visible: true }).first()).toBeVisible();
        for (const b of ['Previous slide', 'Next slide']) await expect(H.visible(page.getByRole('button', { name: b }))).toBeAttached();
    });

    test(`HFN-UA-HOME-019 | "${S.meditate}" СПРОБУВАТИ НА ВЛАСНОМУ ДОСВІДІ (TRY IT YOURSELF) opens practices (new tab)`, async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^спробувати на власному досвіді$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/ua\/heartfulness-practices\/?$/);
    });

    test('HFN-UA-HOME-021 | Ініціативи: "Сердечне Лідерство (укр)" (Heartful Leadership) card -> ua Kaushalam page', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Сердечне Лідерство (укр)' })), /\/ua\/kaushalam\/?$/);
    });

    test('HFN-UA-HOME-020 | Ініціативи: "Heartfulness йога (англ)" card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness йога (англ)' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-UA-HOME-022 | Ініціативи: "Навчальна платформа (англ)" (Learning Platform) card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Навчальна платформа (англ)' })), /learning\.heartfulness\.org/);
    });

    test('HFN-UA-HOME-023 | "БІЛЬШЕ ІНІЦІАТИВ (укр)" (More initiatives) opens the Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: /^більше ініціатив/i })), /\/ua\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test(`HFN-UA-HOME-040 | "${S.trusted}" banner and its app link (new tab)`, async ({ page }) => {
        const h = H.visible(page.getByRole('heading', { name: /10 мільйонів/ }));
        await H.scrollTo(h);
        await expect(h).toBeVisible();
        const app = page.locator('main a[href*="heartfulness.app.link"]').filter({ visible: true }).first();
        await app.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, app, /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
    });

    test(`HFN-UA-HOME-031 | "${S.volunteer}" ПРИЄДНУЙСЯ ДО НАШОЇ КОМАНДИ (JOIN OUR TEAM) opens the Volunteer page`, async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: /^приєднуйся до нашої команди$/i })), /\/ua\/volunteer\/?$/, { goBack: false });
    });

    const faqs = [
        'Що таке медитація Heartfulness? Які її переваги?',
        'Навіщо і кому слід медитувати?',
        'Як медитувати?',
    ];
    test(`HFN-UA-HOME-026 | "${S.more}" FAQ accordion: every question (${faqs.length}) expands and collapses`, async ({ page }) => {
        for (const q of faqs) {
            const btn = H.visible(page.getByRole('button', { name: q }));
            await btn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await expect(btn).toHaveAttribute('aria-expanded', 'false');
            await btn.click();
            await expect(btn).toHaveAttribute('aria-expanded', 'true');
            await btn.click();
            await expect(btn).toHaveAttribute('aria-expanded', 'false');
        }
    });

    test('HFN-UA-HOME-032 | "БІЛЬШЕ ЗАПИТАНЬ" (MORE QUESTIONS) opens the FAQ page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: /^більше запитань$/i })), /\/ua\/faq\/?$/, { goBack: false });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
