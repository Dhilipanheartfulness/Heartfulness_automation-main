// HFN HeartSpots | 04 Header, footer, sign in, health, SEO, mobile.
// Links to other sites: destination / new-tab URL only - those sites are not tested.
require('dotenv').config();
const { expect } = require('@playwright/test');
const S = require('./hs');
const { H, C, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN HeartSpots | 04 Header and footer');
test.use({ actionTimeout: 15000 }); // no browser location: location access is blocked on the test PCs

/** HTTP status of a page (GET, redirects followed). */
async function status(page, url) {
    for (let i = 0; i < 2; i++) {
        const r = await page.request.get(url, { timeout: 45000, maxRedirects: 10 }).catch(() => null);
        if (r) return r.status();
    }
    return 0;
}

/** Open a header menu (PrimeReact menubar - click) and return its visible items: [{ text, href, target }]. */
async function menu(page, name) {
    await page.getByRole('menuitem', { name, exact: true }).click();
    const items = page.locator('.p-submenu-list a').filter({ visible: true });
    await expect(items.first(), `${name} menu`).toBeVisible({ timeout: 10000 });
    return items.evaluateAll((as) => as.map((a) => ({ text: a.innerText.trim(), href: a.href, target: a.target })));
}

/** bad = missing / wrong link; dead = right link but the page does not open (0 = host not found). */
async function checkMenu(page, name) {
    const items = await menu(page, name);
    const bad = [];
    const dead = [];
    for (const [text, re] of C.MENUS[name]) {
        const it = items.find((x) => x.text === text);
        if (!it) { bad.push(`${text}: missing`); continue; }
        if (!re.test(it.href)) { bad.push(`${text}: ${it.href}`); continue; }
        const st = await status(page, it.href);
        if (st >= 400 || st === 0) dead.push(`${text}: ${it.href} -> ${st || 'host not found'}`);
    }
    return { items, bad, dead };
}

const footer = (page) => page.locator('footer').last();
/** Menu bar entries (each menuitem IS the link): [{ text, href, target }]. */
const menuLinks = (page) => page.getByRole('menuitem').evaluateAll((ms) => ms.map((m) => ({ text: m.innerText.trim(), href: m.href || '', target: m.target || '' })));
async function footerLinks(page) {
    return footer(page).locator('a').evaluateAll((as) => as.map((a) => ({ text: (a.innerText || a.getAttribute('aria-label') || (a.querySelector('img') || {}).alt || '').trim(), href: a.href, raw: a.getAttribute('href'), target: a.target })));
}

test.describe('Header menus', () => {

    test(T('HS-HDR-001'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const logo = page.getByRole('banner').getByRole('link').filter({ has: page.locator('img') }).first();
        await expect(logo).toHaveAttribute('href', /new\.staging\.heartfulness\.org\/en\/?$/);
        const href = await logo.evaluate((a) => a.href);
        H.knownDefect(test, ...KD('DEF-HS-LINK-3'));
        expect(await status(page, href), `${href} opens (0 = host not found)`).toBeGreaterThanOrEqual(200);
    });

    test(T('HS-HDR-002'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const { bad, dead } = await checkMenu(page, 'ABOUT');
        expect(bad, 'ABOUT items and links').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HS-LINK-3'));
        expect(dead, 'pages that do not open').toEqual([]);
    });

    test(T('HS-HDR-003'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const { bad, dead } = await checkMenu(page, 'EXPLORE');
        expect(bad, 'EXPLORE items and links').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HS-LINK-3'));
        expect(dead, 'pages that do not open').toEqual([]);
    });

    test(T('HS-HDR-004'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const { items, bad, dead } = await checkMenu(page, 'INSIGHTS');
        expect(bad, 'INSIGHTS items and links').toEqual([]);
        const newTab = items.filter((x) => x.text !== 'Books');
        expect(newTab.filter((x) => x.target !== '_blank').map((x) => x.text), 'INSIGHTS items open in a new tab').toEqual([]);
        const books = items.find((x) => x.text === 'Books');
        expect(books, 'Books item').toBeTruthy();
        H.knownDefect(test, ...KD('DEF-HS-LINK-3'));
        expect(dead, 'pages that do not open').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HS-LINK-1'));
        expect(books.href, 'Books link').not.toMatch(/#$/);
    });

    test(T('HS-HDR-005'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const links = await menuLinks(page);
        const events = links.find((l) => l.text === 'EVENTS');
        expect(events && events.href, 'EVENTS link').toMatch(/new\.staging\.heartfulness\.org\/global\/events/);
        const donate = page.getByRole('menuitem', { name: 'DONATE', exact: true });
        await expect(donate).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, donate, /(donations|contributions)\.heartfulness\.org/, { timeout: 45000 }); // URL only - nothing donated
        H.knownDefect(test, ...KD('DEF-HS-LINK-3'));
        expect(await status(page, events.href), `${events.href} opens (0 = host not found)`).toBeGreaterThanOrEqual(200);
        expect(await status(page, events.href)).toBeLessThan(400);
    });

});

test.describe('GLOBAL and sign in', () => {
    test(T('HS-HDR-006'), async ({ page }) => {
        await S.openHome(page, { results: false });
        await page.getByRole('button', { name: 'GLOBAL', exact: true }).click();
        for (const r of ['ENGLISH', 'UK', 'US', 'हिंदी', 'తెలుగు', 'FR']) await expect(page.getByText(r, { exact: true }).filter({ visible: true }).first(), r).toBeVisible({ timeout: 10000 });
    });

    test(T('HS-HDR-008'), async ({ page }) => {
        await S.openHome(page, { results: false });
        await page.getByRole('button', { name: 'SIGN IN', exact: true }).click();
        await page.waitForURL(/hfnauth\.qa\.heartfulness\.org/, { timeout: 45000 });
        for (const o of ['Sign in with phone number', 'Sign in with Email', 'Sign in with Google', 'Sign in with Apple']) await expect(page.getByText(o).first(), o).toBeVisible({ timeout: 20000 });
        await expect(page.getByText(/Sign up/i).first()).toBeVisible();
        test.skip(!process.env.HFN_EMAIL || !process.env.HFN_PASSWORD, 'HFN_EMAIL / HFN_PASSWORD not set in .env - login page checked, login skipped');
        await page.getByText('Sign in with Email').click();
        await H.submitKeycloakLogin(page, process.env.HFN_EMAIL, process.env.HFN_PASSWORD);
        await page.waitForURL(/heartspots\.staging\.heartfulness\.org/, { timeout: 90000 });
        await expect(page.getByRole('button', { name: 'SIGN IN', exact: true }), 'signed in').toBeHidden({ timeout: 30000 });
        await S.locationBox(page).waitFor({ timeout: 45000 });
        const toast = page.getByRole('alert').filter({ hasText: 'Location Access' });
        if (await toast.isVisible().catch(() => false)) await toast.getByRole('button').first().click().catch(() => {});
        await S.searchBase(page); // finder still works when signed in
    });

});

test.describe('Footer', () => {
    test(T('HS-FTR-001'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const links = await footerLinks(page);
        const want = { LinkedIn: /linkedin\.com/, Facebook: /facebook\.com/, Twitter: /(twitter|x)\.com/, Instagram: /instagram\.com/, Whatsapp: /whatsapp\.com/ };
        const bad = [];
        for (const [name, re] of Object.entries(want)) {
            const l = links.find((x) => re.test(x.href));
            if (!l) bad.push(`${name}: missing`); else if (l.target !== '_blank') bad.push(`${name}: not a new tab`);
        }
        expect(bad).toEqual([]);
    });

    test(T('HS-FTR-002'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const apps = (await footerLinks(page)).filter((x) => /heartfulness\.app\.link/.test(x.href));
        expect(apps.length, 'Google Play + App Store badges').toBeGreaterThanOrEqual(2);
        expect(apps.filter((x) => x.target !== '_blank'), 'badges open a new tab').toEqual([]);
    });

    test(T('HS-FTR-003'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const links = await footerLinks(page);
        const want = { Daaji: /daaji\.org/, Kanha: /heartfulness\.org\/kanha/, Trainers: /heartspots/, Donate: /donations\.heartfulness\.org/, 'Heartfulness Research': /heartfulness\.org\/research/,
            'Heartfulness Magazine': /heartfulness\.org\/magazine/, 'Heartfulness Celebrations': /heartfulness\.org\/.*celebrations/, 'Vraj Vaibhav Abhiyan': /vrajvaibhav\.org/ };
        const bad = [];
        const dead = [];
        for (const [name, re] of Object.entries(want)) {
            const l = links.find((x) => x.text === name);
            if (!l) { bad.push(`${name}: missing`); continue; }
            if (!re.test(l.href)) { bad.push(`${name}: ${l.raw}`); continue; }
            if (/donations\./.test(l.href)) continue; // donation site: link only, never opened
            const st = await status(page, l.href);
            if (st >= 400 || st === 0) dead.push(`${name}: ${l.href} -> ${st || 'host not found'}`);
        }
        expect(bad, 'footer links').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HS-LINK-3'));
        expect(dead, 'footer pages that do not open').toEqual([]);
    });

    test(T('HS-FTR-004'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const links = await footerLinks(page);
        const found = ['Terms', 'Privacy'].map((n) => links.find((x) => x.text === n));
        expect(found.every(Boolean), 'Terms and Privacy links').toBe(true);
        H.knownDefect(test, ...KD('DEF-HS-LINK-2'));
        const bad = [];
        for (const l of found) { const st = await status(page, l.href); if (st >= 400 || st === 0) bad.push(`${l.text}: ${l.href} answers ${st}`); }
        expect(bad).toEqual([]);
    });

    test(T('HS-FTR-005'), async ({ page }) => {
        await S.openHome(page, { results: false });
        await expect(footer(page)).toContainText(new RegExp(`©\\s*${new Date().getFullYear()}\\s*Heartfulness\\s*-\\s*All rights reserved`));
    });

});

test.describe('Health, SEO and mobile', () => {
    test(T('HS-TECH-001'), async ({ page }) => {
        const errs = S.trackOwnErrors(page);
        await S.openHome(page);
        await page.waitForTimeout(3000);
        H.knownDefect(test, ...KD('DEF-HS-CFG-1'));
        expect([...new Set(errs)], 'failing requests to the HeartSpots site').toEqual([]);
    });

    test(T('HS-SEO-001'), async ({ page }) => {
        await S.openHome(page, { results: false });
        const desc = await page.locator('meta[name=description]').getAttribute('content').catch(() => null);
        expect(desc, 'meta description present').toBeTruthy();
        expect(await page.locator('html').getAttribute('lang')).toBe('en');
        H.knownDefect(test, ...KD('DEF-HS-SEO-1'));
        expect(await page.title(), 'page title').toMatch(/Heart ?spots|Trainer|Meditation Cent/i);
    });

    test(T('HS-MOB-001'), async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await S.openHome(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scrolling').toBeLessThanOrEqual(392);
        await page.locator('.p-menubar-button').first().click();
        for (const m of ['ABOUT', 'EXPLORE', 'INSIGHTS', 'EVENTS', 'DONATE']) await expect(page.getByRole('menuitem', { name: m, exact: true }), m).toBeVisible();
        await page.locator('.p-menubar-button').first().click();
        await expect(S.searchBtn(page)).toBeVisible();
        await S.trainersTab(page).click();
        await expect.poll(async () => (await S.trainerCards(page)).length, { message: 'trainer cards on mobile', timeout: 15000 }).toBeGreaterThan(0);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
