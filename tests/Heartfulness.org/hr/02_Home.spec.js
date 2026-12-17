// HFN hr | Home page: hero carousel, CTAs, stories, videos, events, trainers, initiatives, app links, volunteer, FAQ
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// hr home (verified 02-Dec-2026): hero (DOŽIVITE MEDITACIJU, same tab) + "Što je novo" panel (Članci -> daaji.org,
// Misao -> one-beautiful-thought archive, both same tab), Heartfulness stories carousel (6 videos - its H2 title is EMPTY,
// DEF-HR-HOME-3), Why practice Heartfulness video, 3 story cards, Pearls of wisdom, events video, Meet your trainers
// (Mara Batina, Jasna Zorić, Lucija Šorić), initiatives, app links, volunteer, FAQ.
// Not on hr (in-en only): "Popular in Past" tab, hero book slides (GET YOUR COPY), Guinness / WATCH NOW banners,
// hero arrows - those scenarios are omitted.
//npx playwright test tests/Heartfulness.org/hr/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 02 Home page - all sections, CTAs, videos, FAQ');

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

/** The "Volontirajte u Heartfulness" block, found by its own wrapper + carousel buttons (not by its title,
 *  which differs per language and is hidden on hr desktop - DEF-025). Works on every locale. */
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

// Meet your trainers carousel.
const TRAINERS = ['Mara Batina', 'Jasna Zorić', 'Lucija Šorić'];

// Heartfulness stories carousel: 6 people, each slide has its own video. Its H2 title is empty on hr (DEF-HR-HOME-3),
// so the section is found by its content: the innermost block holding Rohit Sharma's slide and the slide buttons.
const STORIES = ['Rohit Sharma', 'PV Sindhu', 'Kathleen Scarboro', 'Pullela Gopichand', 'Guy Shahar', 'Akshay Nagpal'];
const storiesSection = (page) => page.locator('section, div')
    .filter({ has: page.getByText('Rohit Sharma', { exact: true }) })
    .filter({ has: page.getByRole('button', { name: 'Go to slide 1', exact: true }) }).last();

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-HR-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        // The volunteer section is checked by its container here; its desktop title is HFN-HR-HOME-001b.
        for (const h of ['Zašto prakticirati Heartfulness', 'Istražite Heartfulness meditaciju',
            'Biseri mudrosti', 'Događaji koji pomažu saznati više o Heartfullnesu', 'Upoznajte svoje trenere',
            'Počnite meditirati putem srca.', 'Heartfulness inicijative', 'Više o Heartfulnessu']) {
            await expect(H.visible(page.getByRole('heading', { name: new RegExp(H.esc(h), 'i') })), `section "${h}"`).toBeAttached({ timeout: 30000 });
        }
        await volunteerSection(page);
        // The events section is data-driven: it is only rendered while upcoming events exist.
        const events = page.getByRole('heading', { name: /Events that help to know more/i });
        if (!(await events.count())) test.info().annotations.push({ type: 'note', description: 'Home: events section not shown (no upcoming events listed)' });
    });

    test('HFN-HR-HOME-001b | "Volunteer at Heartfulness" section shows its title on desktop', async ({ page }) => {
        const sec = await volunteerSection(page);
        await expect(H.visible(sec.getByRole('heading', { name: /Volontirajte u\s*Heartfulness/i })), 'visible "Volunteer at Heartfulness" title').toBeAttached({ timeout: 30000 });
    });

    test('HFN-HR-HOME-028 | Heartfulness stories carousel shows its section title [DEF-HR-HOME-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-HOME-3', 'The Heartfulness stories carousel (Rohit Sharma, PV Sindhu, Kathleen Scarboro, ... with their videos) has an EMPTY <h2> - no section title is shown (in-en: "Heartfulness stories") and screen readers announce an empty heading');
        const sec = storiesSection(page);
        await H.scrollTo(sec);
        // the title is the H2 next to the carousel: walk up from the carousel to the first block holding an H2
        const title = await sec.evaluate((el) => {
            let p = el;
            while (p && !p.querySelector('h2')) p = p.parentElement;
            return p ? p.querySelector('h2').textContent.trim() : null;
        });
        expect(title, 'stories section has an H2').not.toBeNull();
        expect(title, 'stories section title').not.toBe('');
    });

    // ---------------- Heartfulness stories: every video plays, then pauses ----------------
    STORIES.forEach((person, i) => {
        test(`HFN-HR-HOME-0${29 + i} | Heartfulness stories > ${person}: video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const stories = storiesSection(page);
            // The carousel auto-advances and a click before hydration is ignored: (re)select this person's
            // slide, open its player and start the video - repeated until THIS person's video is playing.
            let video;
            let movSrc = ''; // DEF-HR-HOME-4: some story videos are uncompressed ~52 MB .mov files
            await expect(async () => {
                await H.scrollTo(stories);
                await stories.getByRole('button', { name: `Go to slide ${i + 1}`, exact: true }).first().evaluate((el) => el.click());
                await page.waitForTimeout(1200);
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
                H.knownDefect(test, 'DEF-HR-HOME-4', `Heartfulness stories: ${person}'s video is an uncompressed ~52 MB .mov file (binary/octet-stream) - very slow to start, keeps buffering; the other story videos are 3-13 MB MP4s`);
                expect(movSrc, `${person}'s video should be a web video (MP4), not an uncompressed .mov`).not.toMatch(/\.mov(\?|$)/i);
            }
            const r = await H.expectVideoPlaysThenPauses(page, video);
            test.info().annotations.push({ type: 'video', description: `${person}: played ${r.played}s, paused by ${r.pausedBy}` });
        });
    });

    test('HFN-HR-HOME-002 | Hero carousel: pagination dots switch slides', async ({ page }) => {
        const dots = page.getByRole('button', { name: /^Go to slide \d+$/ });
        await expect(dots.nth(1), 'carousel pagination dots rendered').toBeAttached({ timeout: 20000 });
        const dot2 = H.visible(page.getByRole('button', { name: 'Go to slide 2' }));
        await dot2.click({ force: true });
        // The active bullet is rendered larger (scale-110); inactive bullets are not.
        await expect(dot2).toHaveClass(/scale-110/);
    });

    test('HFN-HR-HOME-006 | Hero "EXPERIENCE MEDITATION" opens practices page (same tab)', async ({ page }) => {
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: 'DOŽIVITE MEDITACIJU' }).first()), /\/hr\/heartfulness-practices\/?$/);
    });

    // The hero "What’s new" title is an <h4 role="button" aria-hidden="true"> (see DEF-HR-HOME-1). hr has no "Popular in Past" tab.
    const heroTab = (page, text) => page.locator('[role="button"]', { hasText: text }).filter({ visible: true }).first();

    test('HFN-HR-HOME-009 | Hero "What’s new" panel shows an Articles item and a Thought item, each a link', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(heroTab(page, 'Što je novo')).toBeVisible();
        for (const h of ['Članci', 'Misao']) {
            await expect(page.getByText(h, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
        await expect(H.visible(page.locator('a[href*="daaji.org"]'))).toBeVisible();
        await expect(H.visible(page.locator('a[href*="one-beautiful-thought-archive"]'))).toBeVisible();
    });

    test('HFN-HR-HOME-009b | "What’s new" (role="button") is keyboard-focusable [DEF-HR-HOME-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-HOME-1', 'The hero "What’s new" title is an <h4 role="button" aria-hidden="true"> without tabindex - announced as a button to nobody and not reachable with the keyboard');
        const tab = heroTab(page, 'Što je novo');
        await expect(tab).toBeVisible();
        expect(await tab.evaluate((el) => el.tabIndex)).toBeGreaterThanOrEqual(0);
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        // hr home shows three story cards
        ['HFN-HR-HOME-010', 'Postati cjelina', /\/hr\/becoming-whole\/?$/],
        ['HFN-HR-HOME-027', 'Mladi su budućnost', /\/hr\/youth-are-future\/?$/],
        ['HFN-HR-HOME-036', 'Heartfulness prijedlozi', /\/hr\/heartful-suggestions\/?$/],
    ];
    for (const [id, name, url, heading] of STORY_CARDS) {
        test(`${id} | Card "${name}" opens its hr post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { heading, goBack: false });
        });
    }

    test('HFN-HR-HOME-011 | "Meditate online with a trainer" card opens Personal Trainer page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('a[href$="/hr/meditate-online/"]')), /\/hr\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-HR-HOME-012 | "Learn the basics with a certified trainer" card opens Heartspots (hr)', async ({ page }) => {
        // href is the legacy /in/heartspots/ - the site redirects it to /hr/heartspots.
        const card = H.visible(page.locator('main a[href*="heartspots"]').filter({ has: page.locator('img') })); // hr card has no text label
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/hr\/heartspots\/?$/, { heading: 'Pronađite certificirane trenere i centar za meditaciju u svojoj blizini', goBack: false });
    });

    // ---------------- Other page videos ----------------
    const OTHER_VIDEOS = [
        ['HFN-HR-HOME-013', 'Zašto prakticirati Heartfulness'],
        ['HFN-HR-HOME-035', 'Događaji koji pomažu saznati više o Heartfullnesu'],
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

    // On hr both "Što je novo" links open in the SAME tab (verifyLink follows the link's own target).
    test('HFN-HR-HOME-014 | Hero panel (What’s new) > Thought links to the hr thought archive', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyLink(page, link, /\/hr\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-HR-HOME-014b | Hero panel (What’s new) > Thought link points to the live site, not staging [DEF-HR-HOME-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-HOME-2', 'The "Što je novo" (What\'s new) > Misao (Thought) link points to the STAGING server https://awsstaging.heartfulness.org/hr/one-beautiful-thought-archive/ instead of https://heartfulness.org/hr/one-beautiful-thought-archive/ - visitors leave the live site');
        const href = await H.visible(page.locator('a[href*="one-beautiful-thought-archive"]')).getAttribute('href');
        expect(new URL(href, H.BASE_URL).hostname, 'Thought link host').toBe('heartfulness.org');
    });

    test('HFN-HR-HOME-015 | Hero panel (What’s new) > Articles links to a daaji.org message (page loads)', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="daaji.org"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        const href = await link.getAttribute('href');
        const slug = new URL(href).pathname.split('/').filter(Boolean).pop() || '';
        const opened = await H.verifyLink(page, link, new RegExp('daaji\\.org.*' + H.esc(slug)));
        test.info().annotations.push({ type: 'link', description: `What's new article -> ${href}` });
        expect(await H.loadStatus(page.request, typeof opened === 'string' ? opened : href), 'article should load').toBeLessThan(400);
    });

    test('HFN-HR-HOME-017 | "Explore all events" opens Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'Istražite sva događanja' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/hr\/events\/?$/, { goBack: false });
    });

    test('HFN-HR-HOME-042 | "Volunteer at Heartfulness" carousel Next / Previous buttons change the slide', async ({ page }) => {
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
        test(`HFN-HR-HOME-0${39 + i} | Meet your trainers > click card brings "${trainer}" to the centre with details`, async ({ page }) => {
            const sec = sectionOf(page, 'Upoznajte svoje trenere');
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
            await expect(sec).toContainText(/godina|years/i); // role / experience details are displayed
        });
    });

    test('HFN-HR-HOME-019 | "Start meditating" EXPERIENCE MEDITATION opens practices (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'DOŽIVITE MEDITACIJU' }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/hr\/heartfulness-practices\/?$/);
    });

    test('HFN-HR-HOME-020 | Initiatives: Heartfulness Yoga card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness joga' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-HR-HOME-021 | Initiatives: Meditation Masterclass card -> hr masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Masterclass iz Heartfulnessa' })), /\/hr\/masterclass\/?$/);
    });

    test('HFN-HR-HOME-022 | Initiatives: Heartfulness Learning Platform card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Platforma za učenje o Heartfulnessu' })), /learning\.heartfulness\.org/);
    });

    test('HFN-HR-HOME-023 | Initiatives "Check all" opens Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Provjerite sve' })), /\/hr\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-HR-HOME-024 | All 4 app store badges (Play Store / App Store, both sections) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-HR-HOME-025 | "JOIN OUR TEAM" opens Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'PRIDRUŽITE SE NAŠEM TIMU' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/hr\/volunteer\/?$/, { heading: 'Želite li biti dio našeg tima?', goBack: false });
    });

    const faqs = [
        'Što je meditacija srca? Koje su njegove prednosti?',
        'Zašto i tko treba meditirati?',
        'Kako trebamo meditirati?',
        'Jesu li potrebne naknade ili donacije za učenje ili prakticiranje srčanosti?',
    ];
    test('HFN-HR-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
