// HFN in-mr | Home page: hero + CTA, "नवीन काय आहे" panel, stories, videos, events, trainers, initiatives, app links, volunteer, FAQ
// Mirrors tests/Heartfulness.org/in-en/02_Home.spec.js (same scenarios, IDs HFN-HOME-xxx -> HFN-MR-HOME-xxx).
// The in-mr home has a single static hero (no book carousel, no Guinness / WATCH NOW banners, no ‹ › arrows) and the
// "नवीन काय आहे" panel only has a Thought entry (no "Popular in Past" tab, no Events / Articles links) - those in-en
// scenarios (HOME-002..005, 007, 008, 009b, 015, 016, 018, 036..038) have no counterpart and are not included.
// Extra in-mr check: 001b (empty stories heading).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/in-mr/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-mr | 02 Home page - all sections, CTAs, videos, FAQ');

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

/** The Heartfulness stories carousel. Its heading is empty on in-mr (DEF-MR-HOM-1), so it is located from its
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
const STORIES = ['रोहित शर्मा', 'पीव्ही सिंधू', 'कॅथलीन स्कारबोरो', 'पुलेला गोपीचंद', 'गाय शहर', 'अक्षय नागपाल'];
// Meet your trainers carousel (Veronique Nicolai, Irina Tashmetova, Dr. Shree Varma).
const TRAINERS = ['वेरोनिक निकोलाई', 'इरिना ताश्मेटोवा', 'डॉ .श्री वर्मा'];

const EXPERIENCE = 'ध्यानाचा अनुभव घ्या'; // in-en "EXPERIENCE MEDITATION"
const HEADINGS = {
    why: 'हार्टफुलनेसचा सराव का करावा',                                   // Why practice Heartfulness
    explore: 'हार्टफुलनेस ध्यानाचा शोध घ्या',                                               // Explore Heartfulness meditation
    pearls: 'हार्टफुलनेसचे वैश्विक मार्गदर्शक दाजींच्या द्वारे लिखित ज्ञानाचे मोती',                  // Pearls of wisdom
    events: 'हार्टफुलनेसबद्दल अधिक जाणून घेण्यास मदत करणारे कार्यक्रम',       // Events that help to know more
    trainers: 'तुमच्या प्रशिक्षकांना भेटा',                                                   // Meet your trainers
    start: 'हार्टफुलनेस पद्धतीने ध्यान करण्यास सुरुवात करा.',                                             // Start meditating in the Heartfulness way
    initiatives: 'हार्टफुलनेस उपक्रम',                                                             // Heartfulness initiatives
    volunteer: 'हार्टफुलनेसमधील स्वयंसेवक',                                                       // Volunteer at Heartfulness
    more: 'हार्टफुलनेसबद्दल अधिक माहिती',                                                  // More about Heartfulness
};

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-MR-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        await H.waitForHydration(page); // busy PC: the page can still be rendering
        await H.loadLazyContent(page);
        for (const h of ['तुमच्या जीवनात संतुलन आणि मनात स्पष्टता आणा', ...Object.values(HEADINGS)]) {
            const heading = page.getByRole('heading', { name: new RegExp(H.esc(h).replace(/ /g, '\\s*')) });
            await expect(heading.first(), `section "${h}"`).toBeAttached({ timeout: 45000 });
            // shown once rendered: scroll to it (lazy / animated sections) and wait
            await expect(async () => {
                await heading.first().scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
                await expect(H.visible(heading)).toBeAttached({ timeout: 5000 });
            }, `section "${h}" should be shown`).toPass({ timeout: 45000 });
        }
    });

    test('HFN-MR-HOME-001b | "Heartfulness stories" section has a heading [DEF-MR-HOM-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-HOM-1', 'Heartfulness stories section heading (<h2>) is empty on in-mr - in-en shows "Heartfulness stories"');
        const stories = await storiesSection(page);
        const text = await stories.locator('h2').first().evaluate((h) => h.textContent.trim()).catch(() => '');
        expect(text, 'stories section heading text').not.toBe('');
    });

    test(`HFN-MR-HOME-006 | Hero "${EXPERIENCE}" (EXPERIENCE MEDITATION) opens practices page`, async ({ page }) => {
        // in-en opens it in a new tab; on in-mr the hero CTA is target=_self - verifyLink handles both.
        await page.evaluate(() => window.scrollTo(0, 0));
        await H.verifyOpens(page, H.visible(page.getByRole('link', { name: EXPERIENCE })), /\/in-mr\/heartfulness-practices\/?$/);
    });

    test('HFN-MR-HOME-009 | Hero "नवीन काय आहे" (What’s new) panel shows the Thought (विचार) entry', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(page.getByText('नवीन काय आहे', { exact: true }).filter({ visible: true }).first()).toBeVisible();
        await expect(page.getByText('विचार', { exact: true }).filter({ visible: true }).first()).toBeVisible();
        await expect(H.visible(page.locator('a[href*="/in-mr/one-beautiful-thought-archive"]'))).toBeVisible();
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        ['HFN-MR-HOME-010', 'हृदयपूर्वक सूचना', /\/in-mr\/heartful-suggestions\/?$/, 'हृदयपूर्वक सूचना'],          // Heartful Suggestions
        ['HFN-MR-HOME-027', 'संपूर्ण बनणे', /\/in-mr\/becoming-whole\/?$/, 'संपूर्ण बनणे'],                       // Becoming Whole
        ['HFN-MR-HOME-028', 'तरुण हेच भविष्य आहेत', /\/in-mr\/youth-are-future\/?$/, 'तरुण हेच भविष्य आहेत'],      // Youth are the Future
    ];
    for (const [id, name, url, heading] of STORY_CARDS) {
        test(`${id} | Card "${name}" opens its in-mr post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { heading, goBack: false });
        });
    }

    test('HFN-MR-HOME-011 | "Meditate online with a trainer" card opens Personal Trainer page', async ({ page }) => {
        const sec = await containerOf(page, HEADINGS.explore, 'a[href$="/in-mr/meditate-online/"]', 'explore');
        const card = H.visible(sec.locator('a[href$="/in-mr/meditate-online/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/in-mr\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-MR-HOME-012 | "Learn the basics with a certified trainer" card opens Heartspots (in-mr)', async ({ page }) => {
        const sec = await containerOf(page, HEADINGS.explore, 'a[href$="/in-mr/heartspots/"]', 'explore');
        const card = H.visible(sec.locator('a[href$="/in-mr/heartspots/"]'));
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/in-mr\/heartspots\/?$/, { heading: 'जवळपास प्रमाणित प्रशिक्षक किंवा ध्यान केंद्र शोधा', goBack: false });
    });

    // ---------------- Heartfulness stories: every video plays, then pauses ----------------
    STORIES.forEach((person, i) => {
        test(`HFN-MR-HOME-0${29 + i} | Heartfulness stories > ${person}: video PLAYS and PAUSES`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const stories = await storiesSection(page);
            // The carousel auto-advances and a click before hydration is ignored: (re)select this person's
            // slide, open its player and start the video - repeated until THIS person's video is playing.
            let video;
            let movSrc = ''; // DEF-MR-HOM-2: some story videos are uncompressed ~52 MB .mov files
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
                H.knownDefect(test, 'DEF-MR-HOM-2', `Heartfulness stories: ${person}'s video is an uncompressed ~52 MB .mov file (binary/octet-stream) - very slow to start, keeps buffering; the other story videos are 3-13 MB MP4s`);
                expect(movSrc, `${person}'s video should be a web video (MP4), not an uncompressed .mov`).not.toMatch(/\.mov(\?|$)/i);
            }
            const r = await H.expectVideoPlaysThenPauses(page, video);
            test.info().annotations.push({ type: 'video', description: `${person}: played ${r.played}s, paused by ${r.pausedBy}` });
        });
    });

    // ---------------- Other page videos ----------------
    const OTHER_VIDEOS = [
        ['HFN-MR-HOME-013', HEADINGS.why, 'why'],
        ['HFN-MR-HOME-035', HEADINGS.events, 'events'],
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

    test('HFN-MR-HOME-014 | Hero panel (नया क्या है?) > Thought (विचार) links to the One Beautiful Thought archive', async ({ page }) => {
        // in-en opens it in a new tab; on in-mr the link is target=_self - verifyLink handles both.
        const link = H.visible(page.locator('a[href*="/in-mr/one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyLink(page, link, /\/in-mr\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-MR-HOME-017 | "सर्व कार्यक्रम पहा" (Explore all events) opens Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'सर्व कार्यक्रम पहा' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/in-mr\/events\/?$/, { heading: H.L.events, goBack: false });
    });

    test('HFN-MR-HOME-042 | "Volunteer at Heartfulness" carousel Next / Previous buttons change the slide', async ({ page }) => {
        // found by its own wrapper + carousel buttons, not by the (translated) title - see in-en DEF-025
        const sec = page.locator('.volunteer_wrapper').filter({ has: page.getByRole('button', { name: 'Next slide' }) }).first();
        await expect(sec, 'Volunteer section (.volunteer_wrapper with carousel)').toBeAttached({ timeout: 20000 });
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
        test(`HFN-MR-HOME-0${39 + i} | Meet your trainers > click card brings "${trainer}" to the centre with details`, async ({ page }) => {
            const sec = sectionOf(page, HEADINGS.trainers);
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
            await expect(sec).toContainText(/वर्ष/); // role / experience (years = वर्ष) details are displayed
        });
    });

    test(`HFN-MR-HOME-019 | "Start meditating" ${EXPERIENCE} opens practices (new tab)`, async ({ page }) => {
        const sec = await containerOf(page, HEADINGS.start, 'a[href$="/in-mr/heartfulness-practices/"]', 'start');
        const link = sec.getByRole('link', { name: EXPERIENCE }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/in-mr\/heartfulness-practices\/?$/);
    });

    test('HFN-MR-HOME-020 | Initiatives: हार्टफुलनेस योग (Heartfulness Yoga) card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'हार्टफुलनेस योग' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-MR-HOME-021 | Initiatives: ध्यान मास्टरक्लास (Meditation Masterclass) card -> in-mr masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'ध्यान मास्टरक्लास' })), /\/in-mr\/masterclass\/?$/);
    });

    test('HFN-MR-HOME-022 | Initiatives: हार्टफुलनेस लर्निंग प्लेटफ़ॉर्म (Learning Platform) card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'हार्टफुलनेस शिकण्याचे व्यासपीठ' })), /learning\.heartfulness\.org/);
    });

    test('HFN-MR-HOME-023 | Initiatives "सर्व तपासा" (Check all) opens Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'सर्व तपासा' })), /\/in-mr\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-MR-HOME-024 | All 4 app store badges (Play Store / App Store, both sections) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-MR-HOME-025 | "आमच्या टीममध्ये सामील व्हा" (JOIN OUR TEAM) opens Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'आमच्या टीममध्ये सामील व्हा' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/in-mr\/volunteer\/?$/, { heading: 'तुम्ही आमच्या टीमचा भाग बनू इच्छिता?', goBack: false });
    });

    const faqs = [
        'हार्टफुलनेस ध्यान म्हणजे काय? त्याचे फायदे काय आहेत?',                                 // What is Heartfulness meditation? ...
        'ध्यान का आणि कोणी करावे?',                                                          // Why and who should meditate? (text as on the site)
        'आपण ध्यान कसे करावे?',                                                       // How should we meditate?
        'हार्टफुलनेस शिकण्यासाठी किंवा सराव करण्यासाठी काही शुल्क किंवा देणगी आवश्यक आहे का?', // Is there any fees ...
    ];
    test('HFN-MR-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
