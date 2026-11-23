// HFN jp | Home page: hero + CTA, "最新の搭載" (What's new) panel, explore cards, events video, initiatives, app links,
// volunteer, FAQ. Mirrors tests/Heartfulness.org/in-en/02_Home.spec.js (HFN-HOME-xxx -> HFN-JP-HOME-xxx).
// Not on the jp home page (verified 20-Nov-2026), so not mirrored: the Heartfulness stories carousel (in-en HOME-029..034),
// the "Why practice Heartfulness" video (HOME-013), "Meet your trainers" (HOME-039..041) and the "millions trust us"
// app section (jp has 2 app badges, in-en 4).
// Featured posts are read from the page (they change). ONE suite for this screen: scenarios run as steps of one flow.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN jp | 02 Home page - all sections, CTAs, videos, FAQ');

/** The page section that contains the given heading (innermost container). */
const sectionOf = (page, heading) => page.locator('section, div').filter({ has: page.getByRole('heading', { name: heading }) }).last();

/** Smallest container around a heading that also contains `selector` (e.g. the section's play button).
 *  `id` names the container (Hindi headings cannot be turned into an ASCII id). */
async function containerOf(page, heading, selector, id) {
    const found = await page.getByRole('heading', { name: heading }).first().evaluate((h, { id, selector }) => {
        // selector may be a CSS selector or "text=<button text>" (buttons named by hidden text, not aria-label)
        const has = (el) => (selector.startsWith('text=')
            ? [...el.querySelectorAll('button')].some((b) => b.textContent.trim() === selector.slice(5) || b.getAttribute('aria-label') === selector.slice(5))
            : !!el.querySelector(selector));
        let p = h;
        while (p && !has(p)) p = p.parentElement;
        if (p) p.setAttribute('data-qa-section', id);
        return !!p;
    }, { id, selector });
    expect(found, `container of "${heading}" with ${selector}`).toBe(true);
    return page.locator(`[data-qa-section="${id}"]`);
}

/** The Heartfulness stories carousel. Its heading is empty on jp (DEF-JP-HOM-1), so it is located from its
 *  pagination: the smallest container of the "Go to slide 1" dot that holds all 6 story players. */
async function storiesSection(page) {
    const found = await page.getByRole('button', { name: 'Go to slide 1', exact: true }).first().evaluate((dot) => {
        let p = dot;
        while (p && p.querySelectorAll('[aria-label="Open video player"]').length < 6) p = p.parentElement;
        if (p) p.setAttribute('data-qa-section', 'stories');
        return !!p;
    });
    expect(found, 'Heartfulness stories carousel').toBe(true);
    return page.locator('[data-qa-section="stories"]');
}

/** Elements of a locator that are currently inside the viewport horizontally (carousels keep off-screen slides). */
async function inViewport(locator) {
    const n = await locator.count();
    for (let i = 0; i < n; i++) {
        const onScreen = await locator.nth(i).evaluate((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left >= -5 && r.right <= window.innerWidth + 5; });
        if (onScreen) return locator.nth(i);
    }
    return null;
}

// Heartfulness stories carousel: 6 people (Rohit Sharma, PV Sindhu, Kathleen Scarboro, Pullela Gopichand, Guy Shahar, Akshay Nagpal).
const EXPERIENCE = '瞑想を体験する'; // in-en "EXPERIENCE MEDITATION"
const HEADINGS = {
    balance: '生活にバランスを取り、心に明確さをもたらす',                    // Bring balance to your life ...
    explore: 'Heartfulness瞑想を 体験',                                          // Explore Heartfulness meditation
    pearls: '知恵の真珠',                                                        // Pearls of wisdom
    about: 'Heartfulnessについて',                                               // About Heartfulness (FAQ)
    events: 'Heartfulnessについてもっと知るためのイベント',                       // Events that help to know more
    start: 'Heartfulness 瞑想を始めよう。',                                       // Start meditating in the Heartfulness way
    initiatives: 'Heartfulness 活動',                                             // Heartfulness initiatives
};
// The volunteer carousel ("Volunteer At Heartfulness" / "ボランティア活動 Heartfulness") is hidden on jp - in-en HOME-042 not mirrored.
const VOLUNTEER_HEADING = 'Heartfulnessスで ボランティアをする'; // as written on the site (DEF-JP-HOM-2: typo "スで")

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-JP-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        await H.waitForHydration(page); // busy PC: the page can still be rendering
        await H.loadLazyContent(page);
        for (const h of Object.values(HEADINGS)) {
            const heading = page.getByRole('heading', { name: new RegExp(H.esc(h).replace(/ /g, '\\s*')) });
            await expect(heading.first(), `section "${h}"`).toBeAttached({ timeout: 45000 });
            // shown once rendered: scroll to it (lazy / animated sections) and wait
            await expect(async () => {
                await heading.first().scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
                await expect(H.visible(heading)).toBeAttached({ timeout: 5000 });
            }, `section "${h}" should be shown`).toPass({ timeout: 45000 });
        }
    });

    test(`HFN-JP-HOME-006 | Hero "${EXPERIENCE}" (EXPERIENCE MEDITATION) opens practices page`, async ({ page }) => {
        // in-en opens it in a new tab; on jp the hero CTA is target=_self - verifyLink handles both.
        await page.evaluate(() => window.scrollTo(0, 0));
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: EXPERIENCE })), /\/jp\/heartfulness-practices\/?$/);
    });

    test('HFN-JP-HOME-009 | Hero "最新の搭載" (What’s new) panel shows the thought entry [DEF-JP-HOM-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-HOM-3', 'The hero "最新の搭載" (What’s new) panel is empty on jp: only its heading is shown - no One Beautiful Thought entry / link (every other locale shows the thought of the day)');
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(page.getByText('最新の搭載', { exact: true }).filter({ visible: true }).first()).toBeVisible();
        await expect(H.visible(page.locator('a[href*="/jp/one-beautiful-thought-archive"]'))).toBeVisible();
    });

    // ---------------- Explore meditation: featured post cards ----------------
    // The posts featured here change over time (festival greetings, articles), so the cards are read from the page:
    // every jp post card of the section must open its own jp page.
    ['HFN-JP-HOME-010', 'HFN-JP-HOME-027', 'HFN-JP-HOME-028'].forEach((id, n) => {
        test(`${id} | Featured post #${n + 1} opens its jp post (read from the page)`, async ({ page }) => {
            const sec = page.locator('main');
            // post cards = links with a title to a jp page other than the fixed site pages
            const posts = sec.locator('a[href*="/jp/"]').filter({ hasText: /\S/ })
                .filter({ hasNot: page.locator('[href$="/meditate-online/"], [href$="/heartspots/"]') });
            const hrefs = [...new Set(await posts.evaluateAll((as) => as
                .filter((a) => !/\/(meditate-online|heartspots|heartfulness-practices|one-beautiful-thought-archive|events|masterclass|heartfulness-initiatives|volunteer|donations|terms|privacy-cookie-policy-het|connect-with-us|about-heartfulness)\/?$/.test(a.getAttribute('href')))
                .map((a) => a.getAttribute('href'))))];
            test.info().annotations.push({ type: 'link', description: `featured posts: ${hrefs.join(' | ')}` });
            if (n >= hrefs.length) { test.info().annotations.push({ type: 'warning', description: `only ${hrefs.length} featured posts today` }); return; }
            const link = H.visible(sec.locator(`a[href="${hrefs[n]}"]`).filter({ hasText: /\S/ }));
            await H.scrollTo(link);
            const url = new URL(hrefs[n], H.BASE_URL).href.replace(/\/$/, ''); // percent-encoded, like page.url()
            await H.verifySameTab(page, link, new RegExp('^' + H.esc(url) + '\/?$'), { goBack: false });
            await expect(page.locator('main h1, main h2').filter({ visible: true }).first(), 'post page heading').toBeVisible({ timeout: 30000 });
        });
    });

    test('HFN-JP-HOME-011 | "Meditate online with a trainer" card opens Personal Trainer page', async ({ page }) => {
        const sec = await containerOf(page, HEADINGS.explore, 'a[href$="/jp/meditate-online/"]', 'explore');
        const card = H.visible(sec.locator('a[href$="/jp/meditate-online/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/jp\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-JP-HOME-012 | "Learn the basics with a certified trainer" card opens Heartspots (jp)', async ({ page }) => {
        const sec = await containerOf(page, HEADINGS.explore, 'a[href$="/jp/heartspots/"]', 'explore');
        const card = H.visible(sec.locator('a[href$="/jp/heartspots/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/jp\/heartspots\/?$/, { heading: '近くの認定トレーナーや瞑想センターを探す', goBack: false });
    });

    // ---------------- Other page videos ----------------
    const OTHER_VIDEOS = [
        ['HFN-JP-HOME-035', HEADINGS.events, 'events'],
    ];
    for (const [id, heading, key] of OTHER_VIDEOS) {
        test(`${id} | "${heading}" video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const sec = await containerOf(page, heading, '[aria-label="Open video player"]', key);
            const btn = sec.getByRole('button', { name: 'Open video player' }).first();
            await H.scrollTo(btn);
            // pulsing play circle - re-click until a player opens (the button only reacts once the page has hydrated)
            const player = sec.locator('video, iframe[src*="youtube"]');
            await expect(async () => {
                if (!(await player.count())) await btn.evaluate((el) => el.click());
                await expect(player.first()).toBeAttached({ timeout: 2500 });
            }).toPass({ timeout: 30000 });
            if (await sec.locator('iframe[src*="youtube"]').count()) {
                // wait until the YouTube embed is initialised so the Play click is not lost
                await sec.locator('iframe[src*="youtube"]').first().contentFrame().locator('video').first().waitFor({ state: 'attached', timeout: 30000 });
            }
            await page.waitForTimeout(1500);
            // The click opens a player: a native <video> in the section, otherwise a YouTube embed.
            const native = sec.locator('video').filter({ visible: true }).first();
            if (await native.count()) {
                const r = await H.expectVideoPlaysThenPauses(page, native);
                test.info().annotations.push({ type: 'video', description: `${key}: native video played ${r.played}s, paused by ${r.pausedBy}` });
            } else {
                const scope = (await sec.locator('iframe[src*="youtube"]').count()) ? sec : page;
                const src = await H.expectYouTubePlays(page, scope); // plays (time advances), then pauses
                test.info().annotations.push({ type: 'video', description: `${key}: YouTube ${src} played and paused` });
            }
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-JP-HOME-014 | Hero panel (最新の搭載) > Thought links to the One Beautiful Thought archive [DEF-JP-HOM-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-HOM-3', 'The hero "最新の搭載" (What’s new) panel is empty on jp: only its heading is shown - no One Beautiful Thought entry / link (every other locale shows the thought of the day)');
        // in-en opens it in a new tab; on jp the link is target=_self - verifyLink handles both.
        const link = H.visible(page.locator('a[href*="/jp/one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyLink(page, link, /\/jp\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-JP-HOME-017 | "全イベントを表示" (Explore all events) opens Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: '全イベントを表示' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/jp\/events\/?$/, { heading: 'イベント', goBack: false }); // Events page heading
    });

    test('HFN-JP-HOME-044 | Volunteer call-to-action heading is spelled correctly [DEF-JP-HOM-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-JP-HOM-2', 'Home volunteer heading reads "Heartfulnessスで ボランティアをする" - the stray "ス" makes it "Heartfulness-su de"; it should read "Heartfulnessで ボランティアをする"');
        await expect(page.getByRole('heading', { name: VOLUNTEER_HEADING })).toHaveCount(0);
    });

    test(`HFN-JP-HOME-019 | "Start meditating" ${EXPERIENCE} opens practices (new tab)`, async ({ page }) => {
        const sec = await containerOf(page, HEADINGS.start, 'a[href$="/jp/heartfulness-practices/"]', 'start');
        const link = sec.getByRole('link', { name: EXPERIENCE }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/jp\/heartfulness-practices\/?$/);
    });

    test('HFN-JP-HOME-020 | Initiatives: Heartfulness ヨガ(英語) (Heartfulness Yoga) card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness ヨガ(英語)' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-JP-HOME-021 | Initiatives: 瞑想マスタークラス(英語) (Meditation Masterclass) card -> jp masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: '瞑想マスタークラス(英語)' })), /\/jp\/masterclass\/?$/);
    });

    test('HFN-JP-HOME-022 | Initiatives: Heartfulness ラーニング プラットフォーム(英語) (Learning Platform) card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness ラーニング プラットフォーム(英語)' })), /learning\.heartfulness\.org/);
    });

    test('HFN-JP-HOME-023 | Initiatives "Check all" opens Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Check all' })), /\/jp\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-JP-HOME-024 | Both app store badges (Play Store / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-JP-HOME-025 | "私たちのチームに参加する" (JOIN OUR TEAM) opens Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: '私たちのチームに参加する' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/jp\/volunteer\/?$/, { heading: '私たちのチームの一員になりませんか？', goBack: false });
    });

    const faqs = [
        'Heartfulness瞑想とは何か？',                                             // What is Heartfulness meditation?
        'なぜ、そして誰が瞑想をすべきなのか？',                                     // Why and who should meditate?
        'どのように瞑想すべきか？',                                                 // How should we meditate?
        'Heartfulness瞑想を学び、実践するために、料金や寄付は必要ですか？',         // Is there any fees ...
    ];
    test('HFN-JP-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
