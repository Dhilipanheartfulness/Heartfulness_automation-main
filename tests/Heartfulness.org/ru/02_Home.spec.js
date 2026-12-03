// HFN ru | Home page: hero + "Новости" (news panel), "Зачем практиковать Heartfulness" video, explore cards,
// "Жемчужины мудрости" (posts), events video, start-meditating CTA, initiatives, app links, FAQ.
// Built from the in-en home suite (HFN-HOME-xxx -> HFN-RU-HOME-xxx), every text read from the live Russian page (25-Nov-2026).
// Not on ru: hero book carousel / dots / arrows, Guinness and WATCH NOW banners, the "Popular in Past" tab, the Heartfulness
// stories carousel, the "Meet your trainers" block and the Volunteer block - those scenarios are omitted.
// The news panel and events change all the time: they are read from the page, never hard-coded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ru/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 02 Home page - all sections, CTAs, videos, FAQ');

const S = {
    why: 'Зачем практиковать Heartfulness',
    discover: 'Откройте для себя медитацию Heartfulness',
    pearls: 'Жемчужины мудрости от гида Heartfulness Дааджи',
    events: 'События, которые помогают узнать больше о Heartfulness',
    start: 'Начните медитировать по методу Heartfulness',
    initiatives: 'Инициативы Heartfulness',
    more: 'Подробнее о Heartfulness',
};
const TRY = /^попробовать медитацию$/i; // "TRY MEDITATION" (hero + start-meditating CTA)

/** Smallest container around a heading that also contains `selector` (e.g. the section's play button). */
async function containerOf(page, heading, selector) {
    const id = heading.replace(/[^A-Za-zА-Яа-я0-9]+/g, '-').toLowerCase();
    const found = await page.getByRole('heading', { name: heading }).first().evaluate((h, { id, selector }) => {
        let p = h;
        while (p && !p.querySelector(selector)) p = p.parentElement;
        if (p) p.setAttribute('data-qa-section', id);
        return !!p;
    }, { id, selector });
    expect(found, `container of "${heading}" with ${selector}`).toBe(true);
    return page.locator(`[data-qa-section="${id}"]`);
}

/** The hero "Новости" (news) panel. */
const newsPanel = (page) => page.locator('h4', { hasText: 'Новости' }).first().locator('xpath=..');

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-RU-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        await expect(H.visible(page.getByRole('heading', { name: 'Внутренний баланс и ясность ума' }))).toBeVisible({ timeout: 20000 });
        await H.loadLazyContent(page);
        for (const h of [S.why, S.discover, S.pearls, S.start, S.initiatives, S.more]) {
            await expect(H.visible(page.getByRole('heading', { name: h })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
        // The events section is data-driven: it is only rendered while upcoming events exist.
        if (!(await page.getByRole('heading', { name: S.events }).count())) test.info().annotations.push({ type: 'note', description: 'Home: events section not shown (no upcoming events listed)' });
    });

    test('HFN-RU-HOME-006 | Hero "ПОПРОБОВАТЬ МЕДИТАЦИЮ" (TRY MEDITATION) opens the practices page', async ({ page }) => {
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: TRY })), /\/ru\/heartfulness-practices\/?$/);
    });

    test('HFN-RU-HOME-014 | Hero "Новости" (news) panel lists current items, each opening in a new tab', async ({ page }) => {
        const panel = newsPanel(page);
        await expect(panel).toBeVisible({ timeout: 20000 });
        const links = panel.locator('a[href]');
        const n = await links.count();
        expect(n, 'news items').toBeGreaterThan(0);
        for (let i = 0; i < n; i++) {
            const link = links.nth(i);
            const text = (await link.innerText()).trim();
            expect(text.length, `news item ${i + 1} has a title`).toBeGreaterThan(5);
            await expect(link).toHaveAttribute('target', '_blank');
            const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
            expect(await H.linkStatus(page.request, href), `news "${text.slice(0, 60)}" should load`).toBeLessThan(400);
            test.info().annotations.push({ type: 'link', description: `Новости: ${text.slice(0, 80)} -> ${href.slice(0, 120)}` });
        }
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        ['HFN-RU-HOME-010', 'Сердечные предположения', /\/ru\/heartful-suggestions\/?$/],
        ['HFN-RU-HOME-027', 'Становясь целостным', /\/ru\/becoming-whole\/?$/],
        ['HFN-RU-HOME-028', 'Молодежь — это будущее', /\/ru\/youth-are-future\/?$/],
    ];
    for (const [id, name, url] of STORY_CARDS) {
        test(`${id} | Жемчужины мудрости card "${name}" opens its ru post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { goBack: false });
            await expect(page.locator('main h1, main h2').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
        });
    }

    test(`HFN-RU-HOME-011 | "${S.discover}" online-trainer card opens the Personal Trainer page`, async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('main a[href$="/ru/meditate-online/"]')), /\/ru\/meditate-online\/?$/, { goBack: false });
    });

    test(`HFN-RU-HOME-012 | "${S.discover}" certified-trainer card opens Heartspots (ru)`, async ({ page }) => {
        const card = H.visible(page.locator('main a[href$="/ru/heartspots/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/ru\/heartspots\/?$/, { heading: 'Найдите сертифицированных тренеров или медитационный центр рядом', goBack: false });
    });

    // ---------------- Page videos ----------------
    const VIDEOS = [
        ['HFN-RU-HOME-013', S.why],
        ['HFN-RU-HOME-035', S.events],
    ];
    for (const [id, heading] of VIDEOS) {
        test(`${id} | "${heading}" video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            if (heading === S.events && !(await page.getByRole('heading', { name: heading }).count())) test.skip(true, 'events section not shown (no upcoming events)');
            const sec = await containerOf(page, heading, '[aria-label="Open video player"]');
            const btn = sec.getByRole('button', { name: 'Open video player' }).first();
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

    test('HFN-RU-HOME-017 | "Посмотреть все мероприятия" (See all events) opens the Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'Посмотреть все мероприятия' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/ru\/events\/?$/, { goBack: false });
    });

    test(`HFN-RU-HOME-019 | "${S.start}" ПОПРОБОВАТЬ МЕДИТАЦИЮ opens practices (new tab)`, async ({ page }) => {
        const link = page.getByRole('link', { name: TRY }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/ru\/heartfulness-practices\/?$/);
    });

    test('HFN-RU-HOME-020 | Инициативы: Йога Heartfulness card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Йога Heartfulness' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-RU-HOME-021 | Инициативы: Мастер-класс по медитации card -> ru masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Мастер-класс по медитации' })), /\/ru\/masterclass\/?$/);
    });

    test('HFN-RU-HOME-022 | Инициативы: Платформа обучения Heartfulness (Learning Platform) card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Платформа обучения Heartfulness' })), /learning\.heartfulness\.org/);
    });

    test('HFN-RU-HOME-023 | Инициативы "Посмотреть все" (See all) opens the Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Посмотреть все', exact: true })), /\/ru\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-RU-HOME-040 | "20 миллионов человек попробовали медитацию Heartfulness" banner is shown', async ({ page }) => {
        const h = H.visible(page.getByRole('heading', { name: /20 миллионов/ }));
        await H.scrollTo(h);
        await expect(h).toBeVisible();
    });

    test('HFN-RU-HOME-024 | Both app store badges (Play Store / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('main a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    const faqs = [
        'Что такое медитация Heartfulness? В чём её польза?',
        'Зачем и кому следует медитировать?',
        'Как следует медитировать?',
        'Предусмотрена ли какая-либо оплата для организаций или частных лиц за практику Heartfulness?',
        'Расскажите больше об организации. Кто представляет Heartfulness?',
    ];
    test(`HFN-RU-HOME-026 | "${S.more}" FAQ accordion: every question (5) expands and collapses`, async ({ page }) => {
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
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
