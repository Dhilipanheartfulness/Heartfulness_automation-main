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
        // page content replaced on 16-Dec-2026 (DEF-BK-WB-1 / DEF-BK-WB-2 fixed): parenting topics + the nine principles
        for (const t of ['Wisdom Is Caught, Not Taught', 'Building Wisdom Bridges', 'For Every Stage of Family Life', 'Practical, Not Preachy']) expect(all, t).toContain(t);
        const h2 = await page.locator('h2').evaluateAll((hs) => hs.map((h) => h.innerText.trim()));
        expect(h2, 'section').toContain('The Nine Principles');
        const principles = await page.locator('h2', { hasText: 'The Nine Principles' }).first().evaluate((h) => {
            const out = []; let el = h.closest('section') || h.parentElement;
            el.querySelectorAll('h3').forEach((x) => out.push(x.innerText.trim()));
            return out;
        });
        console.log(`   i ${principles.length} principles: ${principles.slice(0, 3).join(' | ')} ...`);
        expect(principles.length, 'The Nine Principles').toBe(9);
    });

    test(T('BK-WB-012'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await B.loadAll(page);
        expect(await page.title(), 'tab title').toMatch(/Wisdom Bridge.*Parenting/i);
        const text = await page.evaluate(() => [...document.querySelectorAll('h2, h3')].filter((h) => !h.closest('header,footer')).map((h) => h.innerText).join(' | '));
        const other = [...new Set((text.match(/Chakras|Wandering Nerve|Pranahuti|nervous system/gi) || []))];
        console.log(`   i Spiritual Anatomy topics on the page: ${JSON.stringify(other)}`);
        expect(other, "another book's topics on the Wisdom Bridge page").toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
