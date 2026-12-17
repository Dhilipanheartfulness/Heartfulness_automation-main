// HFN sg | Home page: hero + "What's new" panel, What is / Why Heartfulness, Start Your Practice, trainers, Locate a trainer,
// Bartley centre, Daaji, Events, FAQ ("Still have questions?"), Experiences carousel.
// Mirrors in-en 02_Home where the sections match (HFN-HOME-xxx -> HFN-SG-HOME-xxx); sg-only sections use new ids.
// Daily / changing content (What's new items, trainers, experiences) is read from the page - never hardcoded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/02_Home.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 02 Home page - all sections, CTAs, carousels, FAQ');

/** A home section, found by its own wrapper class (language/content independent). */
const block = (page, cls) => page.locator(`.${cls}`).first();
/** The hero "What's new" panel row for a label (Events / Articles / Thought) and its link. */
const whatsNewLink = (page, label) => block(page, 'banner_wrapper').locator('div').filter({ has: page.getByText(label, { exact: true }) }).filter({ has: page.locator('a') }).last().locator('a').first();

const SECTIONS = ['Bring balance in your life and clarity to your mind', 'What is Heartfulness?', 'Why practice Heartfulness',
    'Start Your Practice', 'Meet your trainers', 'Locate a Trainer or Center near you', 'Come and Meditate With Us in Bartley',
    'Daaji', 'Events', "Still have questions? We're here to guide you.", 'Experiences'];

const FAQS = ['What to expect', 'Making it fit your routine', 'What you may experience', 'Guidance and support',
    'Cost and commitment', 'In Singapore', 'Benefits and deeper insights', 'Talk to us'];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page); await H.loadLazyContent(page); });

    test('HFN-SG-HOME-001 | Home loads with title, HTTP 200 and all key sections', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL, { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(page).toHaveTitle(/Heartfulness/i);
        await expect(page.getByRole('heading', { level: 1, name: /Heartfulness Meditation/i }).first()).toBeAttached({ timeout: 30000 });
        await H.loadLazyContent(page);
        const EMPTY = 'Bring balance in your life and clarity to your mind'; // DEF-SG-HOM-2: this section renders empty on /sg/
        for (const h of SECTIONS.filter((x) => x !== EMPTY)) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), `section "${h}"`).toBeAttached({ timeout: 20000 });
        }
        const balance = H.visible(page.getByRole('heading', { name: EMPTY, exact: true }));
        if (!(await balance.count())) {
            H.knownDefect(test, 'DEF-SG-HOM-2', `Home section "${EMPTY}" is empty on /sg/ (CMS text present, not displayed)`);
            await expect(balance, `section "${EMPTY}"`).toBeAttached({ timeout: 5000 });
        }
    });

    test('HFN-SG-HOME-006 | Hero "EXPERIENCE MEDITATION" opens Individual Practice page', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const link = block(page, 'banner_wrapper').getByRole('link', { name: 'EXPERIENCE MEDITATION' }).first();
        await H.verifyOpens(page, link, /\/sg\/practice\/?$/);
    });

    test('HFN-SG-HOME-009 | Hero "What’s new" panel shows Events, Articles and Thought, each with a link', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const hero = block(page, 'banner_wrapper');
        await expect(hero.getByText('What’s new').first()).toBeVisible();
        for (const label of ['Events', 'Articles', 'Thought']) {
            const link = whatsNewLink(page, label);
            await expect(link, `"${label}" entry link`).toBeVisible();
            expect((await link.innerText()).trim().length, `"${label}" entry has a title`).toBeGreaterThan(2);
        }
    });

    test('HFN-SG-HOME-010 | What’s new > Events entry opens the event in a new tab (URL + page load verified)', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const opened = await H.verifyNewTab(page, whatsNewLink(page, 'Events'), /uepreg\.heartfulness\.org|heartfulness\.org/);
        expect(await H.loadStatus(page.request, opened)).toBeLessThan(400);
    });

    test('HFN-SG-HOME-011 | What’s new > Articles entry opens in a new tab and loads', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const link = whatsNewLink(page, 'Articles');
        await expect(link).toHaveAttribute('target', '_blank');
        const href = new URL(await link.getAttribute('href'), H.BASE_URL).href;
        expect(await H.linkStatus(page.request, href), `${href} should load`).toBeLessThan(400);
    });

    test('HFN-SG-HOME-012 | What’s new > Thought entry opens the One Beautiful Thought archive', async ({ page }) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        await H.verifySameTab(page, whatsNewLink(page, 'Thought'), /\/sg\/one-beautiful-thought-archive\/?$/, { heading: 'One Beautiful Thought', goBack: false });
    });

    test('HFN-SG-HOME-013 | "What is Heartfulness?" and "Why practice Heartfulness" show their text and image', async ({ page }) => {
        await expect(block(page, 'whats-hfn_wrapper')).toContainText(/free meditation/i);
        const why = block(page, 'WhyHFNVideoContent_wrapper');
        await H.scrollTo(why);
        await expect(why.locator('img').first()).toBeVisible();
        expect((await why.innerText()).length, 'Why practice Heartfulness has body text').toBeGreaterThan(80);
    });

    // ---------------- Start Your Practice ----------------
    test('HFN-SG-HOME-014 | Start Your Practice > "Click here to start online training anytime" opens Personal Trainer', async ({ page }) => {
        const link = block(page, 'explore_wrapper').getByRole('link', { name: /start online training/i }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/sg\/meditate-online\/?$/, { heading: 'Meditate online', goBack: false });
    });

    test('HFN-SG-HOME-015 | Start Your Practice > "Click here to book a free 1:1 session" opens Heartspots', async ({ page }) => {
        const link = block(page, 'explore_wrapper').getByRole('link', { name: /book a free 1:1 session/i }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/sg\/heartspots\/?$/, { heading: /Find Certified Trainers or Meditation Cent(re|er) nearby/, goBack: false });
    });

    test('HFN-SG-HOME-016 | Start Your Practice > both option cards link to Heartspots', async ({ page }) => {
        const sec = block(page, 'explore_wrapper');
        for (const name of [/Meditate online with a trainer/i, /Learn the basics with a certified trainer/i]) {
            const link = sec.getByRole('link', { name }).first();
            await expect(link, `card ${name}`).toBeAttached();
            expect(await link.getAttribute('href')).toMatch(/\/sg\/heartspots\/?$/);
        }
    });

    // ---------------- Meet your trainers ----------------
    test('HFN-SG-HOME-039 | Meet your trainers: every pagination dot shows a different trainer with details', async ({ page }) => {
        const sec = block(page, 'trainers_wrapper');
        await H.scrollTo(sec);
        const dots = sec.locator('button.rounded-full');
        const n = await dots.count();
        expect(n, 'trainer pagination dots').toBeGreaterThan(1);
        const name = () => sec.locator('h3').filter({ visible: true }).first().innerText().then((t) => t.trim()).catch(() => '');
        const seen = [];
        for (let i = 0; i < n; i++) {
            await dots.nth(i).click({ force: true });
            await expect.poll(name, { message: `trainer ${i + 1} name shown` }).not.toBe('');
            await expect(sec).toContainText(/years?/i); // experience details shown
            seen.push(await name());
        }
        expect(new Set(seen).size, `trainers shown: ${seen.join(', ')}`).toBe(n);
        test.info().annotations.push({ type: 'note', description: `Trainers: ${seen.join(', ')}` });
    });

    test('HFN-SG-HOME-040 | Meet your trainers: clicking a side card brings another trainer to the centre', async ({ page }) => {
        const sec = block(page, 'trainers_wrapper');
        await H.scrollTo(sec);
        const name = () => sec.locator('h3').filter({ visible: true }).first().innerText().then((t) => t.trim()).catch(() => '');
        const before = await name();
        const side = sec.locator('[class*="cursor-pointer"]').filter({ has: page.locator('img') }).filter({ visible: true });
        await expect(async () => {
            await side.last().click({ force: true });
            await expect.poll(name, { timeout: 3000 }).not.toBe(before);
        }, 'another trainer should be shown').toPass({ timeout: 20000 });
    });

    test('HFN-SG-HOME-017 | "Locate a Trainer or Center near you" CLICK HERE opens Heartspots (new tab)', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Locate a Trainer or Center near you' }))).toBeAttached();
        // the CTA sits in a sibling block of the heading: the only CLICK HERE -> heartspots link on home
        const link = page.locator('a[href*="/sg/heartspots"]').filter({ hasText: 'CLICK HERE' }).filter({ visible: true }).first();
        await H.scrollTo(link);
        // the <a target=_blank> wraps a <button> that routes in the SAME tab - accept either, verify the destination
        await H.verifyOpens(page, link, /\/sg\/heartspots\/?$/);
    });

    // ---------------- Bartley centre ----------------
    test('HFN-SG-HOME-018 | Bartley centre shows the address and an info@heartfulness.sg mail link', async ({ page }) => {
        const sec = block(page, 'visit-our-center_wrapper');
        await H.scrollTo(sec);
        await expect(sec).toContainText(/Singapore \d{6}/);
        await expect(sec.getByRole('link', { name: 'info@heartfulness.sg' })).toHaveAttribute('href', 'mailto:info@heartfulness.sg');
    });

    test('HFN-SG-HOME-019 | Bartley centre gallery: every pagination dot switches the slide', async ({ page }) => {
        const sec = block(page, 'visit-our-center_wrapper');
        await H.scrollTo(sec);
        const dots = sec.getByRole('button', { name: /^Go to slide \d+$/ });
        const n = await dots.count();
        expect(n, 'gallery dots').toBeGreaterThan(1);
        for (const i of [n - 1, 1, 0]) {
            // the gallery AUTOPLAYS: the active dot can move on right after the click - click and check together
            await expect(async () => {
                await dots.nth(i).click({ force: true });
                await expect(dots.nth(i)).toHaveClass(/scale-110/, { timeout: 1500 });
            }, `slide ${i + 1} becomes active`).toPass({ timeout: 30000 });
        }
    });

    test('HFN-SG-HOME-020 | Daaji "EXPLORE BOOKS & TEACHINGS" opens daaji.org (new tab)', async ({ page }) => {
        const link = block(page, 'daaji_wrapper').getByRole('link', { name: 'EXPLORE BOOKS & TEACHINGS' }).first();
        await H.scrollTo(link);
        const opened = await H.verifyNewTab(page, link, /daaji\.org/);
        expect(await H.loadStatus(page.request, opened)).toBeLessThan(400);
    });

    test('HFN-SG-HOME-021 | Daaji image links to daaji.org (new tab)', async ({ page }) => {
        const link = block(page, 'daaji_wrapper').locator('a[href*="daaji.org"]').filter({ has: page.locator('img') }).first();
        await expect(link).toHaveAttribute('target', '_blank');
        expect(await link.getAttribute('href')).toMatch(/daaji\.org/);
    });

    test('HFN-SG-HOME-022 | Events section: "Explore all events" opens the Events page', async ({ page }) => {
        const sec = block(page, 'events_wrapper');
        await expect(sec).toContainText(/Weekly Meditations/i);
        await expect(sec).toContainText(/Workshops/i);
        const link = sec.getByRole('link', { name: 'Explore all events' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/sg\/events\/?$/, { heading: 'Events', goBack: false });
    });

    test('HFN-SG-HOME-026 | FAQ "Still have questions?": all 8 questions expand (answer shown) and collapse', async ({ page }) => {
        for (const q of FAQS) {
            const btn = H.visible(page.getByRole('button', { name: q, exact: true }));
            await btn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
            await expect(btn).toHaveAttribute('aria-expanded', 'false');
            await btn.click();
            await expect(btn, `"${q}" expands`).toHaveAttribute('aria-expanded', 'true');
            const panel = page.locator(`[id="${await btn.getAttribute('aria-controls')}"]`);
            await expect(panel, `"${q}" answer`).toBeVisible();
            expect((await panel.innerText()).trim().length, `"${q}" answer has text`).toBeGreaterThan(10);
            await btn.click();
            await expect(btn).toHaveAttribute('aria-expanded', 'false');
        }
    });

    // ---------------- Experiences carousel ----------------
    /** The Experiences carousel (the container of the heading that holds the Previous / Next buttons). */
    async function experiences(page) {
        const sec = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Experiences', exact: true }) })
            .filter({ has: page.getByRole('button', { name: 'Next slide' }) }).last();
        await H.scrollTo(sec);
        return sec;
    }
    const centreName = (sec) => sec.locator('h2').evaluateAll((hs) => {
        const h = hs.find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth && x.innerText.trim() !== 'Experiences'; });
        return h ? h.innerText.trim() : '';
    });

    test('HFN-SG-HOME-042 | Experiences carousel: Next / Previous change the person shown', async ({ page }) => {
        const sec = await experiences(page);
        const start = await centreName(sec);
        expect(start, 'an experience is shown').not.toBe('');
        await sec.getByRole('button', { name: 'Next slide' }).first().click({ force: true });
        await expect.poll(() => centreName(sec), { message: 'Next shows another experience' }).not.toBe(start);
        await sec.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
        await expect.poll(() => centreName(sec), { message: 'Previous returns to the first experience' }).toBe(start);
    });

    test('HFN-SG-HOME-043 | Experiences: READ MORE opens the Experiences page (new tab)', async ({ page }) => {
        const sec = await experiences(page);
        const link = sec.getByRole('link', { name: 'READ MORE' }).filter({ visible: true }).first();
        await H.verifyNewTab(page, link, /\/sg\/experiences\/?$/);
    });

    test('HFN-SG-HOME-044 | Experiences: every slide has a READ MORE link [DEF-SG-HOM-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SG-HOM-1', 'Home Experiences carousel: the slide of one person has no READ MORE link (all other slides have one)');
        const sec = await experiences(page);
        const missing = await sec.locator('h2').evaluateAll((hs) => hs.filter((h) => h.innerText.trim() !== 'Experiences').map((h) => {
            let c = h; while (c.parentElement && !c.querySelector('a') && !c.className.toString().includes('flex-[0_0_100%]')) c = c.parentElement;
            return c.querySelector('a') ? null : h.innerText.trim();
        }).filter(Boolean));
        expect(missing, `slides without READ MORE: ${missing.join(', ')}`).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
