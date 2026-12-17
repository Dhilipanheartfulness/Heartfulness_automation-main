// HFN sg | About > Who We Are (Mirrors in-en 05_About: HFN-ABT-xxx -> HFN-SG-ABT-xxx), The Four Guides pages (Lalaji, Babuji, Chariji, Daaji) and their BACK / PREVIOUS / NEXT buttons
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 05 About - Who We Are and the four guides');

const GUIDES = [
    { slug: 'lalaji', name: 'LalaJi Maharaj', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'Babuji Maharaj', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'Chariji Maharaj', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'Kamlesh D Patel', prev: 'chariji', next: 'lalaji' },
];

test.describe('About - Who We Are', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-SG-ABT-001 | Who We Are shows What is Heartfulness, Origins and The Four Guides', async ({ page }) => {
        for (const h of ['What is Heartfulness?', 'Origins', 'The Four Guides']) {
            await expect(H.visible(page.getByRole('heading', { name: h }))).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-SG-ABT-002 | Four Guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    // (in-en ABT-014/015 "Over 10 million people trust us" app badges: that section is not on the sg About page.)

    GUIDES.forEach((g, i) => {
        test(`HFN-SG-ABT-00${3 + i} | "Read More" for ${g.name} opens /sg/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/sg/${g.slug}"], a[href$="/sg/${g.slug}/"]`).first();
            await H.scrollTo(link);
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/sg/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-SG-ABT-010 | ${g.name}: page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        // in-en DEF-005 (guide buttons link to /in/) does not occur on sg: all three buttons stay on /sg/.
        test(`HFN-SG-ABT-011 | ${g.name}: BACK / PREVIOUS / NEXT stay on sg`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            for (const label of ['BACK', 'PREVIOUS', 'NEXT']) {
                const a = page.locator('a').filter({ has: page.getByText(new RegExp(`^\\s*${label}\\s*$`, 'i')) }).first();
                await expect(a, `${label} link`).toHaveAttribute('href', /^(https:\/\/heartfulness\.org)?\/sg\//);
            }
        });

        test(`HFN-SG-ABT-012 | ${g.name}: NEXT navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = page.locator('a').filter({ has: page.getByText(/^\s*next\s*$/i) }).first();
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/${g.next}/?$`));
        });
    }

    test('HFN-SG-ABT-016 | Lalaji page: PREVIOUS returns to Who We Are (first guide - same target as BACK)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        const prev = page.locator('a').filter({ has: page.getByText(/^\s*previous\s*$/i) }).first();
        const back = page.locator('a').filter({ has: page.getByText(/^\s*back\s*$/i) }).first();
        // Lalaji is the first guide, so PREVIOUS and BACK both lead to the Who We Are page.
        expect(await prev.getAttribute('href')).toBe(await back.getAttribute('href'));
        await H.scrollTo(prev);
        await prev.click({ force: true });
        await expect(page).toHaveURL(/\/sg\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: 'What is Heartfulness?' }))).toBeVisible();
    });

    test('HFN-SG-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"], article a[href*="daaji.org"], a[href="http://www.daaji.org/"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
