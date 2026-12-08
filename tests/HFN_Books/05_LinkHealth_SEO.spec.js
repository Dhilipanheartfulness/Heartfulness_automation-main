// HFN Books | 05 Link health + SEO - every page: links respond, no placeholder links, meta description, one H1,
// canonical / og:image
const { expect } = require('@playwright/test');
const B = require('./books');
const { H, T, KD } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Books | 05 Link health and SEO');

// Known defects per scenario (verified 04-Dec-2026)
const KNOWN = {
    'HFN-BK-LNK-005': 'DEF-BK-LNK-1', 'HFN-BK-LNK-007': 'DEF-BK-LNK-1', 'HFN-BK-LNK-006': 'DEF-BK-LNK-2',
    'HFN-BK-LNK-106': 'DEF-BK-HT-1', 'HFN-BK-LNK-108': 'DEF-BK-DD-1',
    'HFN-BK-SEO-005': 'DEF-BK-SEO-1', 'HFN-BK-SEO-007': 'DEF-BK-SEO-1',
    'HFN-BK-SEO-105': 'DEF-BK-SEO-2', 'HFN-BK-SEO-107': 'DEF-BK-SEO-2',
    'HFN-BK-SEO-206': 'DEF-BK-SEO-3',
};
const known = (id) => { if (KNOWN[id]) H.knownDefect(test, ...KD(KNOWN[id])); };

B.PAGES.forEach((p, i) => {
    const n = String(i + 1).padStart(3, '0');
    test.describe(`${p.name}`, () => {
        test.beforeEach(async ({ page }) => { await B.openBooks(page, p.slug); await B.loadAll(page); });

        test(T(`HFN-BK-LNK-${n}`), async ({ page, request }) => {
            test.setTimeout(300000);
            known(`HFN-BK-LNK-${n}`);
            const urls = (await B.allLinks(page)).map((l) => l.url.split('#')[0]).filter((u) => /^https?:/.test(u));
            const bad = await B.failingUrls(request, urls);
            expect(bad.map((x) => `${x.status} ${x.url}`), 'links answering 4xx / 5xx').toEqual([]);
        });

        test(T(`HFN-BK-LNK-${i + 101}`), async ({ page }) => {
            known(`HFN-BK-LNK-${i + 101}`);
            const ph = (await B.allLinks(page)).filter((l) => l.href !== null && /^\s*(#|\/)?\s*$/.test(l.href));
            expect(ph.map((l) => `"${l.text || '(no text)'}" -> "${l.href}"`), 'placeholder links').toEqual([]);
        });

        test(T(`HFN-BK-SEO-${n}`), async ({ page }) => {
            known(`HFN-BK-SEO-${n}`);
            const desc = await page.locator('meta[name="description"]').first().getAttribute('content').catch(() => null);
            expect(desc, 'meta description present').toBeTruthy();
            expect(desc.trim().length, 'meta description length').toBeGreaterThanOrEqual(50);
            expect(desc, 'meta description is not placeholder text').not.toMatch(/lorem ipsum/i);
        });

        test(T(`HFN-BK-SEO-${i + 101}`), async ({ page }) => {
            known(`HFN-BK-SEO-${i + 101}`);
            const h1 = await page.locator('h1').evaluateAll((els) => els.map((e) => e.innerText.trim()));
            expect(h1.length, `H1s found: ${JSON.stringify(h1)}`).toBe(1);
            expect(h1[0].length).toBeGreaterThan(0);
        });

        test(T(`HFN-BK-SEO-${i + 201}`), async ({ page }) => {
            known(`HFN-BK-SEO-${i + 201}`);
            const canonical = await page.locator('link[rel="canonical"]').first().getAttribute('href').catch(() => null);
            if (p.slug) expect(canonical, 'canonical URL').toBe(B.pageUrl(p.slug));
            else if (canonical) expect(canonical.replace(/\/$/, '')).toBe(B.BASE);
            const og = await page.locator('meta[property="og:image"]').first().getAttribute('content', { timeout: 2000 }).catch(() => null);
            if (og) expect(og, 'og:image is a public https image').toMatch(/^https:\/\/(?!localhost)[^/]+\/.+/);
        });
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
