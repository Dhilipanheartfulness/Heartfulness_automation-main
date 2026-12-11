// Books | book page - The Power of Paradox (/books/the-power-of-paradox). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - The Power of Paradox');
test.use({ actionTimeout: 15000 });
const b = P.book('POP');

P.common(test, b);

test.describe('The Power of Paradox - book sections', () => {
    test(T('BK-POP-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await H.scrollTo(page.getByRole('heading', { name: 'Endorsement' }));
        for (const n of ['Shri Ram Nath Kovind', 'Shri Narendra Modi', 'Mr. Kabir Bedi', 'Dr. Sharon Salzberg']) {
            await expect(page.getByRole('heading', { name: n, exact: true }).first()).toBeAttached();
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
