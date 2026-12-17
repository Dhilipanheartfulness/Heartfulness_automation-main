// HFN uk | Blog (https://www.heartfulness.uk/blog): All Posts, the Daaji category, every post. Mirrors in-en 13_Blogs
// (HFN-BLG-xxx -> HFN-UK-BLG-xxx). Posts can be added at any time: the list is read from the page.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/13_Blogs.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 13 Blog - listing, category, posts');

const postLinks = (page) => page.locator('main a[href*="/post/"], a[href*="/post/"]').filter({ visible: true });

test.describe('Blog listing', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'blog'); await H.loadLazyContent(page); });

    test('HFN-UK-BLG-001 | Blog lists posts with All Posts and Daaji category tabs', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'All Posts' }).first()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Daaji', exact: true }).first()).toBeVisible();
        const titles = [...new Set(await page.locator('h2').filter({ visible: true }).allInnerTexts())];
        expect(titles.length, `posts: ${titles.join(', ')}`).toBeGreaterThan(3);
    });

    test('HFN-UK-BLG-002 | Every post of the listing responds (HTTP 200) - checked without opening each one', async ({ page }) => {
        const hrefs = [...new Set(await postLinks(page).evaluateAll((as) => as.map((a) => a.href.split('?')[0])))];
        expect(hrefs.length).toBeGreaterThan(3);
        const bad = [];
        for (const h of hrefs) { const s = (await H.finalStatus(page.request, h)).status; if (s !== 200) bad.push(`${h} -> ${s}`); }
        expect(bad, `posts not loading: ${bad.join(', ')}`).toEqual([]);
        test.info().annotations.push({ type: 'note', description: `${hrefs.length} posts checked` });
    });

    test('HFN-UK-BLG-003 | Daaji category lists only some of the posts and links back to All Posts', async ({ page }) => {
        const all = new Set(await postLinks(page).evaluateAll((as) => as.map((a) => a.href.split('?')[0])));
        await H.verifySameTab(page, page.getByRole('link', { name: 'Daaji', exact: true }).first(), /\/blog\/categories\/daaji\/?$/, { goBack: false });
        // the external (Wix) blog page keeps loading after the URL changes - wait, then count once the list is there
        await page.waitForLoadState('load', { timeout: 45000 }).catch(() => {});
        let daaji = new Set();
        await expect(async () => {
            await H.loadLazyContent(page).catch(() => {});
            daaji = new Set(await postLinks(page).evaluateAll((as) => as.map((a) => a.href.split('?')[0])));
            expect(daaji.size, 'Daaji posts').toBeGreaterThan(0);
        }).toPass({ timeout: 60000 });
        expect(daaji.size, 'the category filters the list').toBeLessThan(all.size);
        await H.verifySameTab(page, page.getByRole('link', { name: 'All Posts' }).first(), /\/blog\/?$/, { goBack: false });
    });

    test('HFN-UK-BLG-004 | First post opens with its title, text and links to more posts', async ({ page }) => {
        const first = page.locator('h2').filter({ visible: true }).first();
        const title = (await first.innerText()).trim();
        await H.verifySameTab(page, postLinks(page).filter({ hasText: title.slice(0, 15) }).first(), /\/post\/[\w-]+\/?$/, { goBack: false });
        await expect(page.locator('h1').filter({ visible: true }).first()).toContainText(title.slice(0, 15), { timeout: 20000 });
        expect((await page.locator('article, main').first().innerText()).length, 'post text').toBeGreaterThan(300);
    });
});

test.describe('Blog posts', () => {
    // The sample posts are taken from the listing at run time (new posts appear without changing the code).
    test('HFN-UK-BLG-010 | Every post page has a title, body text and no broken images', async ({ page }) => {
        test.setTimeout(300000);
        await H.openPage(page, 'blog');
        await H.loadLazyContent(page);
        const hrefs = [...new Set(await postLinks(page).evaluateAll((as) => as.map((a) => a.href.split('?')[0])))];
        const problems = [];
        for (const h of hrefs) {
            await H.openPage(page, h.replace(H.BASE_URL, ''));
            const title = (await page.locator('h1').filter({ visible: true }).first().innerText().catch(() => '')).trim();
            const len = (await page.locator('article, main').first().innerText().catch(() => '')).length;
            const broken = await page.locator('article img, main img').evaluateAll((imgs) => imgs.filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).length);
            if (!title || len < 300 || broken) problems.push(`${h}: title "${title}", ${len} chars, ${broken} broken images`);
        }
        expect(problems, problems.join(' | ')).toEqual([]);
    });

    test('HFN-UK-BLG-011 | Outgoing links of the posts respond (no 404 references) [DEF-UK-BLG-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-BLG-1', 'Blog posts link to old heartfulness.org pages that no longer exist (404), e.g. https://heartfulness.org/in/what-is-heartfulness/ and https://heartfulness.org/en/faq/breathing-exercise/');
        test.setTimeout(300000);
        await H.openPage(page, 'blog');
        await H.loadLazyContent(page);
        const hrefs = [...new Set(await postLinks(page).evaluateAll((as) => as.map((a) => a.href.split('?')[0])))];
        const broken = [];
        const other = [];
        for (const h of hrefs) {
            await H.openPage(page, h.replace(H.BASE_URL, ''));
            const out = await page.locator('article a[href^="http"], main a[href^="http"]').evaluateAll((as) => [...new Set(as.map((a) => a.href.split('#')[0]))].filter((u) => !/heartfulness\.uk/.test(u)));
            for (const u of out) {
                if (H.BOT_PROTECTED.test(new URL(u).hostname)) continue;
                const s = await H.linkStatus(page.request, u);
                const where = `${s} ${u} (on ${h.split('/post/')[1]})`;
                if ([404, 410].includes(s)) broken.push(where); // the page is gone
                else if (s >= 400 && ![403, 405, 429, 999].includes(s)) other.push(where); // 5xx / 406 ...: outside site down or refusing bots
            }
        }
        if (other.length) test.info().annotations.push({ type: 'warning', description: 'Outside sites with errors (not counted as broken): ' + other.join(' | ') });
        test.info().annotations.push({ type: 'broken-links', description: broken.join(' | ') || 'none' });
        expect(broken, `404 links in posts: ${broken.join(' | ')}`).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
