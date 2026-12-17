// HFN global | Home page: hero carousel, CTAs, stories, videos, events, trainers, initiatives, app links, volunteer, FAQ
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/global/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN global | 02 Home page - all sections, CTAs, videos, FAQ');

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
 *  which differs per language and is hidden on global desktop - DEF-GLOBAL-025). Works on every locale. */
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
const TRAINERS = ['Veronique Nicolai', 'Irina Tashmetova', 'Dr. Shree Varma'];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-GLOBAL-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        // 'Why practice Heartfulness' was removed from the live home page (18-Nov-2026).
        // The volunteer section is checked by its container here; its desktop title is HFN-GLOBAL-HOME-001b (DEF-GLOBAL-025).
        for (const h of ['Heartfulness stories', 'Explore Heartfulness meditation',
            'Pearls of wisdom', 'Meet your trainers',
            'Start meditating in the Heartfulness way', 'Heartfulness initiatives', 'More about Heartfulness']) {
            await expect(H.visible(page.getByRole('heading', { name: new RegExp(H.esc(h), 'i') })), `section "${h}"`).toBeAttached({ timeout: 30000 });
        }
        await volunteerSection(page);
        // The events section is data-driven: it is only rendered while upcoming events exist.
        const events = page.getByRole('heading', { name: /Events that help to know more/i });
        if (!(await events.count())) test.info().annotations.push({ type: 'note', description: 'Home: events section not shown (no upcoming events listed)' });
    });

    test('HFN-GLOBAL-HOME-001b | "Volunteer at Heartfulness" section shows its title on desktop [DEF-GLOBAL-025]', async ({ page }) => {
        H.knownDefect(test, 'DEF-GLOBAL-025', 'Volunteer section title "Volunteer At Heartfulness" is mobile-only (xs-show); on desktop the section is titled "Heartfulness Meditation: Experience Inner Peace and Balance"');
        const sec = await volunteerSection(page);
        await expect(H.visible(sec.getByRole('heading', { name: /Volunteer at\s*Heartfulness/i })), 'visible "Volunteer at Heartfulness" title').toBeAttached({ timeout: 30000 });
    });

    test('HFN-GLOBAL-HOME-002 | Hero carousel: pagination dots switch slides', async ({ page }) => {
        const dots = page.getByRole('button', { name: /^Go to slide \d+$/ });
        await expect(dots.nth(1), 'carousel pagination dots rendered').toBeAttached({ timeout: 20000 });
        const dot2 = H.visible(page.getByRole('button', { name: 'Go to slide 2' }));
        await dot2.click({ force: true });
        // The active bullet is rendered larger (scale-110); inactive bullets are not.
        await expect(dot2).toHaveClass(/scale-110/);
    });

    const books = [
        ['HFN-GLOBAL-HOME-003', 'https://heartfulness.org/books/dharma'],
        ['HFN-GLOBAL-HOME-004', 'https://heartfulness.org/books/ashtavakra-mahagita'],
        ['HFN-GLOBAL-HOME-005', 'https://heartfulness.org/books/the-heart-of-jainism'],
    ];
    for (const [id, url] of books) {
        test(`${id} | Hero "GET YOUR COPY" -> ${url.split('/').pop()} (new tab)`, async ({ page }) => {
            const link = page.locator(`a[href="${url}"]`).filter({ hasText: 'GET YOUR COPY' }).first();
            // Bring the right slide into view by clicking dots until the CTA is visible.
            for (let i = 1; i <= 6 && !(await link.isVisible()); i++) {
                await H.visible(page.getByRole('button', { name: `Go to slide ${i}` })).click().catch(() => {});
                await page.waitForTimeout(600);
            }
            await H.verifyNewTab(page, link, H.urlRe(url));
        });
    }

    test('HFN-GLOBAL-HOME-006 | Hero "EXPERIENCE MEDITATION" opens practices page (new tab)', async ({ page }) => {
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: 'EXPERIENCE MEDITATION' })), /\/global\/heartfulness-practices\/?$/);
    });

    test('HFN-GLOBAL-HOME-007 | Guinness World Record banner links to guinnessworldrecords.com (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, H.visible(page.locator('a[href*="guinnessworldrecords.com"]')), /guinnessworldrecords\.com/);
    });

    test('HFN-GLOBAL-HOME-008 | "WATCH NOW" banner opens ur.life class (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'WATCH NOW' }).first();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /ur\.life\/class/);
    });

    // The hero "What’s new / Popular in Past" tabs are <div role="button"> elements (see DEF-GLOBAL-012).
    const heroTab = (page, text) => page.locator('[role="button"]', { hasText: text }).filter({ visible: true }).first();

    test('HFN-GLOBAL-HOME-009 | Hero "What’s new" / "Popular in Past" tabs switch the Events / Articles / Thought panel', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const tabNew = heroTab(page, 'What’s new');
        const tabPast = heroTab(page, 'Popular in Past');
        await expect(tabNew).toBeVisible();
        for (const h of ['Events', 'Articles', 'Thought']) {
            await expect(page.getByText(h, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
        const before = await page.locator('a[href*="uepreg"], a[href*="daaji.org/wisdom"], a[href*="one-beautiful-thought"]').filter({ visible: true }).evaluateAll((as) => as.map((x) => x.href).join('|'));
        await tabPast.click();
        await expect.poll(async () => page.locator('a[href*="uepreg"], a[href*="daaji.org"], a[href*="heartfulness.org"]').filter({ visible: true }).evaluateAll((as) => as.map((x) => x.href).join('|'))).not.toBe(before);
        await tabNew.click();
        await expect(tabNew).toBeVisible();
    });

    test('HFN-GLOBAL-HOME-009b | "What’s new" / "Popular in Past" tabs are keyboard-focusable [DEF-GLOBAL-012]', async ({ page }) => {
        H.knownDefect(test, 'DEF-GLOBAL-012', 'Hero tabs are <div role="button"> without tabindex - not reachable with the keyboard');
        const tab = heroTab(page, 'Popular in Past');
        await expect(tab).toBeVisible();
        expect(await tab.evaluate((el) => el.tabIndex)).toBeGreaterThanOrEqual(0);
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        ['HFN-GLOBAL-HOME-010', 'Heartful Suggestions', /\/global\/heartful-suggestions\/?$/, 'Heartful Suggestions'],
        ['HFN-GLOBAL-HOME-027', 'Becoming Whole', /\/global\/becoming-whole\/?$/, 'Becoming Whole'],
        ['HFN-GLOBAL-HOME-028', 'Youth are the Future', /\/global\/youth-are-future\/?$/, 'Youth are the Future'],
    ];
    for (const [id, name, url, heading] of STORY_CARDS) {
        test(`${id} | Card "${name}" opens its global post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { heading, goBack: false });
        });
    }

    test('HFN-GLOBAL-HOME-011 | "Meditate online with a trainer" card opens Personal Trainer page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('a[href$="/global/meditate-online/"]')), /\/global\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-GLOBAL-HOME-012 | "Learn the basics with a certified trainer" card opens Heartspots (global)', async ({ page }) => {
        // href is the legacy /in/heartspots/ - the site redirects it to /global/heartspots.
        const card = H.visible(page.getByRole('link', { name: /Learn the basics with a certified trainer/ }));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/global\/heartspots\/?$/, { heading: /Find Certified Trainers or Meditation Cent(re|er) nearby/, goBack: false });
    });

    // ---------------- Heartfulness stories: every video plays, then pauses ----------------
    STORIES.forEach((person, i) => {
        test(`HFN-GLOBAL-HOME-0${29 + i} | Heartfulness stories > ${person}: video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const stories = sectionOf(page, 'Heartfulness stories');
            // The carousel auto-advances and a click before hydration is ignored: (re)select this person's
            // slide, open its player and start the video - repeated until THIS person's video is playing.
            let video;
            let movSrc = ''; // DEF-GLOBAL-HOM-1: some story videos are uncompressed ~52 MB .mov files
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
                movSrc = await video.evaluate((v) => v.currentSrc || v.src || (v.querySelector('source') || {}).src || '');
                if (/\.mov(\?|$)/i.test(movSrc)) return; // known defect - do not wait for a video that cannot stream
                movSrc = '';
                await expect.poll(() => video.evaluate((v) => { if (v.paused) { v.muted = true; v.play().catch(() => {}); } return v.currentTime; }),
                    { timeout: 15000, message: `${person}'s video should start` }).toBeGreaterThan(0.3);
                expect(await inViewport(stories.getByText(person, { exact: true })), `${person}'s slide still on screen`).not.toBeNull();
            }, `${person}'s video should start`).toPass({ timeout: 120000 });
            if (movSrc) {
                H.knownDefect(test, 'DEF-GLOBAL-HOM-1', `Heartfulness stories: ${person}'s video is an uncompressed ~52 MB .mov file (binary/octet-stream) - very slow to start, keeps buffering; the other story videos are 3-13 MB MP4s`);
                expect(movSrc, `${person}'s video should be a web video (MP4), not an uncompressed .mov`).not.toMatch(/\.mov(\?|$)/i);
            }
            const r = await H.expectVideoPlaysThenPauses(page, video);
            test.info().annotations.push({ type: 'video', description: `${person}: played ${r.played}s, paused by ${r.pausedBy}` });
        });
    });

    // ---------------- Other page videos ----------------
    const OTHER_VIDEOS = [
        ['HFN-GLOBAL-HOME-013', 'Why practice Heartfulness'],
        ['HFN-GLOBAL-HOME-035', 'Events that help to know more about Heartfulness'],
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

    // ---------------- Hero panel: "Popular in Past" links ----------------
    /** Visible links of the hero "What's new / Popular in Past" panel. */
    async function heroPanelLinks(page) {
        const tab = heroTab(page, 'Popular in Past');
        return tab.evaluate((t) => {
            let p = t; for (let k = 0; k < 4; k++) p = p.parentElement;
            return [...p.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().width > 0)
                .map((a) => ({ text: a.innerText.trim().replace(/\s+/g, ' '), href: a.href }));
        });
    }
    const PAST_KINDS = ['Events', 'Articles', 'Thought'];
    PAST_KINDS.forEach((kind, i) => {
        test(`HFN-GLOBAL-HOME-0${36 + i} | Hero panel > Popular in Past > ${kind} link opens in a new tab (URL verified, tab closed)`, async ({ page }) => {
            await page.evaluate(() => window.scrollTo(0, 0));
            await heroTab(page, 'Popular in Past').click();
            await page.waitForTimeout(1000);
            const links = await heroPanelLinks(page);
            expect(links.length, 'Popular in Past should list Events, Articles and Thought links').toBeGreaterThanOrEqual(3);
            const { text, href } = links[i];
            const link = page.locator(`a[href="${href}"]`).filter({ visible: true }).first();
            // Same site and same page slug (some links redirect, e.g. daaji.org/glimpses/x -> /travel-diaries/x).
            const u = new URL(href);
            const slug = u.pathname.split('/').filter(Boolean).pop() || '';
            const expected = new RegExp(H.esc(u.hostname.replace(/^www\./, '')) + '.*' + H.esc(slug));
            const opened = await H.verifyNewTab(page, link, expected);
            expect(await H.loadStatus(page.request, opened), `${kind} page should load`).toBeLessThan(400);
            test.info().annotations.push({ type: 'link', description: `Popular in Past ${kind}: "${text}" -> ${opened}` });
        });
    });

    test('HFN-GLOBAL-HOME-014 | Hero panel (What’s new) > Thought links to archive (new tab)', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="/global/one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        // Since 16-Dec-2026 global opens the archive in the SAME tab (in-en: new tab) - accept either, note which.
        const target = await link.evaluate((el) => el.getAttribute('target') || '');
        test.info().annotations.push({ type: 'link', description: `Thought link opens in ${target === '_blank' ? 'a new tab' : 'the same tab'}` });
        await H.verifyLink(page, link, /\/global\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-GLOBAL-HOME-015 | Hero panel (What’s new) > Articles links to daaji.org (new tab)', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="daaji.org/wisdom/messages"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /daaji\.org\/wisdom\/messages/);
    });

    test('HFN-GLOBAL-HOME-016 | Hero panel (What’s new) > Events links to event registration (new tab)', async ({ page }) => {
        // The featured event changes (dynamic content): read the "Events" item of the What's new panel from the page.
        // It has linked to uepreg.heartfulness.org/event-detail?eid=... and, for celebrations, to /<locale>/celebrations.
        const href = await page.locator('a[target="_blank"]').evaluateAll((as) => {
            const a = as.find((el) => el.offsetParent && /^\s*Events\s*$/.test((el.parentElement.firstElementChild || {}).innerText || '')
                && el.parentElement.firstElementChild !== el);
            return a ? a.href : '';
        });
        expect(href, 'What\u2019s new should show an Events item with a link').toMatch(/^https:\/\/(uepreg\.)?heartfulness\.org\//);
        test.info().annotations.push({ type: 'link', description: `What's new Events -> ${href}` });
        const link = H.visible(page.locator(`a[href="${new URL(href).href}"], a[href="${new URL(href).pathname}"]`));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, new RegExp(H.esc(href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))));
    });

    test('HFN-GLOBAL-HOME-017 | "Explore all events" opens Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'Explore all events' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/global\/events\/?$/, { goBack: false });
    });

    test('HFN-GLOBAL-HOME-018 | Hero carousel ‹ › arrows move to the next / previous slide', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(500);
        // Current hero slide = the hero headline(s) fully on screen (DHARMA, Ashtavakra Mahagita, ...).
        const activeSlide = () => page.locator('h1, h2').evaluateAll((hs) => hs.filter((h) => {
            const r = h.getBoundingClientRect();
            return r.width > 0 && r.top >= 60 && r.bottom <= window.innerHeight * 0.75 && r.left >= 0 && r.right <= window.innerWidth;
        }).map((h) => h.innerText.trim()).join(' | '));
        // The hero arrows have no accessible name (observation): locate them by their position classes.
        const next = page.locator('button[class*="right-4"][class*="top-1/3"]').filter({ visible: true }).first();
        const prev = page.locator('button[class*="left-4"][class*="top-1/3"]').filter({ visible: true }).first();
        const start = await activeSlide();
        expect(start, 'a hero headline should be on screen').not.toBe('');
        await next.evaluate((el) => el.click());
        await expect.poll(activeSlide, { message: '› should show another hero slide', timeout: 8000 }).not.toBe(start);
        const moved = await activeSlide();
        await prev.evaluate((el) => el.click());
        await expect.poll(activeSlide, { message: '‹ should go back to the starting slide', timeout: 8000 }).toBe(start);
        test.info().annotations.push({ type: 'link', description: `hero: "${start}" -> › "${moved}" -> ‹ "${await activeSlide()}"` });
    });

    test('HFN-GLOBAL-HOME-042 | "Volunteer at Heartfulness" carousel Next / Previous buttons change the slide', async ({ page }) => {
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

    // ---------------- Meet your trainers: click each trainer card ----------------
    TRAINERS.forEach((trainer, i) => {
        test(`HFN-GLOBAL-HOME-0${39 + i} | Meet your trainers > click card brings "${trainer}" to the centre with details`, async ({ page }) => {
            const sec = sectionOf(page, 'Meet your trainers');
            await H.scrollTo(sec);
            const cards = sec.locator('[class*="cursor-pointer"]').filter({ has: page.locator('img') });
            await expect(cards).toHaveCount(3);
            const shown = sec.getByRole('heading', { name: trainer, exact: true });
            // clicking a side card rotates that trainer to the centre - click until this trainer is shown
            for (let k = 0; k < 4 && !(await shown.isVisible().catch(() => false)); k++) {
                await cards.first().click({ force: true });
                await page.waitForTimeout(900);
            }
            await expect(shown, `${trainer} should be shown after clicking the cards`).toBeVisible();
            await expect(sec).toContainText(/years/i); // role / experience details are displayed
        });
    });

    test('HFN-GLOBAL-HOME-019 | "Start meditating" EXPERIENCE MEDITATION opens practices (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'EXPERIENCE MEDITATION' }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/global\/heartfulness-practices\/?$/);
    });

    test('HFN-GLOBAL-HOME-020 | Initiatives: Heartfulness Yoga card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness Yoga' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-GLOBAL-HOME-021 | Initiatives: Meditation Masterclass card -> global masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Meditation Masterclass' })), /\/global\/masterclass\/?$/);
    });

    test('HFN-GLOBAL-HOME-022 | Initiatives: Heartfulness Learning Platform card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness Learning Platform' })), /learning\.heartfulness\.org/);
    });

    test('HFN-GLOBAL-HOME-023 | Initiatives "Check all" opens Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Check all' })), /\/global\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-GLOBAL-HOME-024 | All 4 app store badges (Play Store / App Store, both sections) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-GLOBAL-HOME-025 | "JOIN OUR TEAM" opens Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'JOIN OUR TEAM' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/global\/volunteer\/?$/, { heading: 'Want to be a part of our team?', goBack: false });
    });

    const faqs = [
        'What is Heartfulness meditation? What are its benefits?',
        'Why and who should meditate?',
        'How should we meditate?',
        'Is there any fees or donation required to learn or practice Heartfulness?',
    ];
    test('HFN-GLOBAL-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
