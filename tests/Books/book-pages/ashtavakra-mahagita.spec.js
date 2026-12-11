// Books | book page - Ashtavakra Mahagita (/books/ashtavakra-mahagita). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - Ashtavakra Mahagita');
test.use({ actionTimeout: 15000 });
const b = P.book('AM');

P.common(test, b);

test.describe('Ashtavakra Mahagita - book sections', () => {
    test(T('BK-AM-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await H.scrollTo(page.getByRole('heading', { name: 'What the five prescriptions awaken' }));
        for (const p of ['Kshama', 'Arjava', 'Daya', 'Santosha', 'Satya']) {
            await expect(page.getByRole('heading', { name: new RegExp('^' + p + ' ') }).first()).toBeVisible();
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
