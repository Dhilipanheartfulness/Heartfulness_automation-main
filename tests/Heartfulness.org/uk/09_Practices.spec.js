// HFN uk | EXPLORE pages of https://www.heartfulness.uk/: Individual Practice (heartfulness-practices: 4 practices + universal
// prayer audio), Personal Trainer (meditate-online) and Group Sessions (heartspots). Mirrors in-en 09_Practices / 10_Heartspots.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/09_Practices.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 09 Practices, Personal Trainer, Heartspots');

const PRACTICES = ['Relaxation', 'Meditation', 'Cleaning', 'Inner connect', 'Universal prayer'];
const listen = (page) => page.getByRole('link', { name: 'LISTEN AUDIO' });

test.describe('Individual Practice', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices'); await H.loadLazyContent(page); });

    test('HFN-UK-PRC-001 | Page shows Four daily Practices, each practice, Universal prayer and Find a trainer', async ({ page }) => {
        for (const h of [/Four daily Practices/i, ...PRACTICES.map((p) => new RegExp(`^${p}$`, 'i')), /Find a trainer near you/i]) {
            await expect(page.getByRole('heading', { name: h }).first(), `${h}`).toBeVisible({ timeout: 20000 });
        }
    });

    test('HFN-UK-PRC-002 | One LISTEN AUDIO per practice (5), each pointing to an mp3 that responds', async ({ page }) => {
        const hrefs = await listen(page).evaluateAll((as) => as.map((a) => a.href));
        expect(hrefs.length, 'LISTEN AUDIO links').toBe(PRACTICES.length);
        expect(new Set(hrefs).size, 'every practice has its own recording').toBe(PRACTICES.length);
        for (const h of hrefs) {
            expect(h).toMatch(/\.mp3$/i);
            const r = await page.request.get(h, { headers: { Range: 'bytes=0-1023' } });
            expect([200, 206], `${h}`).toContain(r.status());
        }
    });

    test('HFN-UK-PRC-003 | LISTEN AUDIO (Relaxation) PLAYS the recording (time advances)', async ({ page }) => {
        const href = await listen(page).first().getAttribute('href');
        // the link opens the bare mp3; play it in the page to prove the file is a playable recording
        const played = await page.evaluate(async (src) => {
            const a = new Audio(src); a.muted = true;
            await a.play();
            await new Promise((r) => setTimeout(r, 3000));
            const t = a.currentTime; a.pause(); return t;
        }, href);
        expect(played, 'audio time should advance').toBeGreaterThan(0.5);
    });

    test('HFN-UK-PRC-004 | Universal prayer "Read More" opens a working Universal Prayer page [DEF-UK-PRC-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-PRC-1', 'Practices: Universal prayer "Read More" links to https://heartfulness.org/uk/universal-prayer/, which redirects to https://www.heartfulness.uk/universal-prayer - a 404 page');
        const href = await page.getByRole('link', { name: 'Read More' }).first().getAttribute('href');
        const { status, url } = await H.finalStatus(page.request, href);
        expect(status, `${href} -> ${url}`).toBeLessThan(400);
    });

    test('HFN-UK-PRC-005 | "Click Here" (Find a trainer) opens the Heartspots page', async ({ page }) => {
        const link = page.getByRole('link', { name: 'Click Here' }).first();
        await H.scrollTo(link);
        const { url, status } = await H.followLink(page, link);
        expect(url).toMatch(/heartfulness\.uk\/heartspots\/?$/);
        expect(status).toBeLessThan(400);
    });
});

test.describe('Personal Trainer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'meditate-online'); });

    test('HFN-UK-PRC-020 | Personal Trainer shows "Meditate online", LOGIN TO MEDITATE ONLINE and Go Back To Home', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Meditate online' }).first()).toBeVisible();
        await expect(page.getByRole('link', { name: /LOGIN TO MEDITATE ONLINE/i }).first()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Go Back To Home' })).toHaveAttribute('href', /heartfulness\.uk\/?$/);
    });

    test('HFN-UK-PRC-021 | "Go Back To Home" returns to the uk home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'Go Back To Home' }), /heartfulness\.uk\/?$/, { goBack: false });
    });

    test('HFN-UK-PRC-022 | LOGIN TO MEDITATE ONLINE opens the Heartfulness sign-in page (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: /LOGIN TO MEDITATE ONLINE/i }).first();
        await expect(link).toHaveAttribute('target', '_blank');
        const opened = await H.verifyNewTab(page, link, /hfnauth\.heartfulness\.org|heartfulness\.org/, {
            inspect: async (tab) => {
                // the sign-in page must render a login form - not a Keycloak error page
                await expect(tab).toHaveTitle(/Sign in/i, { timeout: 30000 });
                // the sign-in page wording changed from "Signin with Email" to "Sign in with Email" (since 02-Dec-2026; both spellings accepted)
                await expect(tab.getByText(/Sign\s?in with Email/i).first()).toBeVisible({ timeout: 30000 });
                await expect(tab.getByText(/invalid|expired|error/i).filter({ visible: true })).toHaveCount(0);
            },
        });
        test.info().annotations.push({ type: 'note', description: `login page: ${opened.split('?')[0]}` });
    });
    // (signing in itself is out of scope for the uk suite)
});

test.describe('Group Sessions (Heartspots)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartspots'); });

    test('HFN-UK-HS-001 | Heartspots page loads (HTTP 200)', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'heartspots', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
    });

    test('HFN-UK-HS-002 | Heartspots shows the trainer / centre search [DEF-UK-HS-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-HS-1', 'Group Sessions / Heartspots page is EMPTY: it embeds https://heartfulness.org/uk/heartspots/, which redirects back to https://www.heartfulness.uk/heartspots - the page shows a copy of its own header inside the frame and no trainer / centre search');
        await H.waitForHydration(page);
        const frame = page.frameLocator('iframe').first();
        await expect(frame.locator('input[placeholder*="Location" i], input[placeholder*="Search" i]').first(), 'location search box').toBeVisible({ timeout: 20000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
