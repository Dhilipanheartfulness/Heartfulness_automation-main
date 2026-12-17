// Daaji.org | 05 Publications - Books: the 10 books, tabs, every New release / Know More / title link, Order Now / Buy Now,
// Listen now. All book / store links open a new tab: the URL is checked and the tab closed - nothing is bought.
const DJ = require('./daaji');
const { H, C, T, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 05 Books');

const PATH = '/publications/books';
/** All new-tab links of the books grid, with the book they belong to. */
const bookLinks = (page) => page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !a.closest('footer') && !a.closest('header')).map((a) => {
    let c = a; while (c.parentElement && !c.querySelector('h3')) c = c.parentElement;
    return { book: (c.querySelector('h3')?.innerText || '').trim(), text: (a.innerText || a.querySelector('img')?.alt || '').trim(), href: a.getAttribute('href').trim(), visible: !!a.offsetWidth };
}));
const link = (page, l) => page.locator(`a[target="_blank"][href="${l.rawHref || l.href}"]`).filter({ visible: true }).first();

test.describe('Books', () => {
    test.beforeEach(async ({ page }) => { await DJ.open(page, PATH); });

    test(T('DJ-BOOK-001'), async ({ page }) => {
        await expect(page).toHaveTitle(C.PAGES.find((p) => p.path === PATH).title);
        await expect(DJ.heading(page, /^Popular Books of Daaji$/)).toBeVisible();
        for (const [title] of C.BOOKS) await expect(page.locator('h3').filter({ hasText: new RegExp(`^\\s*${DJ.esc(title)}\\s*$`) }).first(), title).toBeVisible();
        expect(await DJ.brokenImages(page), 'broken covers').toEqual([]);
    });

    test(T('DJ-BOOK-002'), async ({ page }) => {
        for (const [name, path] of [['From the Desk of Daaji', '/publications/from-the-desk-of-daaji'], ['Huffington Post', '/publications/huffington-post'], ['Speaking Tree', '/publications/speaking-tree'], ['Books', PATH]]) {
            await DJ.open(page, name === 'Books' ? '/publications/speaking-tree' : PATH);
            await DJ.clickTo(page, page.locator(`a[href="${path}"]`).filter({ hasText: new RegExp(`^\\s*${DJ.esc(name)}\\s*$`) }).filter({ visible: true }).first(), path, { heading: /^Publications by Daaji$/, what: `tab ${name}` });
        }
    });

    test(T('DJ-BOOK-003'), async ({ page }) => {
        test.setTimeout(600000);
        const list = (await bookLinks(page)).filter((l) => /heartfulness\.org\/(books|spiritual-anatomy|global)/.test(l.href) && l.visible);
        expect(list.length, 'book page links').toBeGreaterThanOrEqual(C.BOOKS.length);
        test.info().annotations.push({ type: 'links', description: list.map((l) => `${l.book}: ${l.text || 'title'} -> ${l.href}`).join(' | ') });
        for (const l of list) {
            await DJ.open(page, PATH);
            const slug = C.BOOKS.find(([t]) => t === l.book);
            // the books site may redirect (heartfulness.org/spiritual-anatomy -> /books/spiritual-anatomy): same site + the book's slug
            const u = new URL(l.href);
            const slugOf = u.pathname.replace(/\/$/, '').split('/').pop();
            await DJ.newTab(page, link(page, l), new RegExp(DJ.esc(u.host.replace(/^www\./, '')) + '/.*' + DJ.esc(slugOf) + '/?(\\?|#|$)'));
            if (slug && !l.href.includes(slug[1].split('-')[0])) throw new Error(`${l.book}: link ${l.href} does not look like this book`);
        }
    });

    test(T('DJ-BOOK-004'), async ({ page }) => {
        test.setTimeout(600000);
        const list = (await bookLinks(page)).filter((l) => /amazon\.|amzn\.|hfnlife\.com/.test(l.href) && l.visible);
        expect(list.length, 'Order / Buy links').toBeGreaterThanOrEqual(5);
        test.info().annotations.push({ type: 'links', description: list.map((l) => `${l.book}: ${l.text} -> ${l.href}`).join(' | ') });
        for (const l of list) {
            await DJ.open(page, PATH);
            const raw = await page.evaluate((h) => [...document.querySelectorAll('a[target="_blank"]')].find((a) => a.getAttribute('href').trim() === h).getAttribute('href'), l.href);
            await DJ.newTab(page, link(page, { href: raw }), /amazon\.in|amzn\.(in|to)|hfnlife\.com/);
        }
    });

    test(T('DJ-BOOK-005'), async ({ page }) => {
        const list = (await bookLinks(page)).filter((l) => /audible\./.test(l.href) && l.visible);
        expect(list.length, 'Listen now links').toBeGreaterThanOrEqual(1);
        for (const l of list) {
            await DJ.open(page, PATH);
            await DJ.newTab(page, link(page, l), /audible\.in\/pd\//);
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
