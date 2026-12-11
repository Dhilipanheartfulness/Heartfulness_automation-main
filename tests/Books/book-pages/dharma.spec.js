// Books | book page - Dharma (/books/dharma). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - Dharma');
test.use({ actionTimeout: 15000 });
const b = P.book('DH');

P.common(test, b);

test.describe('Dharma - book sections', () => {
    test(T('BK-DH-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await H.scrollTo(page.getByRole('heading', { name: 'A companion workbook' }));
        for (const h of ['Chapter reflections', 'Contemplative and journaling questions', 'Practical exercises', /Daily sādhanā tracker/]) {
            await expect(page.getByRole('heading', { name: h }).first()).toBeVisible();
        }
    });

    test(T('BK-DH-012'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        const sec = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Key takeaways from the book' }) }).filter({ has: page.locator('h3') }).last();
        await H.scrollTo(sec);
        const items = await sec.locator('h3').allInnerTexts();
        console.log(`   i ${items.length} takeaways`);
        expect(items.length).toBe(9);
        expect(items[0].trim()).toBe('Dharma belongs to life.');
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
