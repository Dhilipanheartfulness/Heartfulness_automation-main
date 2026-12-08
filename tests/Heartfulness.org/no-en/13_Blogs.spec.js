// HFN no-en | Heartfulness Blogs: listing, search, pagination, sample posts + HTTP check of every post, blog detail (BACK / PREVIOUS / NEXT, related posts)
// no-en (verified 27-Nov-2026): the blog lists 4 posts on ONE page (no pagination): Youth are the Future, Heartful
// Suggestions, Becoming Whole, Getting better sleep. in-en pagination / page-2 / last-page scenarios do not apply.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-en | 13 Blogs - listing, search, pagination, post detail');

// blog cards only - not header links such as the 360 virtual-tour icon (added to the header Dec 2026)
const postLinks = (page) => page.locator('a[href*="/no-en/"]:not(header a):not([href*="virtual-tour"])').filter({ has: page.locator('img') }).filter({ visible: true });

test.describe('Blogs listing', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-blogs/'); });

    test('HFN-NOEN-BLG-001 | Listing shows heading, search box and post cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Heartfulness Blogs' })).toBeVisible();
        await expect(page.getByPlaceholder('Search')).toBeVisible();
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(3);
    });

    test('HFN-NOEN-BLG-002 | All posts fit on one listing page (no pagination shown for 4 posts)', async ({ page }) => {
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(3);
        await expect(page.getByText('Next', { exact: true }).filter({ visible: true })).toHaveCount(0);
        await expect(page.getByText('2', { exact: true }).filter({ visible: true })).toHaveCount(0);
    });

    test('HFN-NOEN-BLG-004 | Search "sleep" returns matching posts', async ({ page }) => {
        await expect(async () => { // retype if the search ran before hydration
            await page.getByPlaceholder('Search').fill('');
            await page.getByPlaceholder('Search').fill('sleep');
            await page.getByPlaceholder('Search').press('Enter');
            await expect(page.locator('a[href*="sleep"]').filter({ visible: true }).first()).toBeVisible({ timeout: 8000 });
        }, 'search should list sleep posts').toPass({ timeout: 60000 });
    });

    test('HFN-NOEN-BLG-005 | Search with no match shows "No Records Found"', async ({ page }) => {
        await expect(async () => { // the search only filters once the listing has hydrated - retype if needed
            await page.getByPlaceholder('Search').fill('');
            await page.getByPlaceholder('Search').fill('zzqqxx');
            await page.getByPlaceholder('Search').press('Enter');
            await expect(page.getByText('No Records Found')).toBeVisible({ timeout: 8000 });
        }, 'no-match search should show No Records Found').toPass({ timeout: 60000 });
    });

    test('HFN-NOEN-BLG-006 | Special characters in search do not break the page', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await page.getByPlaceholder('Search').fill('<script>alert(1)</script>%$#');
        await page.getByPlaceholder('Search').press('Enter');
        await expect(page.getByRole('heading', { name: 'Heartfulness Blogs' })).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-NOEN-BLG-007 | Clicking a post card opens the post on no-en', async ({ page }) => {
        const href = await postLinks(page).first().getAttribute('href');
        await postLinks(page).first().click();
        await expect(page).toHaveURL(new RegExp(H.esc(new URL(href, H.BASE_URL).pathname)));
        await expect(page.locator('h1').first()).toBeVisible();
    });
});

// ======================================================================================
// Posts: 4 SAMPLE posts are clicked through in full (first & last post of page 1, a post on page 2, a post
// on the last page); EVERY post on every listing page gets a fast HTTP check (HFN-NOEN-BLG-030), so a broken or
// removed post is still caught without clicking all ~40 posts (that took most of this suite's run time).
const SAMPLES = [
    { id: 'HFN-NOEN-BLG-021', page: 1, post: 'first' },
    { id: 'HFN-NOEN-BLG-022', page: 1, post: 'last' },
];

/** Titles + links of the posts currently shown on the listing (title links = links without an image). */
const listedPosts = (page) => page.evaluate(() => {
    const out = [];
    for (const a of document.querySelectorAll('a[href*="/no-en/"]')) {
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
                for (const nav of [/^\s*back\s*$/i, /^\s*(previous|next)\s*$/i]) {
                    await expect(page.getByText(nav).first(), `"${title}" post navigation`).toBeAttached();
                }
                test.info().annotations.push({ type: 'link', description: `page ${p} #${i}: "${title}" -> ${href} (H1: "${h1.slice(0, 60)}")` });
            });
        }
    }

    test('HFN-NOEN-BLG-030 | Every post on every listing page loads (HTTP) and its image link matches its title link', async ({ page, request }) => {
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
    // "Heartful Suggestions" is the no-en post that has BACK, PREVIOUS and NEXT.
    const POST = 'heartful-suggestions/';
    const POSTS = ['youth-are-future/', 'heartful-suggestions/', 'becoming-whole/', 'getting-better-sleep/'];

    test('HFN-NOEN-BLG-010 | Post shows title, BACK, PREVIOUS / NEXT and Related Posts', async ({ page }) => {
        await H.openPage(page, POST);
        await expect(page.locator('h1').first()).toContainText(/Heartful Suggestions/i);
        await expect(page.getByRole('heading', { name: 'Related Posts' })).toBeVisible();
        for (const l of [/^\s*back\s*$/i, /^\s*previous\s*$/i, /^\s*next\s*$/i]) {
            await expect(page.getByText(l).first()).toBeVisible();
        }
    });

    test('HFN-NOEN-BLG-011 | BACK opens the blog listing (new tab)', async ({ page }) => {
        await H.openPage(page, POST);
        const back = page.locator('a').filter({ has: page.getByText(/^\s*back\s*$/i) }).first();
        await H.verifyNewTab(page, back, /\/no-en\/heartfulness-blogs\/?$/, { force: true });
    });

    test('HFN-NOEN-BLG-012 | PREVIOUS opens the previous post (new tab)', async ({ page }) => {
        await H.openPage(page, POST);
        const prev = page.locator('a').filter({ has: page.getByText(/^\s*previous\s*$/i) }).first();
        await H.verifyNewTab(page, prev, /\/no-en\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-NOEN-BLG-017 | NEXT opens the next post (new tab)', async ({ page }) => {
        await H.openPage(page, POST);
        const next = page.locator('a').filter({ has: page.getByText(/^\s*next\s*$/i) }).first();
        await H.verifyNewTab(page, next, /\/no-en\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-NOEN-BLG-013 | Related post card opens another no-en post', async ({ page }) => {
        await H.openPage(page, POST);
        const related = page.locator('a[href*="/no-en/youth-are-future"]').filter({ visible: true }).first();
        await H.scrollTo(related);
        await H.verifyLink(page, related, /\/no-en\/youth-are-future\/?$/);
    });

    test('HFN-NOEN-BLG-014 | In-content magazine links are absolute (no relative link resolving to a no-en 404)', async ({ page }) => {
        for (const slug of ['heartful-suggestions/', 'becoming-whole/', 'youth-are-future/']) {
            await H.openPage(page, slug);
            const hrefs = await page.locator('a').filter({ hasText: /heartfulnessmagazine/i }).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
            for (const h of hrefs) expect(h, `${slug} magazine link`).toMatch(/^https?:\/\//);
        }
    });

    test('HFN-NOEN-BLG-015 | In-content links of every no-en post resolve (no 404 / removed pages)', async ({ page, request }) => {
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
        expect(broken).toEqual([]);
    });

    test('HFN-NOEN-BLG-016 | PREVIOUS / NEXT form one consistent sequence (A NEXT -> B means B PREVIOUS -> A) [DEF-NOEN-BLG-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NOEN-BLG-3', 'Blog post PREVIOUS / NEXT links are inconsistent: NEXT on Youth are the Future, Heartful Suggestions and Getting better sleep all go to Becoming Whole, whose PREVIOUS goes back to Youth are the Future only');
        const nav = {};
        for (const slug of POSTS) {
            await H.openPage(page, slug);
            const get = async (re) => page.locator('a').filter({ has: page.getByText(re) }).first().getAttribute('href', { timeout: 3000 }).catch(() => null);
            nav[slug] = { prev: await get(/^\s*previous\s*$/i), next: await get(/^\s*next\s*$/i) };
        }
        test.info().annotations.push({ type: 'note', description: JSON.stringify(nav) });
        const bad = [];
        for (const [slug, { next }] of Object.entries(nav)) {
            if (!next) continue;
            const target = next.replace(/^.*\/no-en\//, '');
            const back = nav[target] && nav[target].prev;
            if (!back || back.replace(/^.*\/no-en\//, '') !== slug) bad.push(`${slug} NEXT -> ${target}, but its PREVIOUS -> ${back}`);
        }
        expect(bad).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
