// HFN hr | Heartfulness Blogs: listing, search, pagination, sample posts + HTTP check of every post, blog detail (BACK / PREVIOUS / NEXT, related posts)
// hr (verified 02-Dec-2026): the blog lists 4 posts on ONE page (no pagination): Mladi su budućnost, Heartfulness
// prijedlozi, Postati cjelina, Spavajte bolje. Post navigation: NAZAD / PRETHODNO / SLJEDEĆI. in-en pagination / page-2 / last-page scenarios do not apply.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN hr | 13 Blogs - listing, search, pagination, post detail');

// blog cards only - not header links such as the 360 virtual-tour icon (added to the header Dec 2026)
const postLinks = (page) => page.locator('a[href*="/hr/"]:not(header a):not([href*="virtual-tour"])').filter({ has: page.locator('img') }).filter({ visible: true });

test.describe('Blogs listing', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-blogs/'); });

    test('HFN-HR-BLG-001 | Listing shows heading, search box and post cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Srdačni blogovi' })).toBeVisible();
        await expect(page.getByPlaceholder('Pretraživanje')).toBeVisible();
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(3);
    });

    test('HFN-HR-BLG-002 | All posts fit on one listing page (no pagination shown for 4 posts)', async ({ page }) => {
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(3);
        await expect(page.getByText('Next', { exact: true }).filter({ visible: true })).toHaveCount(0);
        await expect(page.getByText('2', { exact: true }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-HR-BLG-004 | Search "sleep" returns matching posts', async ({ page }) => {
        await expect(async () => { // retype if the search ran before hydration
            await page.getByPlaceholder('Pretraživanje').fill('');
            await page.getByPlaceholder('Pretraživanje').fill('Spavajte');
            await page.getByPlaceholder('Pretraživanje').press('Enter');
            await expect(page.locator('a[href*="sleep"]').filter({ visible: true }).first()).toBeVisible({ timeout: 8000 });
        }, 'search should list sleep posts').toPass({ timeout: 60000 });
    });

    test('HFN-HR-BLG-005 | Search with no match shows "No Records Found"', async ({ page }) => {
        await expect(async () => { // the search only filters once the listing has hydrated - retype if needed
            await page.getByPlaceholder('Pretraživanje').fill('');
            await page.getByPlaceholder('Pretraživanje').fill('zzqqxx');
            await page.getByPlaceholder('Pretraživanje').press('Enter');
            await expect(page.getByText('Nema pronađenih zapisa')).toBeVisible({ timeout: 8000 });
        }, 'no-match search should show No Records Found').toPass({ timeout: 60000 });
    });

    test('HFN-HR-BLG-006 | Special characters in search do not break the page', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await page.getByPlaceholder('Pretraživanje').fill('<script>alert(1)</script>%$#');
        await page.getByPlaceholder('Pretraživanje').press('Enter');
        await expect(page.getByRole('heading', { name: 'Srdačni blogovi' })).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-HR-BLG-007 | Clicking a post card opens the post on hr', async ({ page }) => {
        const href = await postLinks(page).first().getAttribute('href');
        await postLinks(page).first().click();
        await expect(page).toHaveURL(new RegExp(H.esc(new URL(href, H.BASE_URL).pathname)));
        await expect(page.locator('h1').first()).toBeVisible();
    });
});

// ======================================================================================
// Posts: 4 SAMPLE posts are clicked through in full (first & last post of page 1, a post on page 2, a post
// on the last page); EVERY post on every listing page gets a fast HTTP check (HFN-HR-BLG-030), so a broken or
// removed post is still caught without clicking all ~40 posts (that took most of this suite's run time).
const SAMPLES = [
    { id: 'HFN-HR-BLG-021', page: 1, post: 'first' },
    { id: 'HFN-HR-BLG-022', page: 1, post: 'last' },
];

/** Titles + links of the posts currently shown on the listing (title links = links without an image). */
const listedPosts = (page) => page.evaluate(() => {
    const out = [];
    for (const a of document.querySelectorAll('a[href*="/hr/"]')) {
        if (a.closest('header, footer') || a.getBoundingClientRect().width === 0 || a.querySelector('img') || !a.innerText.trim()) continue;
        const img = [...document.querySelectorAll(`a[href="${a.getAttribute('href')}"]`)].find((x) => x.querySelector('img'));
        out.push({ title: a.innerText.trim(), href: a.getAttribute('href'), imageHref: img ? img.getAttribute('href') : null });
    }
    return out;
});

/** Go to listing page n (1-based) using the page-number buttons. */
async function goToListingPage(page, n) {
    if (n === 1) return;
    const before = JSON.stringify(await listedPosts(page));
    // A click that lands before the listing has hydrated is ignored - click again until the posts change.
    await expect(async () => {
        await page.getByText(String(n), { exact: true }).filter({ visible: true }).first().click();
        await expect.poll(async () => JSON.stringify(await listedPosts(page)), { timeout: 8000 }).not.toBe(before);
    }, `listing page ${n} should load`).toPass({ timeout: 45000 });
}

/** Number of listing pages (page-number buttons 2, 3, ... that are shown). */
async function listingPageCount(page) {
    let n = 1;
    while (await page.getByText(String(n + 1), { exact: true }).filter({ visible: true }).count()) n++;
    return n;
}

test.describe('Blogs - sample posts and every post link', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, 'heartfulness-blogs/');
        await expect.poll(async () => (await listedPosts(page)).length, { message: 'listing should show posts' }).toBeGreaterThan(0);
    });

    for (const s of SAMPLES) {
        {
            const id = s.id;
            test(`${id} | Listing page ${s.page}, ${s.post} post: opens and loads correctly (title, BACK, PREVIOUS / NEXT)`, async ({ page }) => {
                const pages = await listingPageCount(page);
                const p = s.page === 'last' ? pages : s.page;
                test.skip(p > pages, `listing has only ${pages} page(s)`);
                await goToListingPage(page, p);
                const posts = await listedPosts(page);
                const i = s.post === 'last' ? posts.length : 1;
                const { title, href, imageHref } = posts[i - 1];
                // card: image link and title link lead to the same post
                expect(imageHref, `"${title}": image link should open the same post as the title`).toBe(href);
                // click the title -> same tab, right post
                const link = page.locator(`a[href="${href}"]`).filter({ hasText: title }).filter({ visible: true }).first();
                await H.scrollTo(link);
                const [response] = await Promise.all([
                    page.waitForResponse((r) => r.request().isNavigationRequest() && r.url().includes(href.replace(/\/$/, '')), { timeout: 30000 }).catch(() => null),
                    link.click(),
                ]);
                await expect(page).toHaveURL(new RegExp(H.esc(href.replace(/\/$/, '')) + '/?$', 'i'));
                if (response) expect(response.status(), `"${title}" should load (HTTP)`).toBeLessThan(400);
                // the post page itself
                await expect(page.getByRole('heading', { name: /Page Not Found/i })).toHaveCount(0);
                const h1 = (await page.locator('h1').first().innerText()).trim();
                expect(h1.length, `"${title}" post should have a title`).toBeGreaterThan(3);
                for (const nav of [/^\s*NAZAD\s*$/i, /^\s*(PRETHODNO|SLJEDEĆI)\s*$/i]) {
                    await expect(page.getByText(nav).first(), `"${title}" post navigation`).toBeAttached();
                }
                test.info().annotations.push({ type: 'link', description: `page ${p} #${i}: "${title}" -> ${href} (H1: "${h1.slice(0, 60)}")` });
            });
        }
    }

    test('HFN-HR-BLG-030 | Every post on every listing page loads (HTTP) and its image link matches its title link', async ({ page, request }) => {
        test.setTimeout(240000);
        const pages = await listingPageCount(page);
        const posts = new Map(); // href -> title
        const mismatched = [];
        for (let p = 1; p <= pages; p++) {
            await goToListingPage(page, p);
            for (const { title, href, imageHref } of await listedPosts(page)) {
                posts.set(href, title);
                if (imageHref !== href) mismatched.push(`page ${p}: "${title}" image -> ${imageHref}, title -> ${href}`);
            }
        }
        const broken = [];
        const entries = [...posts];
        for (let k = 0; k < entries.length; k += 4) { // 4 requests at a time
            await Promise.all(entries.slice(k, k + 4).map(async ([href, title]) => {
                const s = await H.loadStatus(request, new URL(href, H.BASE_URL).href).catch((e) => String(e.message || e));
                if (typeof s !== 'number' || s >= 400) broken.push(`${s} "${title}" -> ${href}`);
            }));
        }
        test.info().annotations.push({ type: 'link', description: `${posts.size} posts on ${pages} listing pages checked` });
        expect(posts.size, 'listing should show posts').toBeGreaterThan(0);
        expect(mismatched, 'image link and title link should open the same post').toEqual([]);
        expect(broken, 'every listed post should load').toEqual([]);
    });
});

test.describe('Blog detail', () => {
    // "Mladi su budućnost" (Youth are the Future) is the hr post that has NAZAD, PRETHODNO and SLJEDEĆI.
    const POST = 'youth-are-future/';
    const POSTS = ['youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'getting-better-sleep/'];

    test('HFN-HR-BLG-010 | Post shows title, BACK, PREVIOUS / NEXT and Related Posts', async ({ page }) => {
        await H.openPage(page, POST);
        await expect(page.locator('h1').first()).toContainText(/Mladi su budućnost/i);
        await expect(page.getByRole('heading', { name: 'Povezani postovi' })).toBeVisible();
        for (const l of [/^\s*NAZAD\s*$/i, /^\s*PRETHODNO\s*$/i, /^\s*SLJEDEĆI\s*$/i]) {
            await expect(page.getByText(l).first()).toBeVisible();
        }
    });

    test('HFN-HR-BLG-011 | BACK opens the blog listing (new tab)', async ({ page }) => {
        await H.openPage(page, POST);
        const back = page.locator('a').filter({ has: page.getByText(/^\s*NAZAD\s*$/i) }).first();
        await H.verifyNewTab(page, back, /\/hr\/heartfulness-blogs\/?$/, { force: true });
    });

    test('HFN-HR-BLG-012 | PREVIOUS opens the previous post (new tab)', async ({ page }) => {
        await H.openPage(page, POST);
        const prev = page.locator('a').filter({ has: page.getByText(/^\s*PRETHODNO\s*$/i) }).first();
        await H.verifyNewTab(page, prev, /\/hr\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-HR-BLG-017 | NEXT opens the next post (new tab)', async ({ page }) => {
        await H.openPage(page, POST);
        const next = page.locator('a').filter({ has: page.getByText(/^\s*SLJEDEĆI\s*$/i) }).first();
        await H.verifyNewTab(page, next, /\/hr\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-HR-BLG-013 | Related post card opens another hr post', async ({ page }) => {
        await H.openPage(page, POST);
        const related = page.locator('a[href*="/hr/becoming-whole"]').filter({ visible: true }).first();
        await H.scrollTo(related);
        await H.verifyLink(page, related, /\/hr\/becoming-whole\/?$/);
    });

    test('HFN-HR-BLG-018 | Every post has its own title as browser title [DEF-HR-BLG-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HR-BLG-1', 'Blog posts show a WRONG browser tab title: "Spavajte bolje" and "Heartfulness prijedlozi" are titled "Doživite meditaciju | Heartfulness" (Experience meditation), "Postati cjelina" is titled "O Heartfulnessu | Heartfulness" (About Heartfulness) - search results and bookmarks show the wrong name');
        const wrong = [];
        for (const slug of POSTS) {
            await H.openPage(page, slug);
            const h1 = (await page.locator('h1').first().innerText()).trim();
            const title = await page.title();
            if (!title.toLowerCase().includes(h1.toLowerCase().slice(0, 12))) wrong.push(`${slug}: H1 "${h1}" but title "${title}"`);
        }
        expect(wrong, 'posts whose browser title is not their own title').toEqual([]);
    });

    test('HFN-HR-BLG-014 | In-content magazine links are absolute (no relative link resolving to a hr 404)', async ({ page }) => {
        for (const slug of ['heartful-suggestions/', 'becoming-whole/', 'youth-are-future/']) {
            await H.openPage(page, slug);
            const hrefs = await page.locator('a').filter({ hasText: /heartfulnessmagazine/i }).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
            for (const h of hrefs) expect(h, `${slug} magazine link`).toMatch(/^https?:\/\//);
        }
    });

    test('HFN-HR-BLG-015 | In-content links of every hr post resolve (no 404 / removed pages)', async ({ page, request }) => {
        test.setTimeout(240000);
        const broken = [];
        for (const slug of POSTS) {
            await H.openPage(page, slug);
            const hrefs = await page.locator('a[href^="http"]').evaluateAll((as) => as.filter((a) => !a.closest('header, footer, nav')).map((a) => a.href.split('#')[0]));
            for (const u of new Set(hrefs)) {
                if (H.BOT_PROTECTED.test(new URL(u).hostname)) continue;
                const st = await H.linkStatus(request, u);
                if (st >= 400 && ![403, 405, 429, 999].includes(st)) broken.push(`${st} ${slug} -> ${u}`);
            }
        }
        test.info().annotations.push({ type: 'link', description: 'Broken: ' + (broken.join(' | ') || 'none') });
        // Known defect DEF-HR-BLG-2: the "Spavajte bolje" post cites a thepolypost.com article that is gone (404).
        // Any other broken link is a NEW failure.
        expect(broken.filter((b) => !/thepolypost\.com/.test(b)), 'NEW broken in-content links').toEqual([]);
        if (broken.length) H.knownDefect(test, 'DEF-HR-BLG-2', 'The "Spavajte bolje" (getting-better-sleep) post links its source to https://thepolypost.com/opinion/2015/03/10/article_f5353dc8-c73a-11e4-9bb8-0fe126932886/, which returns 404 Not Found');
        expect(broken).toEqual([]);
    });

    test('HFN-HR-BLG-016 | PREVIOUS / NEXT form one consistent sequence (A NEXT -> B means B PREVIOUS -> A)', async ({ page }) => {
        const nav = {};
        for (const slug of POSTS) {
            await H.openPage(page, slug);
            const get = async (re) => page.locator('a').filter({ has: page.getByText(re) }).first().getAttribute('href', { timeout: 3000 }).catch(() => null);
            nav[slug] = { prev: await get(/^\s*PRETHODNO\s*$/i), next: await get(/^\s*SLJEDEĆI\s*$/i) };
        }
        test.info().annotations.push({ type: 'note', description: JSON.stringify(nav) });
        const bad = [];
        for (const [slug, { next }] of Object.entries(nav)) {
            if (!next) continue;
            const target = next.replace(/^.*\/hr\//, '');
            const back = nav[target] && nav[target].prev;
            if (!back || back.replace(/^.*\/hr\//, '') !== slug) bad.push(`${slug} NEXT -> ${target}, but its PREVIOUS -> ${back}`);
        }
        expect(bad).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
