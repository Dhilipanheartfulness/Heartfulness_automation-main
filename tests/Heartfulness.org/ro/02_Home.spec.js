// HFN ro | Home page: hero + "Noutăți" (news: article + thought of the day), Povești emoționante (stories, 6 videos), De ce să
// practici Heartfulness video, explore cards, Perle de înțelepciune (posts), events video, trainer, initiatives, app links,
// volunteer, FAQ. Built from the in-en home suite (HFN-HOME-xxx -> HFN-RO-HOME-xxx) via si: the ro home page has the in-en
// layout with Romanian texts (verified 27-Nov-2026). Not on ro: hero book carousel / dots / arrows, Guinness and WATCH NOW
// banners, the "Popular in Past" tab - those scenarios are omitted. News items change daily: read from the page.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ro/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 02 Home page - all sections, CTAs, videos, FAQ');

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
 *  which differs per language and is hidden on ro desktop - DEF-025). Works on every locale. */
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
const TRAINERS = ['Marion Marceau'];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-RO-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        // 'Why practice Heartfulness' was removed from the live home page (18-Nov-2026).
        // The volunteer section is checked by its container here; its desktop title is HFN-RO-HOME-001b (DEF-025).
        for (const h of ['Povești emoționante', 'Explorează meditația Heartfulness',
            'Perle de înțelepciune de la Daaji, ghidul Heartfulness', 'Fă cunoștință cu trainerii care te vor îndruma',
            'Începe să meditezi cu Heartfulness', 'Inițiative Heartfulness', 'Mai multe despre Heartfulness']) {
            await expect(H.visible(page.getByRole('heading', { name: new RegExp(H.esc(h), 'i') })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
        await volunteerSection(page);
        // The events section is data-driven: it is only rendered while upcoming events exist.
        const events = page.getByRole('heading', { name: /Evenimente care te ajută să descoperi/i });
        if (!(await events.count())) test.info().annotations.push({ type: 'note', description: 'Home: events section not shown (no upcoming events listed)' });
    });

    test('HFN-RO-HOME-001b | Volunteer section has only a Romanian title (no English "Volunteer At Heartfulness") [DEF-RO-HOM-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-HOM-1', 'Volunteer section: its mobile title is the untranslated English "Volunteer At Heartfulness" (the desktop title is "Voluntar la Heartfulness")');
        const sec = await volunteerSection(page);
        await expect(H.visible(sec.getByRole('heading', { name: /Voluntar la Heartfulness/i })), 'visible Romanian volunteer title').toBeAttached({ timeout: 10000 });
        // the mobile-only title (xs-show) is in the page for every viewport: check the page code, not just what desktop shows
        await expect(sec.locator('h1, h2, h3').filter({ hasText: /Volunteer At Heartfulness/i }), 'no half-translated (mobile) title').toHaveCount(0);
    });

    test('HFN-RO-HOME-006 | Hero "EXPERIMENTEAZĂ MEDITAȚIA" (EXPERIENCE MEDITATION) opens the practices page', async ({ page }) => {
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: /^experimentează meditația$/i })), /\/ro\/heartfulness-practices\/?$/);
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        ['HFN-RO-HOME-010', 'Heartful Suggestions', /\/ro\/heartful-suggestions\/?$/, null],
        ['HFN-RO-HOME-027', 'Devenind întreg', /\/ro\/becoming-whole\/?$/, null],
        ['HFN-RO-HOME-028', 'Tineretul este viitorul', /\/ro\/youth-are-future\/?$/, null],
    ];
    for (const [id, name, url, heading] of STORY_CARDS) {
        test(`${id} | Card "${name}" opens its ro post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { ...(heading ? { heading } : {}), goBack: false });
        });
    }

    test('HFN-RO-HOME-011 | "Explorează meditația Heartfulness" online-trainer card opens Personal Trainer page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('a[href$="/ro/meditate-online/"]')), /\/ro\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-RO-HOME-012 | "Explorează meditația Heartfulness" certified-trainer card opens Heartspots (ro)', async ({ page }) => {
        const card = H.visible(page.locator('main a[href$="/ro/heartspots/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/ro\/heartspots\/?$/, { heading: 'Găsește traineri Heartfulness sau un centru de meditație în apropiere', goBack: false });
    });

    // ---------------- Heartfulness stories: every video plays, then pauses ----------------
    STORIES.forEach((person, i) => {
        test(`HFN-RO-HOME-0${29 + i} | Osebne izpovedi (Heartfulness stories) > ${person}: video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const stories = sectionOf(page, 'Povești emoționante');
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
        ['HFN-RO-HOME-013', 'De ce să practici Heartfulness?'],
        ['HFN-RO-HOME-035', 'Evenimente care te ajută să descoperi Heartfulness'],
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

    test('HFN-RO-HOME-014 | Hero panel (Noutăți) > Gândul zilei (thought of the day) opens the archive', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="/ro/one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyLink(page, link, /\/ro\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-RO-HOME-014b | Hero panel (Noutăți): every news item has a title and its link loads (items change daily)', async ({ page }) => {
        const panel = page.locator('h4', { hasText: 'Noutăți' }).first().locator('xpath=..');
        await expect(panel).toBeVisible({ timeout: 20000 });
        const links = panel.locator('a[href]');
        const n = await links.count();
        expect(n, 'news items').toBeGreaterThan(0);
        for (let i = 0; i < n; i++) {
            const text = (await links.nth(i).innerText()).trim();
            const href = new URL(await links.nth(i).getAttribute('href'), H.BASE_URL).href;
            expect(text.length, `news item ${i + 1} has a title`).toBeGreaterThan(5);
            expect(await H.linkStatus(page.request, href), `news "${text.slice(0, 60)}" should load`).toBeLessThan(400);
            test.info().annotations.push({ type: 'link', description: `Noutăți: ${text.slice(0, 80)} -> ${href.slice(0, 120)}` });
            // daily content: a title/file mismatch (e.g. a dated message linking another message's PDF) is reported, not failed
            const date = text.match(/\b(20\d\d)\b/);
            const fileYear = href.match(/(20\d\d)/);
            if (date && fileYear && date[1] !== fileYear[1]) test.info().annotations.push({ type: 'warning', description: `Noutăți item "${text}" links a file of another year: ${href.split('?')[0]}` });
        }
    });

    test('HFN-RO-HOME-017 | "Vezi toate evenimentele" (See all events) opens the Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^vezi toate evenimentele$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/ro\/events\/?$/, { goBack: false });
    });

    test('HFN-RO-HOME-042 | Voluntar la Heartfulness (volunteer) carousel Next / Previous buttons change the slide', async ({ page }) => {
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

    // ---------------- Spoznajte trenerje Heartfulnessa (Meet your trainers): ro shows one trainer ----------------
    test('HFN-RO-HOME-039 | Fă cunoștință cu trainerii (Meet your trainers) shows a trainer with name and details', async ({ page }) => {
        const sec = sectionOf(page, 'Fă cunoștință cu trainerii care te vor îndruma');
        await H.scrollTo(sec);
        await expect(H.visible(sec.getByRole('heading', { name: TRAINERS[0], exact: true }))).toBeVisible();
        expect((await sec.innerText()).length, 'trainer details').toBeGreaterThan(80);
    });

    test('HFN-RO-HOME-019 | "Începe să meditezi cu Heartfulness" EXPERIMENTEAZĂ MEDITAȚIA opens practices (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: /^experimentează meditația$/i }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/ro\/heartfulness-practices\/?$/);
    });

    test('HFN-RO-HOME-020 | Inițiative: Yoga Heartfulness card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Yoga Heartfulness' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-RO-HOME-021 | Inițiative: Masterclass de meditație card -> ro masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Masterclass de meditație' })), /\/ro\/masterclass\/?$/);
    });

    test('HFN-RO-HOME-022 | Inițiative: Platforma de învățare Heartfulness (Learning Platform) card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Platforma de învățare Heartfulness' })), /learning\.heartfulness\.org/);
    });

    test('HFN-RO-HOME-023 | Inițiative "Vezi toate" (See all) opens the Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Vezi toate', exact: true })), /\/ro\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-RO-HOME-024 | Both app store badges (Play Store / App Store) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('main a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-RO-HOME-025 | "ALĂTURĂ-TE ECHIPEI NOASTRE" (JOIN OUR TEAM) opens the Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^alătură-te echipei noastre$/i }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/ro\/volunteer\/?$/, { heading: 'Vrei să faci parte din echipa noastră?', goBack: false });
    });

    const faqs = [
        'Ce este meditația Heartfulness? Care sunt beneficiile sale?',
        'De ce și cine ar trebui să mediteze?',
        'Cum ar trebui să medităm?',
        'Există vreo taxă sau donație necesară pentru a învăța sau practica Heartfulness?',
    ];
    test('HFN-RO-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
