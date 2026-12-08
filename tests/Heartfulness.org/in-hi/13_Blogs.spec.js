// HFN in-hi | Heartfulness Blogs (Hindi): listing, search, sample posts + HTTP check of every post, blog detail (BACK / PREVIOUS / NEXT, related posts)
// Mirrors tests/Heartfulness.org/in-en/13_Blogs.spec.js (HFN-BLG-xxx -> HFN-HI-BLG-xxx).
// Not mirrored: HFN-BLG-002 / HFN-BLG-003 (pagination) - the in-hi listing has only 5 posts on one page and renders
// no pagination; the coverage guard HFN-HI-BLG-030 fails as soon as a second listing page / more posts appear.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-hi | 13 Blogs - listing, search, post detail');

const LISTING = 'heartfulness-blogs/';
const T = {
    heading: 'हर्टफुलनेस ब्लॉग्स',     // listing H1 (as spelled on the site)
    search: 'खोजें',                  // search placeholder
    noRecords: 'कोई रिकॉर्ड नहीं मिला',   // "No Records Found"
    back: 'वापस',
    previous: 'पिछला',
    next: 'अगला',
    related: 'संबंधित पोस्ट',          // "Related Posts"
};
const exactText = (s) => new RegExp(`^\\s*${s}\\s*$`);

// blog cards only - not header links such as the 360 virtual-tour icon (added to the header Dec 2026)
const postLinks = (page) => page.locator('a[href*="/in-hi/"]:not(header a):not([href*="virtual-tour"])').filter({ has: page.locator('img') }).filter({ visible: true });

/** Search the listing; retried because the box only filters once the page has hydrated. */
async function searchListing(page, text, assertion) {
    const box = page.getByPlaceholder(T.search);
    await expect(async () => {
        await box.fill('');
        await box.fill(text);
        await box.press('Enter');
        await assertion();
    }).toPass({ timeout: 30000 });
}

test.describe('Blogs listing', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, LISTING); });

    test('HFN-HI-BLG-001 | Listing shows heading, search box and post cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: T.heading })).toBeVisible();
        await expect(page.getByPlaceholder(T.search)).toBeVisible();
        await expect.poll(() => postLinks(page).count()).toBeGreaterThanOrEqual(3);
    });

    test('HFN-HI-BLG-004 | Search "नींद" (sleep) returns the matching post', async ({ page }) => {
        await searchListing(page, 'नींद', async () => {
            await expect(page.locator('a[href*="/in-hi/getting-better-sleep"]').filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });
            expect(await postLinks(page).count(), 'only matching posts are listed').toBe(1);
        });
    });

    test('HFN-HI-BLG-005 | Search with no match shows "कोई रिकॉर्ड नहीं मिला" (No Records Found)', async ({ page }) => {
        await searchListing(page, 'zzqqxx', async () => {
            await expect(page.getByText(T.noRecords)).toBeVisible({ timeout: 5000 });
        });
        await expect(postLinks(page)).toHaveCount(0);
    });

    test('HFN-HI-BLG-006 | Special characters in search do not break the page', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await page.getByPlaceholder(T.search).fill('<script>alert(1)</script>%$#');
        await page.getByPlaceholder(T.search).press('Enter');
        await expect(page.getByRole('heading', { name: T.heading })).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-HI-BLG-007 | Clicking a post card opens the post on in-hi', async ({ page }) => {
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(0);
        const href = await postLinks(page).first().getAttribute('href');
        await postLinks(page).first().click();
        await expect(page).toHaveURL(new RegExp(H.esc(new URL(href, H.BASE_URL).pathname)));
        await expect(page.locator('h1').first()).toBeVisible();
    });
});

// ======================================================================================
// Posts (same approach as in-en): 3 SAMPLE posts are clicked through in full (first, middle and last post);
// EVERY listed post gets a fast HTTP check (HFN-HI-BLG-030). The in-hi listing shows 5 posts on a single
// page at the time of writing (no pagination); HFN-HI-BLG-030 flags it if a second listing page appears.
const SAMPLES = [
    { id: 'HFN-HI-BLG-021', post: 'first' },
    { id: 'HFN-HI-BLG-022', post: 'middle' },
    { id: 'HFN-HI-BLG-023', post: 'last' },
];

/** Titles + links of the posts currently shown on the listing (title links = links without an image). */
const listedPosts = (page) => page.evaluate(() => {
    const out = [];
    for (const a of document.querySelectorAll('a[href*="/in-hi/"]')) {
        if (a.closest('header, footer') || a.getBoundingClientRect().width === 0 || a.querySelector('img') || !a.innerText.trim()) continue;
        const img = [...document.querySelectorAll(`a[href="${a.getAttribute('href')}"]`)].find((x) => x.querySelector('img'));
        out.push({ title: a.innerText.trim(), href: a.getAttribute('href'), imageHref: img ? img.getAttribute('href') : null });
    }
    return out;
});

test.describe('Blogs - sample posts and every post link', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, LISTING);
        await expect.poll(async () => (await listedPosts(page)).length, { message: 'listing should show posts' }).toBeGreaterThan(0);
    });

    for (const s of SAMPLES) {
        {
            const id = s.id;
            const p = 1;
            test(`${id} | Listing, ${s.post} post: opens and loads correctly (title, वापस, पिछला / अगला)`, async ({ page }) => {
                const posts = await listedPosts(page);
                const i = s.post === 'first' ? 1 : s.post === 'last' ? posts.length : Math.ceil(posts.length / 2);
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
                await expect(page.getByText(exactText(T.back)).first(), `"${title}" post navigation`).toBeAttached();
                await expect(page.getByText(new RegExp(`^\\s*(${T.previous}|${T.next})\\s*$`)).first(), `"${title}" post navigation`).toBeAttached();
                test.info().annotations.push({ type: 'link', description: `page ${p} #${i}: "${title}" -> ${href} (H1: "${h1.slice(0, 60)}")` });
            });
        }
    }

    test('HFN-HI-BLG-030 | Every listed post loads (HTTP) and its image link matches its title link', async ({ page, request }) => {
        test.setTimeout(240000);
        const posts = await listedPosts(page);
        const pager = await page.getByText('2', { exact: true }).filter({ visible: true }).count();
        const mismatched = posts.filter((x) => x.imageHref !== x.href).map((x) => `"${x.title}" image -> ${x.imageHref}, title -> ${x.href}`);
        const broken = [];
        for (let k = 0; k < posts.length; k += 4) { // 4 requests at a time
            await Promise.all(posts.slice(k, k + 4).map(async ({ title, href }) => {
                const s = await H.loadStatus(request, new URL(href, H.BASE_URL).href).catch((e) => String(e.message || e));
                if (typeof s !== 'number' || s >= 400) broken.push(`${s} "${title}" -> ${href}`);
            }));
        }
        test.info().annotations.push({ type: 'link', description: `${posts.length} posts checked, ${pager ? 'pagination present' : 'single listing page'}` });
        expect(posts.length, 'listing should show posts').toBeGreaterThan(0);
        expect(mismatched, 'image link and title link should open the same post').toEqual([]);
        expect(broken, 'every listed post should load').toEqual([]);
        expect(pager, 'listing now has a 2nd page - add pagination scenarios (as in-en HFN-BLG-002/003) and check every page').toBe(0);
    });
});

// Posts on the in-hi listing (slug -> Hindi H1).
const POSTS = {
    'healing-power-of-trees/': 'पेड़ों की उपचारक शक्ति',
    'youth-are-future/': 'युवा ही भविष्य हैं',
    'heartful-suggestions/': 'हृदयपूर्ण सुझाव',
    'getting-better-sleep/': 'बेहतर नींद आना',
    'becoming-whole/': 'पूर्ण बनना',
};
const DETAIL = 'youth-are-future/'; // has BACK, PREVIOUS, NEXT and two related posts

/** Links inside the post body (header / footer navigation and in-page anchors excluded). */
const contentLinks = (page) => page.locator('a[href]').evaluateAll((as) => as
    .filter((a) => !a.closest('header, footer, nav'))
    .map((a) => ({ raw: a.getAttribute('href'), abs: a.href, text: a.innerText.trim() }))
    .filter((l) => l.raw && !l.raw.startsWith('#')));

test.describe('Blog detail', () => {
    test('HFN-HI-BLG-010 | Post shows title, वापस (BACK), पिछला / अगला (PREVIOUS / NEXT) and संबंधित पोस्ट (Related Posts)', async ({ page }) => {
        await H.openPage(page, DETAIL);
        await expect(page.locator('h1').first()).toContainText(POSTS[DETAIL]);
        await expect(page.getByRole('heading', { name: T.related })).toBeVisible();
        for (const l of [T.back, T.previous, T.next]) {
            await expect(page.getByText(exactText(l)).first()).toBeVisible();
        }
    });

    test('HFN-HI-BLG-011 | वापस (BACK) opens the blog listing (new tab)', async ({ page }) => {
        await H.openPage(page, DETAIL);
        const back = page.locator('a').filter({ has: page.getByText(exactText(T.back)) }).first();
        await H.verifyNewTab(page, back, /\/in-hi\/heartfulness-blogs\/?$/, { force: true });
    });

    test('HFN-HI-BLG-012 | पिछला (PREVIOUS) opens the previous post (new tab)', async ({ page }) => {
        await H.openPage(page, DETAIL);
        const prev = page.locator('a').filter({ has: page.getByText(exactText(T.previous)) }).first();
        await H.verifyNewTab(page, prev, /\/in-hi\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-HI-BLG-017 | अगला (NEXT) opens the next post (new tab)', async ({ page }) => {
        await H.openPage(page, DETAIL);
        const next = page.locator('a').filter({ has: page.getByText(exactText(T.next)) }).first();
        await H.verifyNewTab(page, next, /\/in-hi\/[a-z0-9-]+\/?$/i, { force: true });
    });

    test('HFN-HI-BLG-013 | Related post card opens another in-hi post', async ({ page }) => {
        await H.openPage(page, DETAIL);
        const related = page.locator('a[href*="/in-hi/heartful-suggestions"]').first();
        await H.scrollTo(related);
        await H.verifyLink(page, related, /\/in-hi\/heartful-suggestions\/?$/);
    });

    test('HFN-HI-BLG-014 | In-content links of every post are absolute (no relative link resolving to an in-hi 404)', async ({ page }) => {
        const relative = [];
        for (const slug of Object.keys(POSTS)) {
            await H.openPage(page, slug);
            await expect(page.locator('h1').first()).toBeVisible();
            for (const l of await contentLinks(page)) {
                if (!/^(https?:\/\/|\/|mailto:|tel:)/i.test(l.raw)) relative.push(`${slug}: "${l.text}" -> ${l.raw}`);
            }
        }
        expect(relative).toEqual([]);
    });

    test('HFN-HI-BLG-015 | In-content links inside in-hi posts resolve (no 404 / removed pages)', async ({ page, request }) => {
        test.setTimeout(240000);
        const broken = [];
        const urls = new Map();
        for (const slug of Object.keys(POSTS)) {
            await H.openPage(page, slug);
            await expect(page.locator('h1').first()).toBeVisible();
            for (const l of await contentLinks(page)) {
                if (/^https?:/i.test(l.abs) && !urls.has(l.abs.split('#')[0])) urls.set(l.abs.split('#')[0], slug);
            }
        }
        for (const [u, slug] of urls) {
            if (H.BOT_PROTECTED.test(new URL(u).hostname)) continue;
            const s = await H.loadStatus(request, u);
            if (s >= 400 && ![403, 405, 429, 999].includes(s)) broken.push(`${s} ${u} (on ${slug})`);
        }
        test.info().annotations.push({ type: 'link', description: `${urls.size} in-content links checked` });
        expect(broken).toEqual([]);
    });

    test('HFN-HI-BLG-016 | Each post\'s <title> / og:title names the post itself [DEF-HI-BLG-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-HI-BLG-1', '/in-hi/getting-better-sleep/ has <title> and og:title "भारत में वैलनेस रिट्रीट्स | Wellness Retreats in India" (copied from the Wellness Retreats page) instead of the post title "बेहतर नींद आना"');
        const wrong = [];
        for (const [slug, h1] of Object.entries(POSTS)) {
            await H.openPage(page, slug);
            const title = await page.title();
            const og = await page.locator('meta[property="og:title"]').first().getAttribute('content').catch(() => '');
            if (!title.includes(h1) || !(og || '').includes(h1)) wrong.push(`${slug}: title="${title}" og:title="${og}"`);
        }
        expect(wrong).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
