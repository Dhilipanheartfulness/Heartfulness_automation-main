// HFN uk | Responsive / mobile (iPhone 13) for https://www.heartfulness.uk/ (Wix mobile site): hamburger menu, every page fits
// the phone screen, contact form, events, footer. uk-specific (the shared _shared/mobile.js targets the heartfulness.org layout).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/16_Mobile.spec.js --project=chromium --headed
const { expect, devices } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 16 Mobile / responsive');

test.use({ ...devices['iPhone 13'], browserName: 'chromium' });

const PAGES = ['', 'about-heartfulness', 'connect-with-us', 'heartfulness-practices', 'meditate-online', 'heartspots', 'events',
    'donate', 'faq', 'terms', 'privacy-policy', 'policies', 'blog', 'masterclass'];

/** Can the user scroll the page sideways? */
const sidewaysScroll = (page) => page.evaluate(() => { const y = window.scrollY; window.scrollTo(400, y); const x = window.scrollX; window.scrollTo(0, y); return x; });

/** Open the Wix mobile menu (the hamburger "Menu" button; re-tap until the menu items show). */
async function openMenu(page) {
    const item = page.getByRole('link', { name: /^(EVENTS|DONATE)$/ }).filter({ visible: true });
    await expect(async () => {
        if (!(await item.count())) await page.getByRole('button', { name: /^Menu$|Open site navigation/i }).filter({ visible: true }).first().click({ timeout: 10000 });
        await expect(item.first()).toBeVisible({ timeout: 4000 });
    }, 'mobile menu should open').toPass({ timeout: 45000 });
}

test.describe('Mobile - header and menu', () => {
    test('HFN-UK-RSP-001 | Hamburger menu shows ABOUT / EXPLORE / INSIGHTS / EVENTS / DONATE', async ({ page }) => {
        await H.openPage(page);
        await openMenu(page);
        for (const t of [H.L.about, H.L.explore, H.L.insights]) await expect(page.getByText(t, { exact: true }).filter({ visible: true }).first(), t).toBeVisible();
        for (const t of [H.L.events, H.L.donate]) await expect(page.getByRole('link', { name: t, exact: true }).filter({ visible: true }).first(), t).toBeVisible();
    });

    test('HFN-UK-RSP-002 | Mobile menu: EVENTS opens the Events page', async ({ page }) => {
        await H.openPage(page);
        await openMenu(page);
        await H.verifySameTab(page, page.getByRole('link', { name: H.L.events, exact: true }).filter({ visible: true }).first(), /heartfulness\.uk\/events\/?$/, { goBack: false });
    });

    test('HFN-UK-RSP-003 | Mobile menu: ABOUT > Who We Are opens the About page', async ({ page }) => {
        await H.openPage(page);
        await openMenu(page);
        const who = page.getByRole('link', { name: 'Who We Are', exact: true }).filter({ visible: true });
        await expect(async () => {
            if (!(await who.count())) await page.getByRole('button', { name: /More ABOUT pages|ABOUT/ }).filter({ visible: true }).first().click({ timeout: 5000 });
            await expect(who.first()).toBeVisible({ timeout: 3000 });
        }, 'ABOUT should expand').toPass({ timeout: 30000 });
        await H.verifySameTab(page, who.first(), /heartfulness\.uk\/about-heartfulness\/?$/, { goBack: false });
    });
});

test.describe('Mobile - every page fits the phone screen', () => {
    for (const path of PAGES) {
        test(`HFN-UK-RSP-010 | /${path} fits the phone screen (no sideways scroll, header + footer)`, async ({ page }) => {
            await H.openPage(page, path);
            await H.loadLazyContent(page);
            expect(await sidewaysScroll(page), 'the page must not scroll sideways on a phone (px)').toBeLessThanOrEqual(1);
            await expect(page.locator('header').first()).toBeVisible();
            await expect(page.locator('footer').first()).toBeAttached();
            const cut = await page.locator('main h1, main h2, main p, main a, main button, main input').evaluateAll((els) => els
                // Wix motion BG_LAYER links are decorative background boxes (may extend past the screen without showing anything)
                .filter((e) => e.offsetWidth && !e.closest('[aria-roledescription="carousel"], [data-hook*="gallery"], .slick-track, [data-motion-part^="BG_LAYER"]'))
                .map((e) => ({ e, r: e.getBoundingClientRect() }))
                .filter(({ r }) => r.right > window.innerWidth + 2 || r.left < -2)
                .map(({ e, r }) => `${(e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40)} (${Math.round(r.left)}..${Math.round(r.right)})`));
            expect(cut, 'content cut off by the phone screen').toEqual([]);
        });
    }
});

test.describe('Mobile - forms and lists', () => {
    test('HFN-UK-RSP-020 | Connect With Us form fits the phone and validates an empty submit (nothing is sent)', async ({ page, context }) => {
        const sent = [];
        await context.route(/_api\/(wix-forms|form-submission|forms)|forms\.wix|submit/i, (r) => { sent.push(r.request().url()); return r.abort(); });
        await H.openPage(page, 'connect-with-us');
        const submit = page.getByRole('button', { name: 'SUBMIT MESSAGE' });
        await H.scrollTo(submit);
        await expect(async () => {
            await submit.click({ timeout: 10000 });
            await expect.poll(() => page.locator('[aria-invalid="true"]').count(), { timeout: 4000 }).toBeGreaterThan(0);
        }, 'empty submit should flag the required fields').toPass({ timeout: 45000 });
        expect(sent.filter((u) => !/frog\.wix\.com/.test(u)), 'no submission may be sent').toEqual([]);
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(1);
    });

    test('HFN-UK-RSP-021 | Events: cards and Book Now buttons fit the phone screen', async ({ page }) => {
        await H.openPage(page, 'events');
        const book = page.getByRole('link', { name: 'Book Now' });
        await expect.poll(() => book.count(), { timeout: 30000 }).toBeGreaterThan(0);
        const cut = await book.evaluateAll((as) => as.slice(0, 10).filter((a) => { const r = a.getBoundingClientRect(); return r.width && (r.right > window.innerWidth + 2 || r.left < -2); }).length);
        expect(cut, 'Book Now buttons cut off').toBe(0);
    });

    test('HFN-UK-RSP-022 | Footer links fit the phone screen and respond', async ({ page }) => {
        test.setTimeout(180000);
        await H.openPage(page);
        const footer = page.locator('footer').first();
        await H.scrollTo(footer);
        const hrefs = [...new Set(await footer.locator('a[href^="http"]').evaluateAll((as) => as.map((a) => a.href)))];
        expect(hrefs.length).toBeGreaterThan(5);
        const broken = [];
        for (const u of hrefs) {
            if (H.BOT_PROTECTED.test(new URL(u).hostname)) continue;
            const { status } = await H.finalStatus(page.request, u);
            if (status >= 400 && ![403, 405, 429, 999].includes(status) && !H.KNOWN_BROKEN[u]) broken.push(`${status} ${u}`);
        }
        expect(broken, 'broken footer links').toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
