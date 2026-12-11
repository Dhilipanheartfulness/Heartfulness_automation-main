// Books | book page - The Heartfulness Way Book 2 (/books/the-heartfulness-way-book). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - The Heartfulness Way Book 2');
test.use({ actionTimeout: 15000 });
const b = P.book('HW2');

P.common(test, b);

test.describe('The Heartfulness Way Book 2 - book sections', () => {
    test(T('BK-HW2-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        const more = page.getByRole('link', { name: /Explore More/i }).first();
        await H.scrollTo(more);
        const href = await B.linkTo(more, /\/books\/the-heartfulness-way\/?$|heartfulness\.org\/global\/the-heartfulness-way/, 'Explore More');
        console.log(`   i Explore More -> ${href}`);
    });

    test(T('BK-HW2-012'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        for (const h of ['Kamlesh D. Patel', 'Elizabeth Denley', /Daaji.s Quote/, /Elizabeth.s Quote/]) {
            const el = page.getByRole('heading', { name: h }).first();
            await H.scrollTo(el);
            await expect(el).toBeVisible();
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
