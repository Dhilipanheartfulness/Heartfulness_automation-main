// Books | 03 Order / Buy Now and Listen Now.
// Order / Buy Now is CLICKED (user, 11-Dec-2026): the new tab must land on this book's Amazon / HFN Life product page, then it is closed -
// nothing is done on the store. Listen Now (Audible) is checked by address and new-tab setting only (never opened).
const B = require('./books');
const { T, expect } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Books | 03 Order and Listen');
test.use({ actionTimeout: 15000 });

const orderBook = (b) => async ({ page }) => {
    if (!page.url().startsWith(B.BASE)) await B.openBooks(page);
    const buy = B.card(page, b.name).getByRole('link', { name: /^(Order|Buy) now$/i });
    const href = await B.linkTo(buy, b.order[1], `"${b.order[0]}"`);
    if (href !== href.trim()) console.log(`   i ${b.name}: the address starts / ends with a space (OBS-BK-4)`);
    expect(href.trim(), 'store address').toMatch(/^https:\/\/(www\.)?(amazon\.in|amzn\.in|hfnlife\.com)\/./);
    await B.clickToStore(page, buy, { title: b.storeTitle, isbn: b.isbn }, `${b.name} "${b.order[0]}"`);
};

// two halves so the store pages load in parallel workers
const half = Math.ceil(B.BOOKS.length / 2);
for (const [part, books] of [['Order / Buy Now 1', B.BOOKS.slice(0, half)], ['Order / Buy Now 2', B.BOOKS.slice(half)]]) {
    test.describe(part, () => {
        for (const b of books) test(T(`BK-ORD-${b.code}`), orderBook(b));
    });
}

test.describe('Listen Now', () => {
    for (const b of B.BOOKS.filter((x) => x.listen)) {
        test(T(`BK-LSN-${b.code}`), async ({ page }) => {
            if (!page.url().startsWith(B.BASE)) await B.openBooks(page);
            const listen = B.card(page, b.name).getByRole('link', { name: /^Listen Now$/ });
            const href = await B.linkTo(listen, B.AUDIBLE, 'Listen Now'); // address checked, not opened
            expect(href, 'audiobook of this book').toMatch(b.listen);
        });
    }
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
