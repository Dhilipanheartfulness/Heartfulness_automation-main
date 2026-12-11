// Books | book page - Wisdom Bridge (/books/the-wisdom-bridge). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; links to other sites: address only, never opened.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - Wisdom Bridge');
test.use({ actionTimeout: 15000 });
const b = P.book('WB');

P.common(test, b);

test.describe('Wisdom Bridge - book sections', () => {
    const topics = (page) => page.locator('h3').evaluateAll((hs) => hs.map((h) => h.innerText.trim()));

    test(T('BK-WB-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await B.loadAll(page);
        const all = await topics(page);
        for (const t of ['The Body as Instrument', "The Heart's Intelligence", 'Science Meets Sadhana', 'A Map for the Modern Seeker']) expect(all, t).toContain(t);
        H.knownDefect(test, ...KD('DEF-BK-WB-1'));
        expect(all.filter((t) => /Systemsa/.test(t)), 'misspelt topic headings').toEqual([]);
    });

    test(T('BK-WB-012'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await B.loadAll(page);
        expect(await page.title(), 'tab title').toMatch(/Wisdom Bridge.*Parenting/i);
        const text = await page.evaluate(() => [...document.querySelectorAll('h2, h3')].filter((h) => !h.closest('header,footer')).map((h) => h.innerText).join(' | '));
        const other = [...new Set((text.match(/Chakras|Wandering Nerve|Pranahuti|nervous system/gi) || []))];
        console.log(`   i Spiritual Anatomy topics on the page: ${JSON.stringify(other)}`);
        H.knownDefect(test, ...KD('DEF-BK-WB-2'));
        expect(other, "another book's topics on the Wisdom Bridge page").toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
