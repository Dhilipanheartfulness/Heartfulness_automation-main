// HFN si | Home page: hero + "Kaj je novega" (thought of the day), Osebne izpovedi (stories, 6 videos), Zakaj prakticirati
// video, explore cards, Daajievi biseri modrosti (posts), events video, trainer, initiatives, app links, volunteer, FAQ.
// Built from the in-en home suite (HFN-HOME-xxx -> HFN-SI-HOME-xxx): the si home page has the in-en layout with Slovenian
// texts (verified 24-Nov-2026). Not on si: hero book carousel / dots / arrows, Guinness and WATCH NOW banners, the
// "Popular in Past" tab and the Articles / Events entries of the hero panel - those scenarios are omitted.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/si/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN si | 02 Home page - all sections, CTAs, videos, FAQ');

/** The page section that contains the given H2 heading (innermost container). */
const sectionOf = (page, heading) => page.locator('section, div').filter({ has: page.getByRole('heading', { name: heading }) }).last();

/** Smallest container around a heading that also contains `selector` (e.g. the section's play button). */
async function containerOf(page, heading, selector) {
    const id = heading.replace(/\W+/g, '-').toLowerCase();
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

/** The "Volunteer at Heartfulness" block, found by its own wrapper + carousel buttons (not by its title,
 *  which differs per language and is hidden on si desktop - DEF-025). Works on every locale. */
async function volunteerSection(page) {
    const sec = page.locator('.volunteer_wrapper').filter({ has: page.getByRole('button', { name: 'Next slide' }) }).first();
    await expect(sec, 'Volunteer section (.volunteer_wrapper with carousel)').toBeAttached({ timeout: 20000 });
    return sec;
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

// Heartfulness stories carousel: 6 people, each slide has its own video.
const STORIES = ['Rohit Sharma', 'PV Sindhu', 'Kathleen Scarboro', 'Pullela Gopichand', 'Guy Shahar', 'Akshay Nagpal'];
// Meet your trainers carousel.
const TRAINERS = ['Branimir Voh'];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-SI-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        // 'Why practice Heartfulness' was removed from the live home page (18-Nov-2026).
        // The volunteer section is checked by its container here; its desktop title is HFN-SI-HOME-001b (DEF-025).
        for (const h of ['Osebne izpovedi', 'Spoznajte Heartfulness meditacijo',
            'Daajievi biseri modrosti', 'Spoznajte trenerje Heartfulnessa',
            'Pričnite z vadbo Heartfulnessa', 'Heartfulness pobude', 'Več o Heartfulnessu']) {
            await expect(H.visible(page.getByRole('heading', { name: new RegExp(H.esc(h), 'i') })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
        await volunteerSection(page);
        // The events section is data-driven: it is only rendered while upcoming events exist.
        const events = page.getByRole('heading', { name: /Dogodki, ki vam bodo pomagali/i });
        if (!(await events.count())) test.info().annotations.push({ type: 'note', description: 'Home: events section not shown (no upcoming events listed)' });
    });

    test('HFN-SI-HOME-001b | Volunteer section shows a Slovenian title (no half-English title) [DEF-SI-HOM-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SI-HOM-1', 'Volunteer section: its mobile title is half-translated "Prostovoljec At Heartfulness" ("Volunteer At ...") - should be "Prostovoljstvo pri Heartfulnessu"');
        const sec = await volunteerSection(page);
        await expect(H.visible(sec.getByRole('heading', { name: /Prostovoljstvo pri Heartfulnessu/i })), 'visible Slovenian volunteer title').toBeAttached({ timeout: 10000 });
        // the mobile-only title (xs-show) is in the page for every viewport: check the page code, not just what desktop shows
        await expect(sec.locator('h1, h2, h3').filter({ hasText: /Prostovoljec At Heartfulness/i }), 'no half-translated (mobile) title').toHaveCount(0);
    });

    test('HFN-SI-HOME-006 | Hero "Izkusite meditacijo" (EXPERIENCE MEDITATION) opens the practices page', async ({ page }) => {
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: /^izkusite meditacijo$/i })), /\/si\/heartfulness-practices\/?$/);
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        ['HFN-SI-HOME-010', 'Heartfulness sugestije', /\/si\/heartful-suggestions\/?$/, null],
        ['HFN-SI-HOME-027', 'Postanite celota', /\/si\/becoming-whole\/?$/, null],
        ['HFN-SI-HOME-028', 'Mladi so prihodnost', /\/si\/youth-are-future\/?$/, null],
    ];
    for (const [id, name, url, heading] of STORY_CARDS) {
        test(`${id} | Card "${name}" opens its si post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { ...(heading ? { heading } : {}), goBack: false });
        });
    }

    test('HFN-SI-HOME-011 | "Spoznajte Heartfulness meditacijo" online-trainer card opens Personal Trainer page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('a[href$="/si/meditate-online/"]')), /\/si\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-SI-HOME-012 | "Spoznajte Heartfulness meditacijo" certified-trainer card opens Heartspots (si)', async ({ page }) => {
        const card = H.visible(page.locator('main a[href$="/si/heartspots/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/si\/heartspots\/?$/, { heading: 'Poiščite certificirane trenerje in centre za meditacijo v vaši bližini', goBack: false });
    });

    // ---------------- Heartfulness stories: every video plays, then pauses ----------------
    STORIES.forEach((person, i) => {
        test(`HFN-SI-HOME-0${29 + i} | Osebne izpovedi (Heartfulness stories) > ${person}: video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const stories = sectionOf(page, 'Osebne izpovedi');
            // The carousel auto-advances and a click before hydration is ignored: (re)select this person's
            // slide, open its player and start the video - repeated until THIS person's video is playing.
            let video;
            await expect(async () => {
                await H.scrollTo(stories);
                await stories.getByRole('button', { name: `Go to slide ${i + 1}`, exact: true }).first().evaluate((el) => el.click());
                await page.waitForTimeout(1200);
                // the slide now on screen must be this person's
                const name = await inViewport(stories.getByText(person, { exact: true }));
                expect(name, `${person}'s slide should be on screen`).not.toBeNull();
                const play = await inViewport(stories.getByRole('button', { name: 'Open video player' }));
                if (play) await play.evaluate((el) => el.click());
                video = await inViewport(stories.locator('video'));
                expect(video, `${person}'s video element`).not.toBeNull();
                await expect.poll(() => video.evaluate((v) => { if (v.paused) { v.muted = true; v.play().catch(() => {}); } return v.currentTime; }),
                    { timeout: 15000, message: `${person}'s video should start` }).toBeGreaterThan(0.3);
                expect(await inViewport(stories.getByText(person, { exact: true })), `${person}'s slide still on screen`).not.toBeNull();
            }, `${person}'s video should start`).toPass({ timeout: 120000 });
            const r = await H.expectVideoPlaysThenPauses(page, video);
            test.info().annotations.push({ type: 'video', description: `${person}: played ${r.played}s, paused by ${r.pausedBy}` });
        });
    });

    // ---------------- Other page videos ----------------
    const OTHER_VIDEOS = [
        ['HFN-SI-HOME-013', 'Zakaj prakticirati Heartfulness'],
        ['HFN-SI-HOME-035', 'Dogodki, ki vam bodo pomagali izvedeti več o Heartfulnessu'],
    ];
    for (const [id, heading] of OTHER_VIDEOS) {
        test(`${id} | "${heading}" video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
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

    test('HFN-SI-HOME-014 | Hero panel (Kaj je novega) > Misli dneva (thought of the day) opens the archive', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="/si/one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyLink(page, link, /\/si\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-SI-HOME-017 | "Preglej dogodke" (Explore all events) opens the Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^preglej dogodke$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/si\/events\/?$/, { goBack: false });
    });

    test('HFN-SI-HOME-042 | Prostovoljstvo pri Heartfulnessu (volunteer) carousel Next / Previous buttons change the slide', async ({ page }) => {
        const sec = await volunteerSection(page);
        const next = sec.getByRole('button', { name: 'Next slide' }).first();
        const prev = sec.getByRole('button', { name: 'Previous slide' }).first();
        await H.scrollTo(next);
        // what is on screen in the carousel (image sources inside the viewport)
        const onScreen = () => sec.locator('img').evaluateAll((imgs) => imgs.filter((i) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }).map((i) => i.currentSrc || i.src).join('|'));
        const start = await onScreen();
        await next.click({ force: true });
        await expect.poll(onScreen, { message: 'Next should show a different slide' }).not.toBe(start);
        await prev.click({ force: true });
        await expect.poll(onScreen, { message: 'Previous should return to the first slide' }).toBe(start);
    });

    // ---------------- Spoznajte trenerje Heartfulnessa (Meet your trainers): si shows one trainer ----------------
    test('HFN-SI-HOME-039 | Spoznajte trenerje Heartfulnessa (Meet your trainers) shows a trainer with name and details', async ({ page }) => {
        const sec = sectionOf(page, 'Spoznajte trenerje Heartfulnessa');
        await H.scrollTo(sec);
        await expect(H.visible(sec.getByRole('heading', { name: TRAINERS[0], exact: true }))).toBeVisible();
        expect((await sec.innerText()).length, 'trainer details').toBeGreaterThan(80);
    });

    test('HFN-SI-HOME-019 | "Pričnite z vadbo Heartfulnessa" Izkusite meditacijo opens practices (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: /^izkusite meditacijo$/i }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/si\/heartfulness-practices\/?$/);
    });

    test('HFN-SI-HOME-020 | Pobude: Heartfulness joga card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness joga' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-SI-HOME-021 | Pobude: Masterclass tečaji card -> si masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Masterclass tečaji' })), /\/si\/masterclass\/?$/);
    });

    test('HFN-SI-HOME-022 | Pobude: Heartfulness učni center (Learning Platform) card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness učni center' })), /learning\.heartfulness\.org/);
    });

    test('HFN-SI-HOME-023 | Pobude "Preglejte vse" (Check all) opens the Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Preglejte vse' })), /\/si\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-SI-HOME-024 | Both app store badges (Play Store / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('main a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-SI-HOME-025 | "Pridruži se naši ekipi" (JOIN OUR TEAM) opens the Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^pridruži se naši ekipi$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/si\/volunteer\/?$/, { heading: 'Želite biti del naše ekipe?', goBack: false });
    });

    const faqs = [
        'Kaj je Heartfulness meditacija in kako nam koristi?',
        'Zakaj meditirati in kdo lahko meditira?',
        'Kako meditirati?',
        'Koliko stane vadba Heartfulnessa?',
    ];
    test('HFN-SI-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
