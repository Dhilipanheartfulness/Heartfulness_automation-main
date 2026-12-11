// Books | book page - Designing Destiny (/books/designing-destiny). Common checks from book_page.js + the sections only this book has.
// Header / footer not automated; Amazon / HFN Life links are clicked (store page checked, tab closed); other sites: address only.
const P = require('./book_page');
const { B, H, T, KD, expect } = P;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | Book page - Designing Destiny');
test.use({ actionTimeout: 15000 });
const b = P.book('DD');

P.common(test, b);

test.describe('Designing Destiny - book sections', () => {
    test(T('BK-DD-011'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await H.scrollTo(page.getByRole('heading', { name: 'Available Across 8 Languages' }));
        const links = (await B.bodyLinks(page)).filter((l) => /^(amazon|hfnlife)$/i.test(l.text));
        expect(links.length, 'Amazon + HFN Life for 8 languages').toBe(16);
        // click every language link that has a real address: each must open a store product page (titles may be in the language)
        const anchors = page.locator('a').filter({ hasText: /^(amazon|hfnlife)$/i });
        expect(await anchors.count(), 'language links on the page').toBe(16);
        let clicked = 0;
        for (let i = 0; i < 16; i++) {
            const a = anchors.nth(i);
            const href = ((await a.getAttribute('href')) || '').trim();
            if (!/^https:\/\/(www\.)?(amazon\.in|hfnlife\.com)\/./.test(href)) continue; // placeholders: DEF-BK-DD-1 below
            await B.clickToStore(page, a, {}, `language link ${i + 1} (${(await a.innerText()).trim()})`);
            clicked++;
        }
        console.log(`   i ${clicked} language links clicked`);
        H.knownDefect(test, ...KD('DEF-BK-DD-1'));
        const bad = links.filter((l) => !/^https:\/\/(www\.)?(amazon\.in|hfnlife\.com)\/./.test((l.href || '').trim())).map((l) => `${l.text} -> "${l.href}"`);
        expect(bad, 'every language link goes to a product page').toEqual([]);
    });

    test(T('BK-DD-012'), async ({ page }) => {
        await B.openBooks(page, b.slug);
        await H.scrollTo(page.getByRole('heading', { name: /core idea, in four parts/ }));
        for (const h of ['The Present is the Only Lever', 'Thought Shapes the Path', 'The Mind Needs Practice', 'We Rise Together']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
