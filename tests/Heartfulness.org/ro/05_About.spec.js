// HFN ro | Despre Noi > Cine Suntem? (Who We Are), the four guide pages (Lalaji, Babuji, Chariji, Daaji) and their SPATE / ANTERIOR /
// URMĂTORUL (BACK / PREVIOUS / NEXT) links. Built from the in-en About suite (HFN-ABT-xxx -> HFN-RO-ABT-xxx); ro texts verified 27-Nov-2026.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ro/05_About.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 05 About - Who We Are and the four guides');

const GUIDES = [
    { slug: 'lalaji', name: 'Lalaji Maharaj', prev: 'about-heartfulness', next: 'babuji' },
    { slug: 'babuji', name: 'Babuji Maharaj', prev: 'lalaji', next: 'chariji' },
    { slug: 'chariji', name: 'Chariji Maharaj', prev: 'babuji', next: 'kamlesh-d-patel' },
    { slug: 'kamlesh-d-patel', name: 'Kamlesh D. Patel', prev: 'chariji', next: 'lalaji' },
];
/** A guide-page navigation link by its Romanian text (Spate = back [sic, DEF-RO-ABT-2], Anterior = previous, Următorul = next). */
const nav = (page, label) => page.locator('main a').filter({ hasText: new RegExp(`^\\s*${label}\\s*$`, 'i') }).first();

test.describe('About - Cine Suntem? (Who We Are)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'about-heartfulness/'); });

    test('HFN-RO-ABT-001 | Cine Suntem? shows Ce este Heartfulness?, Origini and Cei Patru Ghizi', async ({ page }) => {
        for (const h of ['Ce este Heartfulness?', 'Origini', 'Cei Patru Ghizi']) {
            await expect(H.visible(page.getByRole('heading', { name: h, exact: true })), h).toBeVisible({ timeout: 30000 });
        }
    });

    test('HFN-RO-ABT-002 | Four guides carousel dots switch between guides', async ({ page }) => {
        for (const n of [2, 3, 4, 1]) {
            const dot = H.visible(page.getByRole('button', { name: `Go to slide ${n}` }));
            await dot.evaluate((el) => el.click()); // dots can sit outside the viewport
            await expect(dot).toHaveClass(/scale-110|active/);
        }
    });

    GUIDES.forEach((g, i) => {
        test(`HFN-RO-ABT-00${3 + i} | "Citește mai mult" (Read More) for ${g.name} opens /ro/${g.slug}/`, async ({ page }) => {
            const link = page.locator(`a[href$="/ro/${g.slug}"], a[href$="/ro/${g.slug}/"]`).first();
            await expect(link).toContainText(/citește mai mult/i);
            await H.scrollTo(link);
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/ro/${g.slug}/?$`));
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });
    });

    test('HFN-RO-ABT-014 | "Peste 10 milioane de oameni au încredere în noi" app badges link to the Heartfulness app', async ({ page }) => {
        const badges = page.locator('main a[href*="heartfulness.app.link"]');
        await expect(badges).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            const href = await badges.nth(i).getAttribute('href');
            expect(await H.loadStatus(page.request, href), 'app link page should load').toBeLessThan(400);
        }
    });
});

test.describe('About - guide detail pages', () => {
    for (const g of GUIDES) {
        test(`HFN-RO-ABT-010 | ${g.name}: page loads with heading`, async ({ page }) => {
            const resp = await H.openPage(page, `${g.slug}/`);
            expect(resp.status()).toBe(200);
            await expect(H.visible(page.getByRole('heading', { name: g.name }))).toBeVisible();
        });

        test(`HFN-RO-ABT-011 | ${g.name}: SPATE / ANTERIOR / URMĂTORUL (BACK / PREVIOUS / NEXT) stay on ro`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            await expect(nav(page, 'Spate')).toHaveAttribute('href', /\/ro\/about-heartfulness\/?$/);
            await expect(nav(page, 'Anterior')).toHaveAttribute('href', new RegExp(`/ro/${g.prev}/?$`));
            await expect(nav(page, 'Următorul')).toHaveAttribute('href', new RegExp(`/ro/${g.next}/?$`));
        });

        test(`HFN-RO-ABT-012 | ${g.name}: URMĂTORUL (NEXT) navigates to the next guide`, async ({ page }) => {
            await H.openPage(page, `${g.slug}/`);
            const next = nav(page, 'Următorul');
            await H.scrollTo(next);
            await next.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`/ro/${g.next}/?$`));
        });
    }

    test('HFN-RO-ABT-016 | Lalaji page: ANTERIOR (PREVIOUS) returns to Cine Suntem? (first guide - same target as SPATE)', async ({ page }) => {
        await H.openPage(page, 'lalaji/');
        expect(await nav(page, 'Anterior').getAttribute('href')).toBe(await nav(page, 'Spate').getAttribute('href'));
        await H.scrollTo(nav(page, 'Anterior'));
        await nav(page, 'Anterior').click({ force: true });
        await expect(page).toHaveURL(/\/ro\/about-heartfulness\/?$/);
        await expect(H.visible(page.getByRole('heading', { name: 'Ce este Heartfulness?' }))).toBeVisible();
    });

    test('HFN-RO-ABT-013 | Daaji page links to daaji.org (new tab)', async ({ page }) => {
        await H.openPage(page, 'kamlesh-d-patel/');
        const link = page.locator('main a[href*="daaji.org"]').first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /daaji\.org/, { force: true });
    });

    test('HFN-RO-ABT-017 | Every guide page has a real browser title (not its lower-case URL slug) [DEF-RO-ABT-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-ABT-1', 'Guide pages use their URL slug as browser title - e.g. /ro/lalaji/ is titled "lalaji | Heartfulness" (lower case) - while the Daaji page shows "Kamlesh D. Patel | Heartfulness"');
        const slugTitles = [];
        for (const g of GUIDES) {
            await H.openPage(page, `${g.slug}/`);
            const title = (await page.title()).trim();
            // a slug title is the lower-case URL slug ("lalaji | Heartfulness"), not the guide's name
            if (/^[a-z]/.test(title) && title.toLowerCase().startsWith(g.slug.split('-')[0])) slugTitles.push(`/ro/${g.slug}/: "${title}"`);
        }
        test.info().annotations.push({ type: 'note', description: 'slug titles: ' + (slugTitles.join(' | ') || 'none') });
        expect(slugTitles, 'guide pages with a slug title').toEqual([]);
    });

    test('HFN-RO-ABT-018 | The BACK link is translated as "ÎNAPOI" (not "SPATE" = the body part) [DEF-RO-ABT-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-ABT-2', 'Guide pages label the BACK link "SPATE" - in Romanian that is the back of the body; navigation "back" is "ÎNAPOI"');
        await H.openPage(page, 'lalaji/');
        await expect(nav(page, 'Spate')).toHaveCount(0, { timeout: 3000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
