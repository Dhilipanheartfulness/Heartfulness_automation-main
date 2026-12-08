// HFN in-en | Heartfulness Blogs: listing, search, pagination, sample posts + HTTP check of every post, blog detail (BACK / PREVIOUS / NEXT, related posts)
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 13 Blogs - listing, search, pagination, post detail');

// blog cards only - not header links such as the 360 virtual-tour icon (added to the header Dec 2026)
const postLinks = (page) => page.locator('a[href*="/in-en/"]:not(header a):not([href*="virtual-tour"])').filter({ has: page.locator('img') }).filter({ visible: true });

test.describe('Blogs listing', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-blogs/'); });

    test('HFN-BLG-001 | Listing shows heading, search box, post cards and pagination', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Heartfulness Blogs' })).toBeVisible();
        await expect(page.getByPlaceholder('Search')).toBeVisible();
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(3);
        await expect(page.getByText('Next', { exact: true }).first()).toBeVisible();
    });

    test('HFN-BLG-002 | Pagination: page 2 shows different posts; Previous returns to page 1', async ({ page }) => {
        const first = await postLinks(page).first().getAttribute('href');
        await expect(async () => { // re-click if the first click landed before hydration
            await page.getByText('2', { exact: true }).first().click();
            await expect.poll(async () => postLinks(page).first().getAttribute('href'), { timeout: 8000 }).not.toBe(first);
        }).toPass({ timeout: 45000 });
        await page.getByText('Previous', { exact: true }).first().click();
        await expect.poll(async () => postLinks(page).first().getAttribute('href')).toBe(first);
    });

    test('HFN-BLG-003 | Pagination: Next button moves forward two pages', async ({ page }) => {
        let prev = await postLinks(page).first().getAttribute('href');
        for (let i = 0; i < 2; i++) {
            await expect(async () => { // re-click if the click landed before hydration
                await page.getByText('Next', { exact: true }).first().click();
                await expect.poll(async () => postLinks(page).first().getAttribute('href'), { timeout: 8000 }).not.toBe(prev);
            }).toPass({ timeout: 45000 });
            prev = await postLinks(page).first().getAttribute('href');
        }
    });

    test('HFN-BLG-004 | Search "sleep" returns matching posts', async ({ page }) => {
        await expect(async () => { // retype if the search ran before hydration
            await page.getByPlaceholder('Search').fill('');
            await page.getByPlaceholder('Search').fill('sleep');
            await page.getByPlaceholder('Search').press('Enter');
            await expect(page.locator('a[href*="sleep"]').filter({ visible: true }).first()).toBeVisible({ timeout: 8000 });
        }, 'search should list sleep posts').toPass({ timeout: 60000 });
    });

    test('HFN-BLG-005 | Search with no match shows "No Records Found"', async ({ page }) => {
        await expect(async () => { // the search only filters once the listing has hydrated - retype if needed
            await page.getByPlaceholder('Search').fill('');
            await page.getByPlaceholder('Search').fill('zzqqxx');
            await page.getByPlaceholder('Search').press('Enter');
            await expect(page.getByText('No Records Found')).toBeVisible({ timeout: 8000 });
        }, 'no-match search should show No Records Found').toPass({ timeout: 60000 });
    });

    test('HFN-BLG-006 | Special characters in search do not break the page', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await page.getByPlaceholder('Search').fill('<script>alert(1)</script>%$#');
        await page.getByPlaceholder('Search').press('Enter');
        await expect(page.getByRole('heading', { name: 'Heartfulness Blogs' })).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-BLG-007 | Clicking a post card opens the post on in-en', async ({ page }) => {
        const href = await postLinks(page).first().getAttribute('href');
        await postLinks(page).first().click();
        await expect(page).toHaveURL(new RegExp(H.esc(new URL(href, H.BASE_URL).pathname)));
        await expect(page.locator('h1').first()).toBeVisible();
    });
});

// ======================================================================================
// Posts: 4 SAMPLE posts are clicked through in full (first & last post of page 1, a post on page 2, a post
// on the last page); EVERY post on every listing page gets a fast HTTP check (HFN-BLG-030), so a broken or
// removed post is still caught without clicking all ~40 posts (that took most of this suite's run time).
const SAMPLES = [
    { id: 'HFN-BLG-021', page: 1, post: 'first' },
    { id: 'HFN-BLG-022', page: 1, post: 'last' },
    { id: 'HFN-BLG-023', page: 2, post: 'first' },
    { id: 'HFN-BLG-024', page: 'last', post: 'first' },
];

/** Titles + links of the posts currently shown on the listing (title links = links without an image). */
const listedPosts = (page) => page.evaluate(() => {
    const out = [];
    for (const a of document.querySelectorAll('a[href*="/in-en/"]')) {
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

    test('HFN-BLG-030 | Every post on every listing page loads (HTTP) and its image link matches its title link', async ({ page, request }) => {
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
    test('HFN-BLG-010 | Post shows title, BACK, PREVIOUS / NEXT and Related Posts', async ({ page }) => {
        await H.openPage(page, 'from-self-discovery-to-self-assurance/');
        await expect(page.locator('h1').first()).toContainText(/Self-Discovery/i);
        await expect(page.getByRole('heading', { name: 'Related Posts' })).toBeVisible();
        for (const l of [/^\s*back\s*$/i, /^\s*previous\s*$/i, /^\s*next\s*$/i]) {
            await expect(page.getByText(l).first()).toBeVisible();
        }
    });

    test('HFN-BLG-011 | BACK opens the blog listing (new tab)', async ({ page }) => {
        await H.openPage(page, 'from-self-discovery-to-self-assurance/');
        const back = page.locator('a').filter({ has: page.getByText(/^\s*back\s*$/i) }).first();
        await H.verifyNewTab(page, back, /\/in-en\/heartfulness-blogs\/?$/, { force: true });
    });

    test('HFN-BLG-012 | PREVIOUS opens the previous post (new tab)', async ({ page }) => {
        await H.openPage(page, 'from-self-discovery-to-self-assurance/');
        const prev = page.locator('a').filter({ has: page.getByText(/^\s*previous\s*$/i) }).first();
        await H.verifyNewTab(page, prev, /\/in-en\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-BLG-017 | NEXT opens the next post (new tab)', async ({ page }) => {
        await H.openPage(page, 'from-self-discovery-to-self-assurance/');
        const next = page.locator('a').filter({ has: page.getByText(/^\s*next\s*$/i) }).first();
        await H.verifyNewTab(page, next, /\/in-en\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-BLG-013 | Related post card opens another in-en post', async ({ page }) => {
        await H.openPage(page, 'from-self-discovery-to-self-assurance/');
        const related = page.locator('a[href*="/in-en/the-importance-of-daily-meditation"]').first();
        await H.scrollTo(related);
        await H.verifyLink(page, related, /\/in-en\/the-importance-of-daily-meditation\/?$/);
    });

    test('HFN-BLG-014 | In-content magazine link is absolute (no relative 404) [DEF-002]', async ({ page }) => {
        H.knownDefect(test, 'DEF-002', 'heartful-suggestions & becoming-whole link to "www.heartfulnessmagazine.com" without https:// (resolves to an in-en 404)');
        await H.openPage(page, 'heartful-suggestions/');
        await expect(page.getByRole('link', { name: 'www.heartfulnessmagazine.com' })).toHaveAttribute('href', /^https?:\/\//);
    });

    test('HFN-BLG-015 | In-content links inside in-en posts do not point to removed /in/ pages [DEF-008]', async ({ page, request }) => {
        H.knownDefect(test, 'DEF-008', 'Blog posts link to /in/what-is-meditation/, /in/practice/, /in/meditation-a-budget-free-retreat/ which return 404');
        const broken = [];
        for (const slug of ['from-Inner-awareness-to-outer-success/', 'how-meditation-helped-me-cope-with-a-heartbreak/']) {
            await H.openPage(page, slug);
            // links inside the post body (exclude header / footer navigation)
            const hrefs = await page.locator('a[href*="heartfulness.org/in/"]').evaluateAll((as) => as.filter((a) => !a.closest('header, footer, nav')).map((a) => a.href));
            for (const u of new Set(hrefs)) {
                const r = await request.get(u, { failOnStatusCode: false }).catch(() => null);
                if (!r || r.status() >= 400) broken.push(u);
            }
        }
        expect(broken).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
