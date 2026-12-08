// HFN Books | 02 Books home - page load, new-release hero, author, book list, Know More / Order / Listen, Preview, images
const { expect } = require('@playwright/test');
const B = require('./books');
const { H, T, KD } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Books | 02 Books home');

/** The book cards of "Popular Books of Daaji": every H3 that has a "Know More" link in its card. */
async function bookCards(page) {
    await B.loadAll(page);
    return page.evaluate(() => {
        const cards = [];
        for (const km of document.querySelectorAll('a')) {
            if (!/^Know More$/i.test((km.innerText || '').trim())) continue;
            let card = km.parentElement;
            while (card && !card.querySelector('h3')) card = card.parentElement;
            if (!card) continue;
            const links = [...card.querySelectorAll('a')].map((a) => ({ text: (a.innerText || '').trim(), href: a.href, raw: a.getAttribute('href'), target: a.getAttribute('target') || '' }));
            cards.push({ title: card.querySelector('h3').innerText.trim(), knowMore: { href: km.href, target: km.getAttribute('target') || '' }, links });
        }
        return cards;
    });
}

test.describe('Books home', () => {
    test.beforeEach(async ({ page }) => { await B.openBooks(page); });

    test(T('HFN-BK-HOME-001'), async ({ page }) => {
        const res = await B.openBooks(page);
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle('Heartfulness Books');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Heartfulness Books');
    });

    test(T('HFN-BK-HOME-002'), async ({ page }) => {
        // the newest book is the first card - read it from the page (it changes when a new book is released)
        const badge = page.getByRole('link', { name: /^new release\b/i }).first();
        await expect(badge).toBeVisible();
        const slug = (await badge.getAttribute('href')).replace(/^.*\/books\//, '');
        const book = B.BOOKS.find((b) => b.slug === slug);
        expect(book, `new-release book /books/${slug} should be in the catalogue`).toBeTruthy();
        // the first card of the list is the new release
        const card = (await bookCards(page))[0];
        expect(card.title, 'first card is the new-release book').toBe(book.name);
        expect(card.knowMore.href).toBe(B.pageUrl(slug));
        const order = card.links.find((l) => /^(Order|Buy) Now$/i.test(l.text));
        expect(order, 'Order Now on the new-release card').toBeTruthy();
        expect(order.target).toBe('_blank');
        expect(order.href).toMatch(book.buy);
    });

    test(T('HFN-BK-HOME-003'), async ({ page }) => {
        const h = page.getByRole('heading', { name: 'About the Author' });
        await H.scrollTo(h);
        await expect(h).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Kamlesh D. Patel' }).first()).toBeVisible();
    });

    test(T('HFN-BK-HOME-004'), async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Popular Books of Daaji' })).toBeVisible();
        const titles = (await bookCards(page)).map((c) => c.title.toLowerCase());
        const missing = B.BOOKS.filter((b) => !titles.some((t) => t.startsWith(b.name.toLowerCase().replace(/,/g, '')) || t.replace(/,/g, '') === b.name.toLowerCase().replace(/,/g, '')));
        expect(missing.map((b) => b.name), `listed: ${titles.join(' | ')}`).toEqual([]);
        expect(titles.length).toBeGreaterThanOrEqual(B.BOOKS.length);
    });

    test(T('HFN-BK-HOME-005'), async ({ page, request }) => {
        test.setTimeout(240000);
        const cards = await bookCards(page);
        expect(cards.length).toBeGreaterThanOrEqual(B.BOOKS.length);
        const problems = [];
        for (const c of cards) {
            const onApp = c.knowMore.href.startsWith(B.BASE + '/');
            if (onApp && c.knowMore.target === '_blank') problems.push(`${c.title}: Books-app page opens in a new tab`);
            if (!onApp && c.knowMore.target !== '_blank') problems.push(`${c.title}: external page ${c.knowMore.href} opens in the same tab`);
            const s = await B.status(request, c.knowMore.href);
            if (s >= 400 || s === 0) problems.push(`${c.title}: Know More ${c.knowMore.href} -> ${s}`);
        }
        expect(problems).toEqual([]);
        // click through one Books-app book and come back
        const first = cards.find((c) => c.knowMore.href.startsWith(B.BASE + '/'));
        const book = B.BOOKS.find((b) => first.knowMore.href.endsWith('/' + b.slug));
        await page.locator(`a[href="/books/${book.slug}"]`).filter({ hasText: /Know More/i }).first().click();
        await expect(page).toHaveURL(B.pageUrl(book.slug));
        await expect(page.getByRole('heading', { level: 1, name: book.h1 })).toBeVisible();
        await page.goBack();
        await expect(page).toHaveURL(/\/books\/?$/);
    });

    test(T('HFN-BK-HOME-006'), async ({ page, request }) => {
        test.setTimeout(240000);
        const cards = await bookCards(page);
        const orders = cards.flatMap((c) => c.links.filter((l) => /^(Order|Buy) Now$/i.test(l.text)).map((l) => ({ ...l, book: c.title })));
        expect(orders.length, 'every book has Order / Buy Now').toBeGreaterThanOrEqual(cards.length);
        const wrong = orders.filter((o) => o.target !== '_blank' || !/amazon\.in|amzn\.in|hfnlife\.com|flipkart\.com/.test(o.href)).map((o) => `${o.book}: ${o.href} (${o.target})`);
        expect(wrong, 'Order / Buy Now must open a retailer in a new tab').toEqual([]);
        const bad = await B.failingUrls(request, orders.map((o) => o.href));
        expect(bad, 'retailer pages should respond').toEqual([]);
        await H.verifyNewTab(page, page.getByRole('link', { name: /^(Order|Buy) Now$/i }).first(), /amazon\.in|amzn\.in|hfnlife\.com/);
    });

    test(T('HFN-BK-HOME-007'), async ({ page, request }) => {
        const cards = await bookCards(page);
        const listen = cards.flatMap((c) => c.links.filter((l) => /^Listen Now$/i.test(l.text)));
        expect(listen.length).toBeGreaterThan(0);
        expect(listen.filter((l) => l.target !== '_blank' || !/audible\.in\/pd\//.test(l.href)).map((l) => l.href)).toEqual([]);
        expect(await B.failingUrls(request, listen.map((l) => l.href))).toEqual([]);
        await H.verifyNewTab(page, page.getByRole('link', { name: /^Listen Now$/i }).first(), /audible\.in/);
    });

    test(T('HFN-BK-HOME-008'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-BK-HOME-1'));
        const preview = page.getByRole('button', { name: /^Preview/ }).first();
        await H.scrollTo(preview);
        const startUrl = page.url();
        const popup = page.context().waitForEvent('page', { timeout: 10000 }).catch(() => null);
        await preview.click();
        const opened = await popup;
        const dialog = await page.locator('[role="dialog"], dialog[open], iframe[src*=".pdf"], embed[src*=".pdf"]').filter({ visible: true }).count();
        expect(Boolean(opened) || dialog > 0 || page.url() !== startUrl, 'clicking Preview should open a book preview').toBe(true);
    });

    test(T('HFN-BK-HOME-009'), async ({ page }) => {
        expect(await B.brokenImages(page)).toEqual([]);
    });

    test(T('HFN-BK-HOME-010'), async ({ page }) => {
        const errors = H.trackPageErrors(page);
        await B.openBooks(page);
        await B.loadAll(page);
        expect(errors).toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
