// World Meditation Day | 01 Home page - hero, countdown, content, kindness counter, FAQ, pop-up form, Achievements, footer, languages, SEO, mobile.
const { expect } = require('@playwright/test');
const W = require('./wmd');
const { H, C, T, KD } = W;
const test = require('../Heartfulness.org/_shared/flow').createFlow('World Meditation Day | 01 Home page');
test.use({ actionTimeout: 15000 });

/** Hosts that refuse scripted requests: their links are judged by the address the new tab opens. */
const BOT_BLOCKED = [401, 403, 429, 999];

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await W.openHome(page); });

    test(T('WMD-HOME-001'), async ({ page }) => {
        const res = await W.openHome(page);
        expect(res.status()).toBe(200);
        expect(await page.title()).toMatch(/World Meditation Day/i);
        await expect(page.getByRole('heading', { name: 'World Meditation Day', exact: true }).first()).toBeVisible();
        await expect(page.getByText('Dec 21, 2026 - 8:00 PM (GMT+05:30)').first()).toBeVisible();
        await expect(page.getByRole('button', { name: /Register for free/i }).first()).toBeVisible();
        expect(await W.brokenImages(page), 'broken images').toEqual([]);
    });

    test(T('WMD-HOME-002'), async ({ page }) => {
        const read = async () => {
            const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
            const m = /(\d+)\s*DAYS\s*(\d+)\s*HOURS\s*(\d+)\s*MIN\s*(\d+)\s*SEC/i.exec(t);
            expect(m, 'countdown DAYS / HOURS / MIN / SEC').toBeTruthy();
            return m.slice(1).map(Number);
        };
        const [d, h, mi, s] = await read();
        const left = (Date.parse('2026-12-21T14:30:00Z') - Date.now()) / 1000; // 8:00 PM IST
        const shown = d * 86400 + h * 3600 + mi * 60 + s;
        expect(Math.abs(shown - left), `countdown ${d}d ${h}h ${mi}m ${s}s vs ${Math.round(left)} s left`).toBeLessThan(120);
        await expect.poll(async () => (await read()).join(':'), { message: 'countdown ticks', timeout: 6000 }).not.toBe([d, h, mi, s].join(':'));
    });

    test(T('WMD-HOME-003'), async ({ page }) => {
        const body = page.locator('body');
        for (const t of [/80\+\s*Years Of Transformation/i, /20M\+\s*Practitioners/i, /160\+\s*Countries/i]) await expect(body).toContainText(t);
    });

    test(T('WMD-HOME-004'), async ({ page }) => {
        for (const h of ['Why December 21 Matters', 'Heartfulness Guinness World Record Milestone', 'From Inner Stillness to Kindness in Action', 'Road to one billion acts of kindness',
            'About Heartfulness', 'Event Details', 'Frequently Asked Questions', 'What Happens When You Register:']) {
            const el = page.getByText(h, { exact: true }).filter({ visible: true }).first();
            await el.scrollIntoViewIfNeeded();
            await expect(el, h).toBeVisible();
        }
    });

    test(T('WMD-HOME-005'), async ({ page }) => {
        const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
        const m = /([\d,]+)\s*ACTS PLEDGED/i.exec(t);
        expect(m, 'ACTS PLEDGED counter').toBeTruthy();
        expect(Number(m[1].replace(/,/g, '')), 'acts pledged').toBeGreaterThan(0);
        expect(t).toMatch(/Season:\s*Nov 1, 2026\s*[–-]\s*Jan 31, 2027/);
        expect(t).toMatch(/Goal:\s*1,000,000,000/);
    });

    test(T('WMD-HOME-006'), async ({ page }) => {
        // the button of the Global Kindness Season section (the sticky bar has its own: WMD-HOME-014)
        const sec = page.locator('section').filter({ hasText: 'From Inner Stillness to Kindness in Action' }).first();
        const link = sec.getByRole('link', { name: 'Take the Pledge' }).first();
        await link.scrollIntoViewIfNeeded();
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, /df6nlxn40qi0v\.amplifyapp\.com|pledge/i, { timeout: 45000 });
        expect(page.url()).toMatch(/\/en\/?$/);
    });

    test(T('WMD-HOME-007'), async ({ page }) => {
        const link = page.getByRole('link', { name: 'Pasalo Palante' }).first();
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, /pasalopalante\.com/, { timeout: 45000 });
    });

    test(T('WMD-HOME-008'), async ({ page }) => {
        const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
        expect(t).toMatch(/When\s*:\s*Dec 21, 2026 - 8:00 PM \(GMT\+05:30\)/);
        expect(t).toMatch(/How Long\s*:\s*20 minutes/i);
        expect(t).toMatch(/Total time\s*:\s*approx 30 mins/i);
        expect(t).toMatch(/Where\s*:.*YouTube.*Kanha Shanti Van/i);
    });

    test(T('WMD-HOME-009'), async ({ page }) => {
        for (const [q, answer] of C.FAQ) {
            const btn = page.getByRole('button', { name: q });
            await btn.scrollIntoViewIfNeeded();
            const item = btn.locator('xpath=..');
            await btn.click();
            await expect(item, `FAQ answer: ${q}`).toContainText(answer, { timeout: 5000 });
        }
    });

    test(T('WMD-HOME-010'), async ({ page }) => {
        await page.getByRole('button', { name: /Register for free/i }).first().click();
        const pop = W.popup(page);
        await expect(pop).toBeVisible();
        await expect(pop.getByText('Reserve your spot for FREE')).toBeVisible();
        for (const n of ['firstName', 'email', 'city', 'whatsapp']) await expect(pop.locator(`input[name="${n}"]`), n).toBeVisible();
        await expect(pop.getByRole('button', { name: /Register For Free/i })).toBeVisible();
    });

    test(T('WMD-HOME-011'), async ({ page }) => {
        const hero = page.getByRole('button', { name: /Register for free/i }).first();
        const pop = W.popup(page);
        // close button (fixed: DEF-WMD-MODAL-1)
        await hero.click();
        await expect(pop).toBeVisible();
        const close = page.getByRole('button', { name: /Close registration form/i }).first();
        await expect(close, 'close button on the pop-up').toBeVisible();
        await close.click();
        await expect(pop, 'closed by the close button').toBeHidden({ timeout: 5000 });
        // Escape
        await hero.click();
        await expect(pop).toBeVisible();
        await page.keyboard.press('Escape');
        if (await pop.isVisible()) await close.click(); // Escape is a nice-to-have: the close button is the requirement
        await expect(pop).toBeHidden({ timeout: 5000 });
    });

    test(T('WMD-HOME-012'), async ({ page }) => {
        const errors = W.trackErrors(page);
        await W.openHome(page);
        await page.waitForTimeout(4000);
        // DEF-WMD-JS-1 fixed 2026-12-09
        expect(errors, 'JavaScript errors / failed site requests').toEqual([]);
    });
});

// Sticky bottom bar (appears after scrolling past the hero): Register for free + Take the Pledge.
// Only the buttons are checked - the pledge site itself is not tested (user's decision).
const stickyBar = (page) => page.getByRole('link', { name: 'Take the Pledge' }).locator('xpath=ancestor::div[contains(@class,"sticky")][1]').first();
async function showStickyBar(page) {
    await page.mouse.wheel(0, 1500);
    const bar = stickyBar(page);
    await expect(bar, 'sticky bar shown after scrolling').toBeVisible({ timeout: 10000 });
    return bar;
}

test.describe('Sticky bar - Register and Take the Pledge', () => {
    test.beforeEach(async ({ page }) => { await W.openHome(page); });

    test(T('WMD-HOME-013'), async ({ page }) => {
        await expect(stickyBar(page), 'no sticky bar at the top of the page').toBeHidden();
        const bar = await showStickyBar(page);
        await expect(bar).toContainText('World Meditation Day');
        await expect(bar).toContainText(/Join The Global Meditation For Peace On Dec 21, 2026/i);
        await expect(bar.getByText(/^Register for free$/i).first(), 'Register for free').toBeVisible();
        await expect(bar.getByRole('link', { name: 'Take the Pledge' }), 'Take the Pledge').toBeVisible();
    });

    test(T('WMD-HOME-014'), async ({ page }) => {
        const bar = await showStickyBar(page);
        const link = bar.getByRole('link', { name: 'Take the Pledge' });
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, /df6nlxn40qi0v\.amplifyapp\.com|pledge/i, { timeout: 45000 }); // URL only, tab closed
        expect(page.url(), 'the home page stays open').toMatch(/\/en\/?$/);
    });

    test(T('WMD-HOME-015'), async ({ page }) => {
        const bar = await showStickyBar(page);
        await bar.getByText(/^Register for free$/i).first().click();
        const pop = W.popup(page);
        await expect(pop, 'registration pop-up').toBeVisible({ timeout: 10000 });
        await expect(pop.locator('input[name="firstName"]')).toBeVisible();
        await page.getByRole('button', { name: /Close registration form/i }).first().click();
        await expect(pop).toBeHidden({ timeout: 5000 });
    });
});

test.describe('Header, Achievements and footer', () => {
    test.beforeEach(async ({ page }) => { await W.openHome(page); });

    test(T('WMD-HDR-001'), async ({ page }) => {
        await page.getByRole('button', { name: 'WMD Achievements' }).click();
        const item = page.getByRole('menuitem', { name: 'WMD 2025' });
        await expect(item).toBeVisible();
        await item.click();
        await expect(page).toHaveURL(/\/en\/achievement\/?$/, { timeout: 45000 });
        await expect(page.getByText('One World, One Heart').first()).toBeVisible({ timeout: 30000 });
    });

    test(T('WMD-ACH-001'), async ({ page }) => {
        const res = await H.gotoWithRetry(page, C.ACH, 90000);
        expect(res.status()).toBe(200);
        await expect(page.getByRole('heading', { name: 'One World, One Heart' })).toBeVisible({ timeout: 30000 });
        const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
        expect(t).toMatch(/Guinness World Record/i);
        for (const s of [/20M\+\s*Global Meditators/i, /174\s*Countries Participated/i, /20 Min\s*Continuous Meditation/i]) expect(t).toMatch(s);
        await expect(page.getByRole('heading', { name: 'Featured in Media' })).toBeVisible();
        expect(await W.brokenImages(page), 'broken images').toEqual([]);
    });

    test(T('WMD-ACH-002'), async ({ page, request }) => {
        await H.gotoWithRetry(page, C.ACH, 90000);
        const links = page.getByRole('link', { name: 'Read more' });
        await expect(links.first()).toBeVisible({ timeout: 30000 });
        const list = await links.evaluateAll((as) => as.map((a) => ({ href: a.href, target: a.target })));
        expect(list.length, 'media links').toBeGreaterThanOrEqual(4);
        const bad = [];
        for (const l of list) {
            if (l.target !== '_blank') bad.push(`${l.href}: not a new tab`);
            const s = await H.linkStatus(request, l.href);
            if (s >= 400 && !BOT_BLOCKED.includes(s)) bad.push(`${l.href}: HTTP ${s}`);
        }
        expect(bad, 'media links').toEqual([]);
    });

    test(T('WMD-ACH-003'), async ({ page }) => {
        await H.gotoWithRetry(page, C.ACH, 90000);
        await expect(page.getByRole('heading', { name: 'One World, One Heart' })).toBeVisible({ timeout: 30000 });
        H.knownDefect(test, ...KD('DEF-WMD-SEO-1'));
        expect((await page.title()).trim(), 'page title').not.toBe('');
    });

    test(T('WMD-FTR-001'), async ({ page }) => {
        const footer = W.footer(page);
        await footer.scrollIntoViewIfNeeded();
        const bad = [];
        for (const [name, re] of [['About', /heartfulness\.org\/in-en\/about-heartfulness/], ['Privacy', /heartfulness\.org\/in-en\/privacy-policy/], ['Contact', /heartfulness\.org\/in-en\/connect-with-us/]]) {
            const link = footer.getByRole('link', { name, exact: true });
            await expect(link, name).toHaveAttribute('target', '_blank');
            await H.verifyNewTab(page, link, re, { timeout: 45000 }).catch((e) => bad.push(`${name}: ${e.message.split('\n')[0]}`));
        }
        expect(bad).toEqual([]);
        expect(page.url()).toMatch(/\/en\/?$/);
    });

    test(T('WMD-FTR-002'), async ({ page }) => {
        const footer = W.footer(page);
        await footer.scrollIntoViewIfNeeded();
        const bad = [];
        for (const [host, re] of [['twitter.com/heartfulness', /(twitter|x)\.com\/heartfulness/i], ['facebook.com/practiceheartfulness', /facebook\.com\/practiceheartfulness/i],
            ['instagram.com/heartfulness', /instagram\.com\/(accounts\/login.*)?heartfulness/i], ['youtube.com/@heartfulness', /youtube\.com\/@heartfulness|consent\.youtube\.com/i]]) {
            const link = footer.locator(`a[href*="${host}"]`).first();
            await expect(link, host).toHaveAttribute('target', '_blank');
            // icon links: activate the link itself (same as a user's click on the drawn icon)
            const clickable = { click: () => link.evaluate((e) => e.click()), evaluate: (fn) => link.evaluate(fn) };
            await H.verifyNewTab(page, clickable, re, { timeout: 45000 }).catch((e) => bad.push(`${host}: ${e.message.split('\n')[0]}`));
        }
        expect(bad).toEqual([]);
    });

    test(T('WMD-FTR-003'), async ({ page }) => {
        const footer = W.footer(page);
        const faq = footer.getByText('FAQ', { exact: true });
        await faq.scrollIntoViewIfNeeded();
        await expect(faq).toBeVisible();
        H.knownDefect(test, ...KD('DEF-WMD-FTR-1'));
        await expect(footer.getByRole('link', { name: 'FAQ', exact: true }), 'FAQ is a link').toHaveCount(1, { timeout: 3000 });
    });

    test(T('WMD-FTR-004'), async ({ page }) => {
        await expect(W.footer(page)).toContainText('© 2026 Heartfulness Institute');
    });
});

test.describe('Languages, SEO and mobile', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });
    C.LANGS.forEach((l, i) => test(T(`WMD-LANG-00${i + 1}`), async ({ page }) => {
        const res = await W.openHome(page, `/${l.code}/`);
        expect(res.status(), `/${l.code}/ status`).toBe(200);
        await expect(W.mainForm(page).locator('input[name="firstName"]')).toBeVisible();
        H.knownDefect(test, ...KD('DEF-WMD-LANG-1'));
        expect(await page.getAttribute('html', 'lang'), '<html lang>').toBe(l.code);
        await expect(page.locator('h1').first(), `heading in ${l.name}`).toHaveText(l.h1, { timeout: 3000 });
    }));

    test(T('WMD-SEO-001'), async ({ page }) => {
        await W.openHome(page);
        const m = await page.evaluate(() => ({ desc: document.querySelector('meta[name=description]')?.content || '', og: document.querySelector('meta[property="og:image"]')?.content || '', h1: document.querySelectorAll('h1').length }));
        expect(m.desc.length, 'meta description').toBeGreaterThan(50);
        expect(m.og, 'og:image').toMatch(/^https:\/\/.+\.(jpe?g|png|webp)/i);
        H.knownDefect(test, ...KD('DEF-WMD-SEO-2'));
        expect(m.h1, 'number of <h1>').toBe(1);
    });

    test(T('WMD-MOB-001'), async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        try {
            await W.openHome(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'sideways overflow (px)').toBeLessThanOrEqual(1);
            await expect(page.getByRole('button', { name: /Register for free/i }).first()).toBeVisible();
            const form = W.mainForm(page);
            await W.fill(form, { name: 'Qa Mobile' });
            await expect(W.field(form, 'firstName')).toHaveValue('Qa Mobile');
        } finally {
            await page.setViewportSize({ width: 1280, height: 720 });
        }
    });

    test(T('WMD-MOB-002'), async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        try {
            await H.gotoWithRetry(page, C.ACH, 90000);
            await expect(page.getByRole('heading', { name: 'One World, One Heart' })).toBeVisible({ timeout: 30000 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'sideways overflow (px)').toBeLessThanOrEqual(1);
        } finally {
            await page.setViewportSize({ width: 1280, height: 720 });
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
