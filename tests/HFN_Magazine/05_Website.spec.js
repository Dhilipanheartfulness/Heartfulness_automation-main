// HFN Magazine | 05 Heartfulness Magazine website (awsstaging.heartfulness.org/magazine): home page, top links, category menu,
// editions, articles, load more, subscribe buttons, search, language switch, social / footer links, logo, subscribe tabs.
// Article / edition content changes - the tests read what the page shows, they never hard-code titles.
const { expect } = require('@playwright/test');
const M = require('./mag');
const { H, C, T } = M;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Magazine | 05 Website');
test.use({ actionTimeout: 20000 });

const HOME = C.m('');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
async function openHome(page) {
    const res = await H.gotoWithRetry(page, HOME, 90000);
    await expect(page.locator('a.nav-link', { hasText: 'PRACTICE' }).first()).toBeVisible({ timeout: 60000 });
    await page.waitForTimeout(1500);
    return res;
}
const topLink = (page, name) => page.locator('a', { hasText: new RegExp(`^${name}$`, 'i') }).filter({ visible: true }).first();
const navLink = (page, name) => page.locator('a.nav-link', { hasText: new RegExp(`^${esc(name)}$`, 'i') }).filter({ visible: true }).first();
const footerLink = (page, name) => page.locator('a[class*="footer_"]', { hasText: new RegExp(`^${esc(name)}$`, 'i') }).first();
const visibleHeadings = (page, sel = 'h1,h2') => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetWidth).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean), sel);
/** Article links (magazine/<slug>) visible on the page. */
const articleLinks = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].filter((a) => a.offsetWidth && /\/magazine\/(en\/)?[a-z0-9-]+\/?$/.test(new URL(a.href).pathname)
    && !/\/magazine\/(en\/)?(category|editions|subscribe|contact-us|contribute|donate-to-heartfulness-magazine|terms-of-use|privacy-policy|hi|ta|te|kn|en)\/?$/.test(new URL(a.href).pathname)
    && !/\/category\//.test(a.href)).map((a) => a.href))]);

test.describe('Magazine website', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('MAG-WEB-001'), async ({ page }) => {
        const errs = H.trackPageErrors(page);
        const res = await openHome(page);
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle('Heartfulness Magazine: Meditation, Wellness and Spiritual Life');
        await expect(page.locator('a[href="/magazine"] img[alt="logo"]').first()).toBeVisible();
        for (const t of ['CONTACT US', 'CONTRIBUTE', 'SUBSCRIBE', 'DONATE']) await expect(topLink(page, t), t).toBeVisible();
        for (const t of [...C.CATEGORIES, 'EDITIONS']) await expect(navLink(page, t), t).toBeVisible();
        await expect(page.getByRole('button', { name: 'Type here to Search' })).toBeVisible();
        expect((await articleLinks(page)).length, 'articles on the home page').toBeGreaterThan(5);
        await H.loadLazyContent(page);
        const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc && !/^data:/.test(i.currentSrc)).map((i) => i.currentSrc));
        expect(broken, 'broken images').toEqual([]);
        expect(errs.filter((e) => e.startsWith('pageerror')), 'JavaScript errors').toEqual([]);
    });

    test(T('MAG-WEB-002'), async ({ page }) => {
        const pages = [
            ['CONTACT US', /\/magazine\/(en\/)?contact-us/, /We would love to hear from you/],
            ['CONTRIBUTE', /\/magazine\/(en\/)?contribute/, /Contribution Guidelines/],
            ['SUBSCRIBE', /\/magazine\/(en\/)?subscribe\/print-subscription/, /Heartfulness Magazine Print Subscription/],
            ['DONATE', /\/magazine\/(en\/)?donate-to-heartfulness-magazine/, /Donate to\s*Heartfulness magazine/i],
        ];
        for (const [name, url, heading] of pages) {
            await openHome(page);
            expect(await topLink(page, name).getAttribute('target'), `${name} opens in the same tab`).toBeNull();
            await topLink(page, name).click();
            await expect(page, name).toHaveURL(url, { timeout: 45000 });
            await expect(page.locator('h1,h2,h3').filter({ hasText: heading }).first(), `${name} page heading`).toBeVisible({ timeout: 45000 });
        }
    });

    test(T('MAG-WEB-003'), async ({ page }) => {
        await openHome(page);
        for (const cat of C.CATEGORIES) {
            const slug = cat.toLowerCase().replace(/\s+/g, '-');
            await navLink(page, cat).click();
            await expect(page, cat).toHaveURL(new RegExp(`/magazine/category/${slug}/?$`), { timeout: 45000 });
            await expect(page.locator('h1').filter({ hasText: new RegExp(`^${cat}$`, 'i') }).first(), `${cat} heading`).toBeVisible({ timeout: 45000 });
            await expect(page.locator('h2').filter({ hasText: new RegExp(`Home\\s*›\\s*${cat}`, 'i') }).first(), `${cat} breadcrumb`).toBeVisible();
        }
    });

    test(T('MAG-WEB-004'), async ({ page }) => {
        test.setTimeout(240000);
        const empty = [];
        for (const cat of C.CATEGORIES) {
            const slug = cat.toLowerCase().replace(/\s+/g, '-');
            await H.gotoWithRetry(page, C.m('/category/' + slug), 90000);
            await expect(page.locator('h1').first(), cat).toBeVisible({ timeout: 45000 });
            await expect(page.getByText('Latest Post', { exact: true }).first(), `${cat}: Latest Post`).toBeVisible();
            await page.waitForTimeout(3000);
            await H.loadLazyContent(page);
            if (!(await articleLinks(page)).length) empty.push(cat);
        }
        H.knownDefect(test, ...C.KD('DEF-MAG-CAT-1'));
        expect(empty, 'category pages without any article').toEqual([]);
    });

    test(T('MAG-WEB-005'), async ({ page }) => {
        await openHome(page);
        await navLink(page, 'EDITIONS').click();
        await expect(page).toHaveURL(/\/magazine\/editions\/?$/, { timeout: 45000 });
        await expect(page.getByText('Available in PRINT & DIGITAL versions').first()).toBeVisible({ timeout: 45000 });
        await expect(page.getByText(/VOLUME \d+/i).first()).toBeVisible();
        const ed = page.locator('a[href*="/magazine/editions/"]').filter({ hasText: /\w/ }).first();
        await expect(ed).toBeVisible();
        const href = await ed.getAttribute('href');
        const label = (await ed.innerText()).replace(/\s+/g, ' ').trim();
        await ed.click();
        await expect(page, `edition ${label}`).toHaveURL(new RegExp(esc(href.replace(/^https?:\/\/[^/]+/, '')) + '/?$'), { timeout: 45000 });
        expect(await H.loadStatus(page.request, page.url()), 'edition page status').toBeLessThan(400);
        await expect(page.locator('body')).not.toContainText(/This page has been permanently removed|not available in/);
    });

    test(T('MAG-WEB-006'), async ({ page }) => {
        await openHome(page);
        const rm = page.locator('a').filter({ hasText: /^READ\s?MORE$/i }).filter({ visible: true }).first();
        await expect(rm, 'READ MORE').toBeVisible();
        const href = await rm.getAttribute('href');
        await rm.click();
        await expect(page).toHaveURL(new RegExp(esc(new URL(href, HOME).pathname) + '/?$'), { timeout: 45000 });
        const h1 = page.locator('h1').filter({ visible: true }).first();
        await expect(h1).toBeVisible({ timeout: 45000 });
        expect((await h1.innerText()).trim().length, 'article title').toBeGreaterThan(3);
        await expect(page.locator('body'), 'author / date line').toContainText(/(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}/);
        await expect(page.locator('body'), 'breadcrumb').toContainText(/Home\s*›/);
    });

    test(T('MAG-WEB-007'), async ({ page }) => {
        await openHome(page);
        const more = page.getByRole('button', { name: /LOAD MORE/i });
        await H.scrollTo(more);
        const before = (await articleLinks(page)).length;
        await more.click();
        await expect.poll(async () => (await articleLinks(page)).length, { message: 'article links after LOAD MORE', timeout: 30000 }).toBeGreaterThan(before);
    });

    test(T('MAG-WEB-008'), async ({ page }) => {
        await openHome(page);
        const sub = page.locator('a[href*="a-word-a-thought-a-question/subscription"] button').first(); // the <a> itself has no size
        await H.scrollTo(sub);
        await sub.click();
        await expect(page).toHaveURL(/\/a-word-a-thought-a-question\/subscription/, { timeout: 45000 });
        await expect(page.getByText('Subscribe to A Word, A Thought, A Question').first()).toBeVisible({ timeout: 45000 });
        await openHome(page);
        const to = page.locator('a[href*="print-subscription"]').filter({ hasText: /SUBSCRIBE TO/i }).filter({ visible: true }).first();
        if (await to.count()) {
            await H.scrollTo(to);
            await to.click();
        } else {
            await H.gotoWithRetry(page, C.m('/editions'), 90000); // the editions banner has the print SUBSCRIBE button
            await page.locator('a[href*="print-subscription"], a:has(button:text-is("SUBSCRIBE"))').filter({ visible: true }).last().click();
        }
        await expect(page).toHaveURL(/\/subscribe\/print-subscription/, { timeout: 45000 });
        await expect(page.locator('form select[name=country]')).toBeVisible({ timeout: 45000 });
    });

    test(T('MAG-WEB-009'), async ({ page }) => {
        await openHome(page);
        await page.getByRole('button', { name: 'Type here to Search' }).click();
        const box = page.locator('input.gsc-input').filter({ visible: true }).first();
        await expect(box).toBeVisible({ timeout: 20000 });
        await box.fill('meditation');
        await box.press('Enter');
        const stats = page.getByText(/About [\d,]+ results/).first();
        await expect(stats).toBeVisible({ timeout: 30000 });
        expect(Number((/About ([\d,]+) results/.exec(await stats.innerText()) || [0, '0'])[1].replace(/,/g, '')), 'number of results').toBeGreaterThan(10);
        const titles = await page.locator('.gsc-webResult .gs-title a, a.gs-title').filter({ visible: true }).allInnerTexts();
        expect(titles.length, 'result titles').toBeGreaterThan(3);
        expect(titles.filter((t) => /meditat/i.test(t)).length, `results about meditation (${titles.slice(0, 5).join(' | ')})`).toBeGreaterThan(0);
    });

    test(T('MAG-WEB-010'), async ({ page }) => {
        await openHome(page);
        const btn = page.locator('.dropdown .dropbtn').filter({ visible: true }).first();
        await expect(btn).toContainText('English');
        await btn.click();
        const items = page.locator('a.dpitem').filter({ visible: true });
        await expect(items.first()).toBeVisible({ timeout: 10000 });
        const names = (await items.allTextContents()).map((t) => t.replace(/[^A-Za-z]/g, '').toLowerCase());
        expect(names, `languages offered (${names.join(', ')})`).toEqual(expect.arrayContaining(['english', 'hindi', 'tamil', 'telugu']));
        await items.filter({ hasText: /^Hindi$/i }).first().click();
        await expect(page, 'Hindi magazine').toHaveURL(/\/magazine\/hi(\/|$)/, { timeout: 45000 });
        expect(await H.loadStatus(page.request, page.url())).toBeLessThan(400);
    });

    test(T('MAG-WEB-011'), async ({ page }) => {
        await openHome(page);
        const icons = [/facebook\.com\/heartfulnessmagazine/, /twitter\.com\/hfn_magazine|x\.com\/hfn_magazine/, /linkedin\.com\/company\/heartfulness-magazine/, /instagram\.com\/magazine\.heartfulness/];
        const links = page.locator('a[class*="socialIcons"]');
        await expect(links).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
            const a = links.nth(i);
            expect(await a.getAttribute('target'), `icon ${i + 1} opens a new tab`).toBe('_blank');
            expect(await a.getAttribute('href'), `icon ${i + 1} address`).toMatch(icons[i]);
            // social sites redirect bots to their login walls: the tab URL is checked against the site's domain
            await H.verifyNewTab(page, a, [/facebook\.com/, /(twitter|x)\.com/, /linkedin\.com/, /instagram\.com/][i]);
        }
    });

    test(T('MAG-WEB-012'), async ({ page }) => {
        test.setTimeout(240000);
        await openHome(page);
        await H.loadLazyContent(page);
        const foot = await page.evaluate(() => [...document.querySelectorAll('a[class*="footer_"]')].map((a) => ({ text: a.innerText.trim(), href: a.href })));
        const names = foot.map((f) => f.text.toLowerCase());
        expect(names, 'footer links').toEqual(expect.arrayContaining([...C.CATEGORIES, 'EDITIONS', 'SUBSCRIBE', 'CONTACT US', 'CONTRIBUTE', 'DONATE', 'HEARTFLIX', 'NEWSLETTER', 'Terms of Use', 'Privacy & Cookie Policy'].map((x) => x.toLowerCase())));
        const bad = [];
        for (const f of foot) { const s = await H.linkStatus(page.request, f.href); if (!(s > 0 && s < 400)) bad.push(`${f.text} ${f.href} -> ${s}`); }
        expect(bad, 'footer links not answering').toEqual([]);
        for (const [name, url, heading] of [['Terms of Use', /\/terms-of-use/, /Terms Of Use/i], ['Privacy & Cookie Policy', /\/privacy-policy/, /Privacy/i]]) {
            await openHome(page);
            const a = footerLink(page, name);
            await H.scrollTo(a);
            await a.click();
            await expect(page, name).toHaveURL(url, { timeout: 60000 });
            await expect(page.locator('h1,h2').filter({ hasText: heading }).first(), `${name} heading`).toBeVisible({ timeout: 60000 });
        }
    });

    test(T('MAG-WEB-013'), async ({ page }) => {
        test.setTimeout(300000);
        await openHome(page);
        await H.loadLazyContent(page);
        const host = new URL(HOME).host;
        const links = await page.evaluate((h) => [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href.split('#')[0]).filter((u) => { try { const x = new URL(u); return x.host === h && x.pathname.startsWith('/magazine'); } catch (e) { return false; } }))], host);
        expect(links.length, 'magazine links on the home page').toBeGreaterThan(20);
        const undef = links.filter((u) => /undefined/.test(u));
        const bad = [];
        for (const u of links.filter((x) => !undef.includes(x))) { const s = await H.linkStatus(page.request, u); if (!(s > 0 && s < 400)) bad.push(`${u} -> ${s}`); }
        expect(bad, 'home page links that do not answer').toEqual([]);
        H.knownDefect(test, ...C.KD('DEF-MAG-LINK-1'));
        expect(undef, 'links to an "undefined" page').toEqual([]);
    });

    test(T('MAG-WEB-014'), async ({ page }) => {
        await H.gotoWithRetry(page, C.m('/editions'), 90000);
        const logo = page.locator('a[href="/magazine"]').filter({ has: page.locator('img[alt="logo"]') }).filter({ visible: true }).first();
        await expect(logo).toBeVisible({ timeout: 45000 });
        await logo.click();
        await expect(page).toHaveURL(/\/magazine\/?$/, { timeout: 45000 });
        await expect(page).toHaveTitle('Heartfulness Magazine: Meditation, Wellness and Spiritual Life');
    });

    test(T('MAG-WEB-015'), async ({ page }) => {
        await M.openPrint(page);
        const tab = (name) => page.getByRole('link', { name, exact: true }).filter({ visible: true }).first();
        await tab('Digital Subscription').click();
        await expect(page).toHaveURL(/\/subscribe\/digital-subscription/, { timeout: 45000 });
        await expect(page.locator('form input[name=email]')).toBeVisible({ timeout: 30000 });
        await expect(page.locator('form select[name=country]')).toHaveCount(0);
        await tab('Print Subscription').click();
        await expect(page).toHaveURL(/\/subscribe\/print-subscription/, { timeout: 45000 });
        await expect(page.locator('form select[name=country]')).toBeVisible({ timeout: 30000 });
        await tab('Existing Customers').click();
        await expect(page, 'not logged in: Existing Customers = login page').toHaveURL(/\/subscribe\/existing-customers/, { timeout: 45000 });
        await expect(page.getByText('Please enter your email address or mobile number').first()).toBeVisible({ timeout: 30000 });
        await expect(page.getByRole('button', { name: /GET OTP/i })).toBeVisible();
    });

    test(T('MAG-WEB-016'), async ({ page }) => {
        const sent = [];
        await page.route(/civicrm|subscri.*api|\/api\//i, (r) => { if (r.request().method() === 'POST') { sent.push(r.request().url()); return r.abort(); } return r.continue(); });
        await H.gotoWithRetry(page, C.DIGITAL, 90000);
        const f = page.locator('form').filter({ has: page.locator('input[name=terms]') }).first();
        await expect(f).toBeVisible({ timeout: 45000 });
        expect((await f.locator('select[name=list] option').allInnerTexts()).map((t) => t.trim())).toEqual(expect.arrayContaining(['English', 'Hindi', 'Tamil', 'Telugu']));
        for (const t of ['Choose Edition Language', 'Name*', 'Email*', 'I agree to the Terms and Conditions']) await expect(f, t).toContainText(t);
        await page.waitForTimeout(2000);
        sent.length = 0; // only what the SUBMIT click sends
        await f.locator('input[type=submit], button[type=submit]').first().click();
        await page.waitForTimeout(1500);
        const msg = await f.evaluate((form) => Object.fromEntries([...form.querySelectorAll('[name]')].filter((e) => e.validationMessage).map((e) => [e.name, e.validationMessage])));
        expect(Object.keys(msg).sort(), `fields asked for (${JSON.stringify(msg)})`).toEqual(['email', 'name', 'terms']);
        await expect(page).toHaveURL(/\/subscribe\/digital-subscription/);
        expect(sent, `nothing sent (${sent.join(' ')})`).toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
