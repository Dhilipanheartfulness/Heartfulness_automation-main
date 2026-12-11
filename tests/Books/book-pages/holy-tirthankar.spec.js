// Books | book page - Holy Tirthankars (/books/holy-tirthankar). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - Holy Tirthankars');
test.use({ actionTimeout: 15000 });
const b = P.book('HT');

P.common(test, b);

test.describe('Holy Tirthankars - book sections', () => {
    test(T('BK-HT-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        const fb = page.getByRole('link', { name: 'Read Full Feedback' });
        expect(await fb.count()).toBeGreaterThanOrEqual(3);
        for (let i = 0; i < await fb.count(); i++) await B.linkTo(fb.nth(i), /\.pdf(\?|$)/i, `Read Full Feedback ${i + 1}`);
    });

    test(T('BK-HT-012'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        const more = page.getByRole('button', { name: /Read more/i }).first();
        await H.scrollTo(more);
        const textLength = () => page.evaluate(() => document.body.innerText.length);
        const before = await textLength();
        await more.click();
        await expect.poll(textLength, { message: 'biography expands' }).toBeGreaterThan(before + 20);
    });

    test(T('BK-HT-013'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        H.knownDefect(test, ...KD('DEF-BK-HT-1'));
        const bad = [];
        for (const name of ['Aalaya Virutchangal', 'Final Saral Book', 'Elephant Book Tamil Saba']) {
            const href = await page.locator('a').filter({ has: page.getByRole('button', { name }) }).first().getAttribute('href');
            if (!href || href === '#' || !/^https?:\/\//.test(href)) bad.push(`${name} -> "${href}"`);
        }
        expect(bad, 'co-author books must link to a real page').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
