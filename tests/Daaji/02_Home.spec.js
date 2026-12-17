// Daaji.org | 02 Home page: every section, every CTA and card (same tab: URL + page checked; new tab: URL checked and closed).
// Cards (travels, news) change with new content - the tests read what the page shows.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 02 Home');

const SECTIONS = [/Daaji\s*–\s*the Global Guide of Heartfulness/, /^About Daaji$/, /^Deepen Your Practice with Daaji$/, /^New Book Release$/, /^Masterclass Series$/, /^Public Appearances$/,
    /^Recent Talks, Articles/, /^Explore Further$/, /^Read\/Listen to Daaji$/, /^Gallery$/, /^Latest News & Updates$/];
// "Global Meditation Summit" is in the page HTML but hidden (class "hidden") - checked by DJ-HOME-012, not listed here.
/** A visible link of the home page by its text. */
const cta = (page, name) => page.locator('a').filter({ hasText: new RegExp(`^\\s*${DJ.esc(name)}\\s*$`) }).filter({ visible: true }).first();

test.describe('Home page', () => {
    test.beforeEach(async ({ page }) => { await DJ.open(page, '/'); });

    test(T('DJ-HOME-001'), async ({ page }) => {
        const res = await DJ.open(page, '/');
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle(C.PAGES[0].title);
        await DJ.scrollAll(page);
        for (const s of SECTIONS) await expect(DJ.anyHeading(page, s), `section ${s}`).toBeAttached({ timeout: 20000 });
        await expect(page.getByText(/Real transformation begins when we stop trying to change the world/).first(), 'hero quote').toBeVisible();
        expect(await DJ.brokenImages(page), 'broken images').toEqual([]);
    });

    test(T('DJ-HOME-002'), async ({ page }) => { await DJ.clickTo(page, cta(page, "Daaji's Messages"), '/wisdom/messages', { heading: /^Messages from Daaji$/ }); });
    test(T('DJ-HOME-003'), async ({ page }) => { await DJ.clickTo(page, cta(page, 'Join Masterclass'), '/masterclass', { heading: /A Free 3-Day Heartfulness Masterclass/ }); });
    test(T('DJ-HOME-004'), async ({ page }) => { await DJ.clickTo(page, cta(page, 'Read More About Daaji'), '/about', { heading: /^Kamlesh D\. Patel$/ }); });

    test(T('DJ-HOME-005'), async ({ page, request }) => {
        const link = cta(page, 'Learn More');
        const href = await link.evaluate((a) => a.href);
        expect(href, 'new book link').toMatch(/heartfulness\.org\/books\/[a-z0-9-]+/);
        expect(await H.linkStatus(request, href), `${href} answers`).toBeLessThan(400);
        if ((await link.getAttribute('target')) === '_blank') { await DJ.newTab(page, link, /heartfulness\.org\/books\//); return; }
        await link.click();
        await expect(page).toHaveURL(/heartfulness\.org\/books\/[a-z0-9-]+/, { timeout: 45000 });
        await expect(page).not.toHaveTitle(/not found|404/i);
    });

    test(T('DJ-HOME-006'), async ({ page }) => { await DJ.clickTo(page, cta(page, 'View Schedule'), '/public-appearance-travel-schedule'); });

    test(T('DJ-HOME-007'), async ({ page }) => {
        test.setTimeout(300000);
        const list = await DJ.cards(page, '/travel-diaries/');
        expect(list.length, 'recent travel cards').toBeGreaterThanOrEqual(3);
        test.info().annotations.push({ type: 'cards', description: list.map((c) => c.title || c.href).join(' | ') });
        for (const c of list) {
            await DJ.open(page, '/');
            const link = page.locator(`a[href="${new URL(c.href).pathname}"]`).filter({ visible: true }).first();
            await DJ.clickTo(page, link, new URL(c.href).pathname, { heading: c.title ? c.title.slice(0, 40) : undefined, what: `travel card ${c.title}` });
        }
    });

    test(T('DJ-HOME-008'), async ({ page }) => { await DJ.clickTo(page, cta(page, 'Read & Listen'), '/wisdom/articles', { heading: /^Wisdom from Daaji$/ }); });
    test(T('DJ-HOME-009'), async ({ page }) => { await DJ.clickTo(page, cta(page, 'View All Books'), /\/(publications\/)?books\/?$/, { heading: /^Popular Books of Daaji$/ }); });
    test(T('DJ-HOME-010'), async ({ page }) => { await DJ.newTab(page, cta(page, 'Explore Practices'), /heartfulness\.org\/in-en\/heartfulness-practices/); });

    test(T('DJ-HOME-011'), async ({ page }) => {
        test.setTimeout(300000);
        await DJ.scrollAll(page);
        let block = null;
        await expect.poll(async () => { block = await DJ.sectionContent(page, 'Latest News & Updates'); return block ? block.links.filter((l) => l.visible).length : 0; }, { timeout: 30000, message: 'news cards rendered' }).toBeGreaterThanOrEqual(2);
        const news = [...new Set(block.links.filter((l) => l.visible && !/View All/i.test(l.text) && l.raw !== '#').map((l) => l.href + '|' + l.target))];
        expect(news.length, 'news cards').toBeGreaterThanOrEqual(2);
        for (const n of news) {
            const [href, target] = n.split('|');
            await DJ.open(page, '/');
            const raw = href.startsWith(C.BASE) ? new URL(href).pathname : href;
            const link = page.locator(`a[href="${raw}"]`).filter({ visible: true }).first();
            if (target === '_blank') await DJ.newTab(page, link, new RegExp(DJ.esc(new URL(href).host)));
            else await DJ.clickTo(page, link, new URL(href).pathname, { what: `news card ${raw}` });
        }
    });

    test(T('DJ-HOME-012'), async ({ page }) => {
        await DJ.scrollAll(page);
        const block = await page.evaluate(() => {
            const h = [...document.querySelectorAll('h2,h3')].find((x) => /Global Meditation Summit/.test(x.textContent));
            if (!h) return null;
            let sec = h.closest('section') || h.parentElement;
            while (sec.parentElement && sec.parentElement.closest('section')) sec = sec.parentElement.closest('section');
            return { shown: !!(h.offsetWidth || h.offsetHeight), more: [...sec.querySelectorAll('a')].filter((a) => /Read More/i.test(a.textContent)).map((a) => a.getAttribute('href')) };
        });
        if (!block) { test.info().annotations.push({ type: 'note', description: 'no Global Meditation Summit block on the home page' }); return; }
        test.info().annotations.push({ type: 'links', description: `Global Meditation Summit block ${block.shown ? 'SHOWN' : 'hidden (OBS-DJ-11)'}; Read More: ${block.more.join(', ')}` });
        if (!block.shown) return; // visitors cannot see or click it (OBS-DJ-11)
        expect(block.more.length, 'Read More links').toBeGreaterThan(0);
        for (const h of block.more) expect(h, 'Read More target of the shown summit block').not.toMatch(/^#?$/);
        for (const h of block.more.filter((x) => x.startsWith('/'))) { await DJ.open(page, '/'); await DJ.clickTo(page, page.locator(`a[href="${h}"]`).filter({ visible: true }).first(), h); }
    });

    test(T('DJ-HOME-013'), async ({ page }) => {
        await DJ.anyHeading(page, /^Gallery$/).scrollIntoViewIfNeeded({ timeout: 20000 });
        await DJ.scrollAll(page);
        let imgs = [];
        // photos load lazily: wait until every shown photo has finished loading (a broken one stays broken)
        await expect.poll(async () => {
            imgs = ((await DJ.sectionContent(page, 'Gallery')) || { images: [] }).images.filter((i) => i.visible);
            return imgs.length > 0 && imgs.every((i) => i.ok);
        }, { timeout: 60000, message: 'gallery photos loaded' }).toBeTruthy().catch(() => {}); // judged below
        imgs = ((await DJ.sectionContent(page, 'Gallery')) || { images: [] }).images.filter((i) => i.visible);
        test.info().annotations.push({ type: 'photos', description: `${imgs.length} photos shown` });
        expect(imgs.length, 'gallery photos').toBeGreaterThan(0);
        // a photo still loading on a slow moment is not broken: broken = the photo file itself does not answer
        const notLoaded = imgs.filter((i) => !i.ok).map((i) => i.src);
        const st = await DJ.statuses(page.request, notLoaded);
        expect(notLoaded.filter((s) => st[s] !== 'bot' && (st[s] === 0 || st[s] >= 400)).map((s) => `${s} -> ${st[s]}`), 'broken gallery photos').toEqual([]);
        // "View All" / "+N" (shown on phones - DJ-MOB-004; hidden on desktop) open the gallery page
        const all = page.locator('a[href="/gallery"]').filter({ visible: true });
        if (await all.count()) await DJ.clickTo(page, all.first(), '/gallery', { what: 'Gallery View All' });
    });

    test(T('DJ-HOME-014'), async ({ page, request }) => {
        test.setTimeout(300000);
        const all = (await DJ.links(page)).filter((l) => /^https?:/.test(l.href) && l.raw !== '#');
        const st = await DJ.statuses(request, all.map((l) => l.href));
        const known = Object.keys(C.KNOWN_BROKEN_URLS).map((k) => C.u(k));
        const broken = Object.entries(st).filter(([, s]) => s !== 'bot' && (s === 0 || s >= 400));
        test.info().annotations.push({ type: 'links', description: `${Object.keys(st).length} links checked; broken: ${broken.map(([u, s]) => `${u} -> ${s}`).join(', ') || 'none'}` });
        const bad = broken.filter(([u]) => !known.includes(u)).map(([u, s]) => `${u} -> ${s}`);
        expect(bad, 'broken links on the home page').toEqual([]);
        // the Raipur diary card: works when clicked, 404 when opened directly (DEF-DJ-URL-1)
        if (broken.length) {
            H.knownDefect(test, ...KD('DEF-DJ-URL-1'));
            expect(broken.map(([u, s]) => `${u} -> ${s}`), 'home links that give Page Not Found when opened directly').toEqual([]);
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
