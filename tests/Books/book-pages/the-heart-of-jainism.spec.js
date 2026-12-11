// Books | book page - The Heart of Jainism (/books/the-heart-of-jainism). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - The Heart of Jainism');
test.use({ actionTimeout: 15000 });
const b = P.book('HJ');

P.common(test, b);

test.describe('The Heart of Jainism - book sections', () => {
    test(T('BK-HJ-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await H.scrollTo(page.getByRole('heading', { name: 'Key highlights' }));
        for (const h of ['Profound Wisdom, Made Simple', 'Karma, meditation, liberation', 'Philosophy meets practice', 'Relevant to modern life']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
