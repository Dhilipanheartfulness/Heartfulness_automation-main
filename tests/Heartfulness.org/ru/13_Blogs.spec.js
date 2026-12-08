// HFN ru | Блоги о сердечности (Heartfulness Blogs): listing + pagination, search, sample posts + HTTP check of every post,
// blog detail (BACK / PREVIOUS / NEXT, related posts), in-content links and page titles.
// Mirrors tests/Heartfulness.org/in-en/13_Blogs.spec.js (HFN-BLG-xxx -> HFN-RU-BLG-xxx).
// The posts are READ FROM THE LISTING (all pages) - nothing is tied to a fixed post, so new / removed posts do not
// break the suite. At the time of writing (25-Nov-2026) the ru listing has 4 posts on a single page (no pager).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 13 Blogs - listing, search, post detail');

const LISTING = 'heartfulness-blogs/';
const T = {
    heading: 'Блоги о сердечности',         // listing H1
    search: 'Поиск',                         // search placeholder
    noRecords: 'Записи не найдены',          // "No Records Found"
    back: 'Назад',
    previous: 'Предыдущий',
    next: 'Следующий',
    related: 'Похожие посты',                     // "Related Posts"
};
const exactText = (s) => new RegExp(`^\\s*${s}\\s*$`, 'iu'); // labels are styled upper-case; the page text is mixed case
const RU_POST = /\/ru\/[^/?#]+\/?$/i;

// blog cards only - not header links such as the 360 virtual-tour icon (added to the header Dec 2026)
const postLinks = (page) => page.locator('a[href*="/ru/"]:not(header a):not([href*="virtual-tour"])').filter({ has: page.locator('img') }).filter({ visible: true });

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

/** Titles + links of the posts currently shown on the listing (title links = links without an image). */
const listedPosts = (page) => page.evaluate(() => {
    const out = [];
    for (const a of document.querySelectorAll('main a[href*="/ru/"]')) {
        if (a.closest('header, footer') || a.getBoundingClientRect().width === 0 || a.querySelector('img') || !a.innerText.trim()) continue;
        const img = [...document.querySelectorAll(`a[href="${a.getAttribute('href')}"]`)].find((x) => x.querySelector('img'));
        out.push({ title: a.innerText.trim(), href: a.getAttribute('href'), imageHref: img ? img.getAttribute('href') : null });
    }
    return out;
});

/** The numbered pager buttons/links of the listing ("1", "2", ...). */
const pagerNumbers = (page) => page.locator('main').getByText(/^\s*\d+\s*$/).filter({ visible: true });

/** Every post of every listing page (opens the listing and walks the pager). */
async function allPosts(page) {
    await H.openPage(page, LISTING);
    await expect.poll(async () => (await listedPosts(page)).length, { message: 'listing should show posts' }).toBeGreaterThan(0);
    const pages = Math.max(1, await pagerNumbers(page).count());
    const posts = [];
    for (let n = 1; n <= pages; n++) {
        if (n > 1) {
            const before = JSON.stringify(await listedPosts(page));
            await pagerNumbers(page).filter({ hasText: new RegExp(`^\\s*${n}\\s*$`) }).first().click();
            await expect.poll(async () => JSON.stringify(await listedPosts(page)), { message: `listing page ${n} should show other posts` }).not.toBe(before);
        }
        for (const p of await listedPosts(page)) if (!posts.some((x) => x.href === p.href)) posts.push({ ...p, page: n });
    }
    return posts;
}

test.describe('Blogs listing', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, LISTING); });

    test('HFN-RU-BLG-001 | Listing shows heading, search box and post cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: T.heading })).toBeVisible();
        await expect(page.getByPlaceholder(T.search)).toBeVisible();
        await expect.poll(() => postLinks(page).count()).toBeGreaterThanOrEqual(3);
    });

    test('HFN-RU-BLG-002 | Pagination: page 2 lists other posts', async ({ page }) => {
        await expect.poll(async () => (await listedPosts(page)).length).toBeGreaterThan(0);
        const first = (await listedPosts(page)).map((p) => p.href);
        const two = pagerNumbers(page).filter({ hasText: /^\s*2\s*$/ }).first();
        if (!(await two.count())) { test.info().annotations.push({ type: 'warning', description: 'listing has a single page today' }); return; }
        await two.click();
        await expect.poll(async () => (await listedPosts(page)).map((p) => p.href).filter((h) => !first.includes(h)).length,
            { message: 'page 2 should list posts that are not on page 1' }).toBeGreaterThan(0);
    });

    test('HFN-RU-BLG-003 | Pagination: Next / Previous move between the listing pages', async ({ page }) => {
        await expect.poll(async () => (await listedPosts(page)).length).toBeGreaterThan(0);
        const next = page.getByText(/^\s*(Next|Следующая|Далее)\s*$/iu).filter({ visible: true }).first();
        if (!(await next.count())) { test.info().annotations.push({ type: 'warning', description: 'listing has a single page today' }); return; }
        const page1 = JSON.stringify(await listedPosts(page));
        await next.click();
        await expect.poll(async () => JSON.stringify(await listedPosts(page)), { message: 'Next should show another page' }).not.toBe(page1);
        await page.getByText(/^\s*(Previous|Предыдущая|Назад)\s*$/iu).filter({ visible: true }).first().click();
        await expect.poll(async () => JSON.stringify(await listedPosts(page)), { message: 'Previous should return to page 1' }).toBe(page1);
    });

    test('HFN-RU-BLG-004 | Search for a word of a listed post title returns that post', async ({ page }) => {
        await expect.poll(async () => (await listedPosts(page)).length).toBeGreaterThan(0);
        // the word is taken from the listing itself (posts can change): longest word of the first post title
        const post = (await listedPosts(page))[0];
        const word = post.title.split(/\s+/).map((w) => w.replace(/[^\p{L}\p{M}]/gu, '')).sort((a, b) => b.length - a.length)[0];
        test.info().annotations.push({ type: 'search', description: `blog search word: ${word} (from "${post.title}")` });
        await searchListing(page, word, async () => {
            await expect(page.locator(`a[href="${post.href}"]`).filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });
        });
    });

    test(`HFN-RU-BLG-005 | Search with no match shows "${T.noRecords}" (No Records Found)`, async ({ page }) => {
        await searchListing(page, 'zzqqxx', async () => {
            await expect(page.getByText(T.noRecords)).toBeVisible({ timeout: 5000 });
        });
        await expect(postLinks(page)).toHaveCount(0);
    });

    test('HFN-RU-BLG-006 | Special characters in search do not break the page', async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await page.getByPlaceholder(T.search).fill('<script>alert(1)</script>%$#');
        await page.getByPlaceholder(T.search).press('Enter');
        await expect(page.getByRole('heading', { name: T.heading })).toBeVisible();
        expect(errors.filter((e) => e.startsWith('pageerror'))).toEqual([]);
    });

    test('HFN-RU-BLG-007 | Clicking a post card opens the post on ru', async ({ page }) => {
        await expect.poll(() => postLinks(page).count()).toBeGreaterThan(0);
        const href = await postLinks(page).first().getAttribute('href');
        await postLinks(page).first().click();
        await expect(page).toHaveURL(new RegExp(H.esc(new URL(href, H.BASE_URL).pathname.replace(/\/$/, '')) + '/?$', 'i'));
        await expect(page.locator('h1').first()).toBeVisible();
    });
});

// ======================================================================================
// Posts: 3 SAMPLE posts of the listing are clicked through in full (first, middle and last post);
// EVERY post of every listing page gets a fast HTTP check (HFN-RU-BLG-030).
const SAMPLES = [
    { id: 'HFN-RU-BLG-021', post: 'first' },
    { id: 'HFN-RU-BLG-022', post: 'middle' },
    { id: 'HFN-RU-BLG-023', post: 'last' },
];

test.describe('Blogs - sample posts and every post link', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, LISTING);
        await expect.poll(async () => (await listedPosts(page)).length, { message: 'listing should show posts' }).toBeGreaterThan(0);
    });

    for (const s of SAMPLES) {
        test(`${s.id} | Listing, ${s.post} post of page 1: opens and loads correctly (title, ${T.back}, ${T.previous} / ${T.next})`, async ({ page }) => {
            const posts = await listedPosts(page);
            const i = s.post === 'first' ? 1 : s.post === 'last' ? posts.length : Math.ceil(posts.length / 2);
            const { title, href, imageHref } = posts[i - 1];
            expect(imageHref, `"${title}": image link should open the same post as the title`).toBe(href);
            const link = page.locator(`a[href="${href}"]`).filter({ hasText: title }).filter({ visible: true }).first();
            await H.scrollTo(link);
            await link.click();
            // compare decoded paths (non-ASCII slugs are percent-encoded)
            await expect.poll(() => decodeURI(new URL(page.url()).pathname).replace(/\/$/, ''), { timeout: 30000 })
                .toBe(decodeURI(new URL(href, H.BASE_URL).pathname).replace(/\/$/, ''));
            await expect(page.getByRole('heading', { name: /Page Not Found/i })).toHaveCount(0);
            const h1 = (await page.locator('h1').first().innerText()).trim();
            expect(h1.length, `"${title}" post should have a title`).toBeGreaterThan(3);
            await expect(page.getByText(exactText(T.back)).first(), `"${title}" post navigation`).toBeAttached();
            await expect(page.getByText(new RegExp(`^\\s*(${T.previous}|${T.next})\\s*$`, 'i')).first(), `"${title}" post navigation`).toBeAttached();
            test.info().annotations.push({ type: 'link', description: `#${i}: "${title}" -> ${decodeURI(href)} (H1: "${h1.slice(0, 60)}")` });
        });
    }

    test('HFN-RU-BLG-030 | Every post of every listing page loads (HTTP) and its image link matches its title link', async ({ page, request }) => {
        test.setTimeout(300000);
        const posts = await allPosts(page);
        const mismatched = posts.filter((x) => x.imageHref !== x.href).map((x) => `"${x.title}" image -> ${x.imageHref}, title -> ${x.href}`);
        const broken = [];
        for (let k = 0; k < posts.length; k += 4) { // 4 requests at a time
            await Promise.all(posts.slice(k, k + 4).map(async ({ title, href }) => {
                const s = await H.loadStatus(request, new URL(href, H.BASE_URL).href).catch((e) => String(e.message || e));
                if (typeof s !== 'number' || s >= 400) broken.push(`${s} "${title}" -> ${href}`);
            }));
        }
        test.info().annotations.push({ type: 'link', description: `${posts.length} posts on ${Math.max(...posts.map((p) => p.page))} listing page(s) checked` });
        expect(posts.length, 'listing should show posts').toBeGreaterThan(0);
        expect(mismatched, 'image link and title link should open the same post').toEqual([]);
        expect(broken, 'every listed post should load').toEqual([]);
    });
});

/** Links inside the post body (header / footer navigation and in-page anchors excluded). */
const contentLinks = (page) => page.locator('a[href]').evaluateAll((as) => as
    .filter((a) => !a.closest('header, footer, nav'))
    .map((a) => ({ raw: a.getAttribute('href'), abs: a.href, text: a.innerText.trim() }))
    .filter((l) => l.raw && !l.raw.startsWith('#')));

/**
 * Open a post of the listing that has both PREVIOUS and NEXT (the newest post has no NEXT, the oldest no PREVIOUS) and,
 * if possible, related posts. The posts are read from the listing, so the scenarios do not depend on a fixed post.
 */
async function openFirstPost(page) {
    await H.openPage(page, LISTING);
    await expect.poll(async () => (await listedPosts(page)).length).toBeGreaterThan(1);
    const posts = await listedPosts(page);
    const order = [...posts.slice(Math.floor(posts.length / 2)), ...posts.slice(0, Math.floor(posts.length / 2))];
    let fallback = null;
    for (const post of order) {
        await H.openPage(page, new URL(post.href, H.BASE_URL).pathname.replace(/^\/ru\//, ''));
        await expect(page.locator('h1').first()).toBeVisible();
        const has = async (t) => (await page.getByText(exactText(t)).count()) > 0;
        if (await has(T.previous) && await has(T.next)) {
            fallback = fallback || post;
            const related = await page.locator(`main a[href*="/ru/"]:not([href="${post.href}"])`).filter({ has: page.locator('img') }).count();
            if (related) return post;
        }
    }
    if (fallback) { await H.openPage(page, new URL(fallback.href, H.BASE_URL).pathname.replace(/^\/ru\//, '')); return fallback; }
    throw new Error(`no listed post has both ${T.previous} and ${T.next}`);
}

const BLG2 = 'Blog posts "Heartfulness sugestije" (/ru/becoming-whole/) and "Становясь целостным" (/ru/heartful-suggestions/) link "www.heartfulnessmagazine.com" without https:// - the relative link opens /ru/<post>/www.heartfulnessmagazine.com, a 404 page';

test.describe('Blog detail', () => {
    test(`HFN-RU-BLG-010 | Post shows title, ${T.back} (BACK), ${T.previous} / ${T.next} (PREVIOUS / NEXT) and ${T.related} (Related Posts)`, async ({ page }) => {
        const post = await openFirstPost(page);
        await expect(page.locator('h1').first()).toBeVisible();
        test.info().annotations.push({ type: 'link', description: `post: ${post.title}` });
        await expect(page.getByRole('heading', { name: T.related })).toBeVisible();
        for (const l of [T.back, T.previous, T.next]) {
            await expect(page.getByText(exactText(l)).first()).toBeVisible();
        }
    });

    test(`HFN-RU-BLG-011 | ${T.back} (BACK) opens the blog listing (new tab)`, async ({ page }) => {
        await openFirstPost(page);
        const back = page.locator('a').filter({ has: page.getByText(exactText(T.back)) }).first();
        await H.verifyNewTab(page, back, /\/ru\/heartfulness-blogs\/?$/, { force: true });
    });

    test(`HFN-RU-BLG-012 | ${T.previous} (PREVIOUS) opens the previous post (new tab)`, async ({ page }) => {
        await openFirstPost(page);
        const prev = page.locator('a').filter({ has: page.getByText(exactText(T.previous)) }).first();
        await H.verifyNewTab(page, prev, RU_POST, { force: true });
    });

    test(`HFN-RU-BLG-017 | ${T.next} (NEXT) opens the next post (new tab)`, async ({ page }) => {
        await openFirstPost(page);
        const next = page.locator('a').filter({ has: page.getByText(exactText(T.next)) }).first();
        await H.verifyNewTab(page, next, RU_POST, { force: true });
    });

    test('HFN-RU-BLG-013 | Related post card opens another ru post', async ({ page }) => {
        const post = await openFirstPost(page);
        const own = new URL(post.href, H.BASE_URL).pathname;
        const related = page.locator('main a[href*="/ru/"]').filter({ has: page.locator('img') })
            .filter({ hasNot: page.locator(`[href="${post.href}"]`) }).filter({ visible: true }).first();
        await H.scrollTo(related);
        const href = await related.getAttribute('href');
        expect(new URL(href, H.BASE_URL).pathname, 'related card links another post').not.toBe(own);
        await H.verifyLink(page, related, RU_POST);
    });

    test('HFN-RU-BLG-014 | In-content links of every post are absolute (no relative link resolving to a ru 404) ', async ({ page }) => {
        // (jp DEF-JP-BLG-2 - relative in-content links resolving to 404 - does not occur in the ru posts)
        test.setTimeout(300000);
        const relative = [];
        for (const p of await allPosts(page)) {
            await H.openPage(page, new URL(p.href, H.BASE_URL).pathname.replace(/^\/ru\//, ''));
            await expect(page.locator('h1').first()).toBeVisible();
            for (const l of await contentLinks(page)) {
                if (!/^(https?:\/\/|\/|mailto:|tel:)/i.test(l.raw)) relative.push(`${decodeURI(p.href)}: "${l.text}" -> ${l.raw}`);
            }
        }
        expect(relative).toEqual([]);
    });

    test('HFN-RU-BLG-015 | In-content links inside ru posts resolve (no 404 / removed pages) ', async ({ page, request }) => {
        // (jp DEF-JP-BLG-2 - relative in-content links resolving to 404 - does not occur in the ru posts)
        test.setTimeout(400000);
        const broken = [];
        const urls = new Map();
        for (const p of await allPosts(page)) {
            await H.openPage(page, new URL(p.href, H.BASE_URL).pathname.replace(/^\/ru\//, ''));
            await expect(page.locator('h1').first()).toBeVisible();
            for (const l of await contentLinks(page)) {
                if (/^https?:/i.test(l.abs) && !urls.has(l.abs.split('#')[0])) urls.set(l.abs.split('#')[0], decodeURI(p.href));
            }
        }
        for (const [u, slug] of urls) {
            if (H.BOT_PROTECTED.test(new URL(u).hostname)) continue;
            const s = await H.loadStatus(request, u);
            if (s >= 400 && ![403, 405, 429, 999].includes(s) && !H.KNOWN_BROKEN[u]) broken.push(`${s} ${u} (on ${slug})`);
        }
        test.info().annotations.push({ type: 'link', description: `${urls.size} in-content links checked` });
        expect(broken).toEqual([]);
    });

    test('HFN-RU-BLG-016 | Each post has its own <title> / og:title (not copied from another post)', async ({ page }) => {
        test.setTimeout(300000);
        const seen = new Map(); // title -> posts using it
        for (const p of await allPosts(page)) {
            await H.openPage(page, new URL(p.href, H.BASE_URL).pathname.replace(/^\/ru\//, ''));
            const title = (await page.title()).trim();
            const og = (await page.locator('meta[property="og:title"]').first().getAttribute('content').catch(() => '')) || '';
            expect(title, `${decodeURI(p.href)} should have a <title>`).not.toBe('');
            for (const t of new Set([title, og.trim()].filter(Boolean))) seen.set(t, [...(seen.get(t) || []), decodeURI(p.href)]);
        }
        const copied = [...seen].filter(([, posts]) => posts.length > 1).map(([t, posts]) => `"${t}" used by ${posts.length} posts: ${posts.join(', ')}`);
        expect(copied, 'a post title must not be reused by other posts').toEqual([]);
    });

    test('HFN-RU-BLG-018 | No post has a placeholder / test <title> instead of its own title [DEF-RU-BLG-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-BLG-1', 'ru blog post "Лучший сон" (/ru/getting-better-sleep/) has the browser title and og:title "тестирование" ("testing") - a test placeholder; shared links and search results show "тестирование | Heartfulness"');
        test.setTimeout(300000);
        const placeholder = [];
        for (const p of await allPosts(page)) {
            await H.openPage(page, new URL(p.href, H.BASE_URL).pathname.replace(/^\/ru\//, ''));
            const title = (await page.title()).trim();
            if (/^(тест|test|testing|тестирование|Experience Meditation|ОПЫТ МЕДИТАЦИИ)(?=\s|$)/iu.test(title)) placeholder.push(`${decodeURI(p.href)} ("${p.title}"): "${title}"`);
        }
        expect(placeholder, 'posts with a placeholder / generic title').toEqual([]);
    });

    test('HFN-RU-BLG-019 | "Heartful suggestions" post is named "Сердечные предложения" (not "предположения" = assumptions) [DEF-RU-BLG-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-BLG-2', 'The "Heartful suggestions" post is headed and listed as "Сердечные предположения" ("heartfelt ASSUMPTIONS" - mistranslation) on the blog listing, home cards and the post itself, while its own browser title says "Сердечные предложения" (suggestions)');
        await H.openPage(page, 'heartful-suggestions/');
        await expect(page.getByRole('heading', { name: 'Сердечные предположения' })).toHaveCount(0, { timeout: 5000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
