// HFN Books | 04 Footer - social, app badges, Useful Links, Insights, Celebrations, Subscriptions, Terms / Privacy
const { expect } = require('@playwright/test');
const B = require('./books');
const { H, T, KD } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Books | 04 Footer');

const footerLink = (page, name) => page.locator('footer').getByRole('link', { name: B.ci(name) }).first();

test.describe('Footer', () => {
    test.beforeEach(async ({ page }) => { await B.openBooks(page); await H.scrollTo(page.locator('footer').first()); });

    test(T('HFN-BK-FTR-001'), async ({ page }) => {
        for (const h of ['Social', 'Useful Links', 'Insights', 'Subscriptions']) {
            await expect(page.locator('footer').getByRole('heading', { name: B.ci(h) })).toBeVisible();
        }
    });

    test(T('HFN-BK-FTR-002'), async ({ page }) => {
        const expected = {
            LinkedIn: /linkedin\.com\/company\/heartfulness/, Facebook: /facebook\.com\/practiceheartfulness/, Twitter: /(twitter|x)\.com\/heartfulness/,
            Instagram: /instagram\.com\/heartfulness/, Whatsapp: /whatsapp\.com\/channel\//,
        };
        // the icons carry their name as text ("LinkedIn") but their accessible name differs - find them by text, check the URL
        const links = (await B.allLinks(page)).filter((l) => l.footer);
        for (const [name, url] of Object.entries(expected)) {
            const l = links.find((x) => x.text.toLowerCase() === name.toLowerCase());
            expect(l, `footer "${name}" link`).toBeTruthy();
            expect(l.url, name).toMatch(url);
            expect(l.target, `${name} opens in a new tab`).toBe('_blank');
        }
    });

    test(T('HFN-BK-FTR-003'), async ({ page }) => {
        const badge = page.locator('footer a[href*="heartfulness.app.link"]').filter({ visible: true }).first();
        await expect(badge).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, badge, /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com/);
    });

    test(T('HFN-BK-FTR-004'), async ({ page, request }) => {
        const expect_ = {
            Daaji: [/daaji\.org/, '_blank'], Kanha: [/heartfulness\.org\/kanha/, '_blank'], Donate: [/contributions\.heartfulness\.org/, '_blank'],
            Trainers: [/\/in-en\/heartspots/, ''], 'Daily Thought': [/\/subscriptions\/one-beautiful-thought/, ''],
        };
        const urls = [];
        for (const [name, [url, target]] of Object.entries(expect_)) {
            const l = footerLink(page, name);
            await expect(l, name).toHaveAttribute('href', url);
            expect(((await l.getAttribute('target')) || '').replace('_self', ''), `${name} target`).toBe(target);
            urls.push(await l.evaluate((a) => a.href));
        }
        expect(await B.failingUrls(request, urls)).toEqual([]);
        await H.verifyNewTab(page, footerLink(page, 'Kanha'), /heartfulness\.org\/kanha/);
    });

    test(T('HFN-BK-FTR-005'), async ({ page, request }) => {
        const names = ['Heartfulness Research', 'Heartfulness Magazine', 'Heartfulness Celebrations', /International Day of Yoga/];
        const urls = [];
        for (const n of names) {
            const l = page.locator('footer').getByRole('link', { name: n }).first();
            await expect(l, String(n)).toHaveAttribute('target', '_blank');
            urls.push(await l.evaluate((a) => a.href));
        }
        expect(await B.failingUrls(request, urls)).toEqual([]);
        await H.verifyNewTab(page, footerLink(page, 'Heartfulness Research'), /heartfulness\.org\/research/);
    });

    test(T('HFN-BK-FTR-006'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-BK-FTR-1'));
        const href = await footerLink(page, 'Heartfulness Celebrations').getAttribute('href');
        const m = href.match(/celebrations\/([a-z]{3})-(\d{4})/i);
        if (!m) return; // points to the celebrations index - fine
        const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        const linked = Number(m[2]) * 12 + MONTHS.indexOf(m[1].toLowerCase());
        const now = new Date();
        const age = now.getFullYear() * 12 + now.getMonth() - linked;
        expect(age, `Celebrations link ${href} is ${age} month(s) old`).toBeLessThanOrEqual(1);
    });

    test(T('HFN-BK-FTR-007'), async ({ page }) => {
        const subs = { 'Abhyasi Bulletin': /\/subscriptions\/abhyasi-bulletin/, 'One Beautiful Thought': /\/subscriptions\/one-beautiful-thought/,
            'Daily Reflection': /\/subscriptions\/daily-reflections/, Whispers: /\/subscriptions\/whispers/ };
        for (const [name, url] of Object.entries(subs)) {
            await B.openBooks(page);
            const l = footerLink(page, name);
            await H.scrollTo(l);
            expect(((await l.getAttribute('target')) || '').replace('_self', ''), `${name} opens in the same tab`).toBe('');
            const resp = page.waitForResponse((r) => r.request().isNavigationRequest() && url.test(r.url()), { timeout: 45000 }).catch(() => null);
            await l.click();
            await expect(page, name).toHaveURL(url, { timeout: 45000 });
            const r = await resp;
            if (r) expect(r.status(), `${name} page status`).toBeLessThan(400);
            await expect(page.locator('h1, h2').first(), `${name} page shows a heading`).toBeVisible();
        }
    });

    test(T('HFN-BK-FTR-008'), async ({ page }) => {
        await H.verifyNewTab(page, footerLink(page, 'Terms'), /\/in-en\/terms/);
        await H.verifyNewTab(page, footerLink(page, 'Privacy'), /\/in-en\/privacy-policy/);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
