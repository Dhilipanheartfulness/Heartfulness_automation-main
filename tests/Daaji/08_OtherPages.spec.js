// Daaji.org | 08 Other pages: Heartificial Intelligence, Masterclass (sessions, Register, Join Now, 15 FAQs), Live Sessions,
// Public Appearances, Gallery, Terms of Use, Privacy and Cookie Policy (15 sections + anchor), 404 page.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 08 Other pages');

/** Expand / collapse every accordion question of the page (aria-expanded buttons outside the header). */
async function accordions(page, min) {
    const qs = page.locator('button[aria-expanded]').filter({ visible: true }).filter({ hasNot: page.locator('xpath=ancestor::header') });
    const n = await qs.count();
    expect(n, 'questions / sections').toBeGreaterThanOrEqual(min);
    for (let i = 0; i < n; i++) {
        const q = qs.nth(i);
        const name = (await q.innerText()).trim().slice(0, 40);
        await q.scrollIntoViewIfNeeded();
        const was = await q.getAttribute('aria-expanded');
        await q.click();
        await expect(q, `${name}: toggles`).toHaveAttribute('aria-expanded', was === 'true' ? 'false' : 'true');
        const panel = await q.getAttribute('aria-controls');
        if (panel && was !== 'true') await expect(page.locator(`[id="${panel}"]`), `${name}: answer shown`).toBeVisible();
        await q.click();
        await expect(q, `${name}: toggles back`).toHaveAttribute('aria-expanded', was || 'false');
    }
    return n;
}

test.describe('Other pages', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('DJ-HI-001'), async ({ page }) => {
        await DJ.open(page, '/heartificial-intelligence');
        await expect(page).toHaveTitle(/Heartificial Intelligence/);
        await expect(page.getByRole('heading', { level: 1, name: 'Heartificial Intelligence' })).toBeVisible();
        expect((await page.locator('body').innerText()).length, 'article text').toBeGreaterThan(1500);
        await DJ.clickTo(page, DJ.breadcrumb(page).getByRole('link', { name: 'Home' }), '/');
    });

    test(T('DJ-HI-002'), async ({ page }) => {
        await DJ.open(page, '/heartificial-intelligence');
        const l = page.locator('a[target="_blank"]').filter({ hasText: /heartfulness\.org/ }).filter({ visible: true }).first();
        await DJ.newTab(page, l, /heartfulness\.org\/.*masterclass/);
    });

    test(T('DJ-MC-001'), async ({ page }) => {
        await DJ.open(page, '/masterclass');
        for (const h of [/A Free 3-Day Heartfulness Masterclass, Guided by Daaji/, /What You.ll Learn/, /Session 1 - Expand Consciousness/, /Session 2 - Simplify/, /Session 3 - Connect with your Inner Self/, /Transform Your Life/, /Perfect for you if/, /^FAQs$/]) {
            await expect(DJ.heading(page, h), String(h)).toBeVisible({ timeout: 20000 });
        }
        expect(await DJ.brokenImages(page), 'broken images').toEqual([]);
    });

    test(T('DJ-MC-002'), async ({ page, request }) => {
        await DJ.open(page, '/masterclass');
        const reg = page.getByRole('link', { name: 'Register', exact: true }).filter({ visible: true }).first();
        const href = await reg.evaluate((a) => a.href);
        expect(href).toMatch(/heartfulness\.org\/.*masterclass/);
        expect(await H.linkStatus(request, href)).toBeLessThan(400);
        if ((await reg.getAttribute('target')) === '_blank') return DJ.newTab(page, reg, /heartfulness\.org\/.*masterclass/);
        await reg.click();
        await expect(page).toHaveURL(/heartfulness\.org\/.*masterclass/, { timeout: 60000 });
    });

    test(T('DJ-MC-003'), async ({ page }) => {
        await DJ.open(page, '/masterclass');
        const hrefs = await page.getByRole('link', { name: 'Join Now', exact: true }).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(hrefs.length, 'Join Now buttons (one per session)').toBe(3);
        test.info().annotations.push({ type: 'links', description: hrefs.join(' | ') });
        for (const h of hrefs) {
            expect(h, 'session video').toMatch(/youtu\.be\/[\w-]{6,}|youtube\.com\/watch\?v=[\w-]{6,}/);
            await DJ.open(page, '/masterclass');
            const l = page.locator(`a[href="${h}"]`).filter({ visible: true }).first();
            if ((await l.getAttribute('target')) === '_blank') { await DJ.newTab(page, l, /youtube\.com|youtu\.be/); continue; }
            await l.click();
            await expect(page, h).toHaveURL(/youtube\.com\/(watch|embed)|consent\.youtube\.com|youtu\.be/, { timeout: 60000 });
        }
    });

    test(T('DJ-MC-004'), async ({ page }) => {
        await DJ.open(page, '/masterclass');
        expect(await accordions(page, 15)).toBe(15);
    });

    test(T('DJ-LIVE-001'), async ({ page }) => {
        const res = await DJ.open(page, '/live-sessions');
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle(/Live Sessions/);
        await expect(DJ.heading(page, /^Coming Soon/)).toBeVisible();
    });

    test(T('DJ-PUBAPP-001'), async ({ page }) => {
        const res = await DJ.open(page, '/public-appearance-travel-schedule');
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle(/Public Appearances/);
        await expect(DJ.heading(page, /^Coming Soon/)).toBeVisible();
    });

    test(T('DJ-GAL-001'), async ({ page }) => {
        await DJ.open(page, '/gallery');
        await expect(DJ.heading(page, /^Gallery$/)).toBeVisible();
        await DJ.scrollAll(page);
        const photos = () => page.evaluate(() => [...document.images].filter((i) => !i.closest('header') && !i.closest('footer')).map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0 })));
        // photos load lazily (large files): wait until all have loaded; a photo that never loads is reported below
        await expect.poll(async () => (await photos()).every((i) => i.ok), { timeout: 45000, message: 'gallery photos loaded' }).toBeTruthy().catch(() => {});
        const imgs = await photos();
        expect(imgs.length, 'gallery photos').toBeGreaterThan(2);
        // still loading on a slow moment is not broken: broken = the photo file itself does not answer
        const notLoaded = imgs.filter((i) => !i.ok).map((i) => i.src);
        const st = await DJ.statuses(page.request, notLoaded);
        expect(notLoaded.filter((s) => st[s] !== 'bot' && (st[s] === 0 || st[s] >= 400)).map((s) => `${s} -> ${st[s]}`), 'broken photos').toEqual([]);
    });

    test(T('DJ-TERMS-001'), async ({ page }) => {
        await DJ.open(page, '/terms-of-use');
        await expect(page).toHaveTitle(/^Terms of Use \| Daaji\.org/);
        await expect(DJ.heading(page, /^Terms of Use$/)).toBeVisible();
        await expect(page.getByText(/1\.\s*INTRODUCTION/).first()).toBeVisible();
        expect((await page.locator('body').innerText()).length, 'terms text').toBeGreaterThan(3000);
    });

    test(T('DJ-PRIV-001'), async ({ page }) => {
        await DJ.open(page, '/privacy-policy');
        await expect(page).toHaveTitle(/^Privacy Policy \| Daaji\.org/);
        await expect(DJ.heading(page, /^Privacy and Cookie Policy$/)).toBeVisible();
        expect(await accordions(page, 15)).toBeGreaterThanOrEqual(15);
        const anchor = page.locator('a[href="#who-we-share"]').filter({ visible: true }).first();
        if (await anchor.count()) {
            await anchor.click();
            await expect(page).toHaveURL(/#who-we-share$/);
            // the link's target must exist on the page (DEF-DJ-PRIV-1: it does not)
            if (!(await page.locator('#who-we-share, [name="who-we-share"]').count())) H.knownDefect(test, ...KD('DEF-DJ-PRIV-1'));
            await expect(page.locator('#who-we-share, [name="who-we-share"]').first(), 'section the link jumps to').toBeInViewport({ timeout: 10000 });
        } else test.info().annotations.push({ type: 'note', description: 'anchor link to #who-we-share not visible (inside a closed section)' });
    });

    test(T('DJ-404-001'), async ({ page }) => {
        const res = await DJ.goto(page, C.u('/no-such-page-' + Date.now()));
        expect(res.status(), 'HTTP status of a missing page').toBe(404);
        await expect(page).toHaveTitle(/Page Not Found/);
        await expect(page.getByText('404').first()).toBeVisible();
        await expect(page.getByText(/couldn.t find the page/)).toBeVisible();
        await H.waitForHydration(page, 'header button', 30000);
        await DJ.clickTo(page, page.getByRole('link', { name: 'Back to Home' }), '/');
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
