// HFN no-no | Home page: hero carousel, CTAs, stories, videos, events, trainers, initiatives, app links, volunteer, FAQ
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// no-no home (verified 27-Nov-2026): hero (EXPERIENCE MEDITATION, same tab) + "What's new" panel (Articles -> daaji.org,
// Thought -> one-beautiful-thought archive), Why practice Heartfulness video, explore cards, Pearls of wisdom, events video,
// Meet your trainers (Dr. Shree Varma, Marion Marceau, Irina Tashmetova), initiatives, app links, volunteer, FAQ.
// Not on no-no (in-en only): Heartfulness stories videos, "Popular in Past" tab, hero book slides (GET YOUR COPY),
// Guinness / WATCH NOW banners, hero arrows - those scenarios are omitted.
//npx playwright test tests/Heartfulness.org/no-no/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 02 Home page - all sections, CTAs, videos, FAQ');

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

/** The "Frivillig hos Heartfulness" block, found by its own wrapper + carousel buttons (not by its title,
 *  which differs per language and is hidden on no-no desktop - DEF-025). Works on every locale. */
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
const TRAINERS = ['Marion Marceau', 'Irina Tashmetova', 'Dr. Shree Varma'];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-NONO-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        // The volunteer section is checked by its container here; its desktop title is HFN-NONO-HOME-001b.
        for (const h of ['Hvorfor praktisere hjertefølelse', 'Utforsk hjertefølelse meditasjon',
            'Visdomsperler', 'Arrangementer som hjelper deg å lære mer om Heartfulness', 'Møt dine trenere',
            'Begynn å meditere på hjertelig vis.', 'Hjertefullhets-initiativer', 'Mer om hjertefølelse']) {
            await expect(H.visible(page.getByRole('heading', { name: new RegExp(H.esc(h), 'i') })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
        await volunteerSection(page);
        // The events section is data-driven: it is only rendered while upcoming events exist.
        const events = page.getByRole('heading', { name: /Events that help to know more/i });
        if (!(await events.count())) test.info().annotations.push({ type: 'note', description: 'Home: events section not shown (no upcoming events listed)' });
    });

    test('HFN-NONO-HOME-001b | "Volunteer at Heartfulness" section shows its title on desktop', async ({ page }) => {
        const sec = await volunteerSection(page);
        await expect(H.visible(sec.getByRole('heading', { name: /Frivillig hos\s*Heartfulness/i })), 'visible "Volunteer at Heartfulness" title').toBeAttached({ timeout: 10000 });
    });

    test('HFN-NONO-HOME-002 | Hero carousel: pagination dots switch slides', async ({ page }) => {
        const dots = page.getByRole('button', { name: /^Go to slide \d+$/ });
        await expect(dots.nth(1), 'carousel pagination dots rendered').toBeAttached({ timeout: 20000 });
        const dot2 = H.visible(page.getByRole('button', { name: 'Go to slide 2' }));
        await dot2.click({ force: true });
        // The active bullet is rendered larger (scale-110); inactive bullets are not.
        await expect(dot2).toHaveClass(/scale-110/);
    });

    test('HFN-NONO-HOME-006 | Hero "EXPERIENCE MEDITATION" opens practices page (same tab)', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'OPPLEV MEDITASJON' }).first()), /\/no-no\/heartfulness-practices\/?$/, { goBack: false });
    });

    // The hero "What’s new" title is an <h4 role="button" aria-hidden="true"> (see DEF-NONO-HOME-1). no-no has no "Popular in Past" tab.
    const heroTab = (page, text) => page.locator('[role="button"]', { hasText: text }).filter({ visible: true }).first();

    test('HFN-NONO-HOME-009 | Hero "What’s new" panel shows an Articles item and a Thought item, each a link', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(heroTab(page, 'Hva er nytt')).toBeVisible();
        for (const h of ['Artikler', 'Tanke']) {
            await expect(page.getByText(h, { exact: true }).filter({ visible: true }).first()).toBeVisible();
        }
        await expect(H.visible(page.locator('a[href*="daaji.org"]'))).toBeVisible();
        await expect(H.visible(page.locator('a[href*="one-beautiful-thought-archive"]'))).toBeVisible();
    });

    test('HFN-NONO-HOME-009b | "What’s new" (role="button") is keyboard-focusable [DEF-NONO-HOME-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-HOME-1', 'The hero "What’s new" title is an <h4 role="button" aria-hidden="true"> without tabindex - announced as a button to nobody and not reachable with the keyboard');
        const tab = heroTab(page, 'Hva er nytt');
        await expect(tab).toBeVisible();
        expect(await tab.evaluate((el) => el.tabIndex)).toBeGreaterThanOrEqual(0);
    });

    // ---------------- Explore meditation / story cards ----------------
    const STORY_CARDS = [
        // no-no home shows two story cards (no "Youth are the Future" card - no-en has three)
        ['HFN-NONO-HOME-010', 'Hjertefulle forslag', /\/no-no\/heartful-suggestions\/?$/],
        ['HFN-NONO-HOME-027', 'Å bli hel', /\/no-no\/becoming-whole\/?$/],
    ];
    for (const [id, name, url, heading] of STORY_CARDS) {
        test(`${id} | Card "${name}" opens its no-no post`, async ({ page }) => {
            const link = H.visible(page.getByRole('link', { name, exact: true }));
            await H.scrollTo(link);
            await H.verifySameTab(page, link, url, { heading, goBack: false });
        });
    }

    test('HFN-NONO-HOME-011 | "Meditate online with a trainer" card opens Personal Trainer page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.locator('a[href$="/no-no/meditate-online/"]')), /\/no-no\/meditate-online\/?$/, { goBack: false });
    });

    test('HFN-NONO-HOME-012 | "Learn the basics with a certified trainer" card opens Heartspots (no-no)', async ({ page }) => {
        // href is the legacy /in/heartspots/ - the site redirects it to /no-no/heartspots.
        const card = H.visible(page.locator('main a[href*="heartspots"]').filter({ has: page.locator('img') })); // no-no card has no text label
        await H.scrollTo(card);
        await H.verifySameTab(page, card, /\/no-no\/heartspots\/?$/, { heading: 'Finn sertifiserte trenere eller meditasjons senter i nærheten', goBack: false });
    });

    // ---------------- Other page videos ----------------
    const OTHER_VIDEOS = [
        ['HFN-NONO-HOME-013', 'Hvorfor praktisere hjertefølelse'],
        ['HFN-NONO-HOME-035', 'Arrangementer som hjelper deg å lære mer om Heartfulness'],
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

    test('HFN-NONO-HOME-014 | Hero panel (What’s new) > Thought links to the no-no thought archive (new tab)', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="one-beautiful-thought-archive"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        const opened = await H.verifyNewTab(page, link, /one-beautiful-thought-archive\/?$/);
        expect(await H.loadStatus(page.request, opened), 'thought archive should load').toBeLessThan(400);
        expect(opened, 'thought archive of the no-no site').toMatch(/\/no-no\/one-beautiful-thought-archive\/?$/);
    });

    test('HFN-NONO-HOME-015 | Hero panel (What’s new) > Articles links to a daaji.org message (new tab, page loads)', async ({ page }) => {
        const link = H.visible(page.locator('a[href*="daaji.org"]'));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        const href = await link.getAttribute('href');
        const slug = new URL(href).pathname.split('/').filter(Boolean).pop() || '';
        const opened = await H.verifyNewTab(page, link, new RegExp('daaji\\.org.*' + H.esc(slug)));
        expect(await H.loadStatus(page.request, opened), 'article should load').toBeLessThan(400);
        test.info().annotations.push({ type: 'link', description: `What's new article -> ${opened}` });
    });

    test('HFN-NONO-HOME-017 | "Explore all events" opens Events page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'Utforsk alle arrangementer' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/no-no\/events\/?$/, { goBack: false });
    });

    test('HFN-NONO-HOME-042 | "Volunteer at Heartfulness" carousel Next / Previous buttons change the slide', async ({ page }) => {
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
        test(`HFN-NONO-HOME-0${39 + i} | Meet your trainers > click card brings "${trainer}" to the centre with details`, async ({ page }) => {
            const sec = sectionOf(page, 'Møt dine trenere');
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
            await expect(sec).toContainText(/års erfaring|years/i); // role / experience details are displayed
        });
    });

    test('HFN-NONO-HOME-019 | "Start meditating" EXPERIENCE MEDITATION opens practices (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'OPPLEV MEDITASJON' }).last();
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifyNewTab(page, link, /\/no-no\/heartfulness-practices\/?$/);
    });

    test('HFN-NONO-HOME-020 | Initiatives: Heartfulness Yoga card -> yogaacademy', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Hjertefullhetsyoga' })), /yogaacademy\.heartfulness\.org/);
    });

    test('HFN-NONO-HOME-021 | Initiatives: Meditation Masterclass card -> no-no masterclass', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Meditasjonsmesterklasse' })), /\/no-no\/masterclass\/?$/);
    });

    test('HFN-NONO-HOME-022 | Initiatives: Heartfulness Learning Platform card -> learning.heartfulness.org', async ({ page }) => {
        await H.verifyLink(page, H.visible(page.getByRole('link', { name: 'Heartfulness læringsplattform' })), /learning\.heartfulness\.org/);
    });

    test('HFN-NONO-HOME-023 | Initiatives "Check all" opens Initiatives page', async ({ page }) => {
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: 'Sjekk alle' })), /\/no-no\/heartfulness-initiatives\/?$/, { goBack: false });
    });

    test('HFN-NONO-HOME-024 | All 4 app store badges (Play Store / App Store, both sections) open the app link (new tab)', async ({ page }) => {
        const badges = page.locator('a[href*="heartfulness.app.link"]').filter({ visible: true });
        await expect(badges).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
            await badges.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await H.verifyNewTab(page, badges.nth(i), /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com|heartfulness\.org/);
        }
    });

    test('HFN-NONO-HOME-025 | "JOIN OUR TEAM" opens Volunteer page', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'BLI MED I TEAMET VÅRT' }));
        await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await H.verifySameTab(page, link, /\/no-no\/volunteer\/?$/, { heading: 'Vil du være en del av teamet vårt?', goBack: false });
    });

    const faqs = [
        'Hva er Heartfulness-meditasjon? Hva er fordelene med den?',
        'Hvorfor og hvem bør meditere?',
        'Hvordan bør vi meditere?',
        'Kreves det noen avgifter eller donasjoner for å lære eller praktisere Heartfulness?',
    ];
    test('HFN-NONO-HOME-026 | FAQ accordion: every question expands and collapses', async ({ page }) => {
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
