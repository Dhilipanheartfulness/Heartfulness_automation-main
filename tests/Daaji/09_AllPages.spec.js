// Daaji.org | 09 All pages: EVERY page of the sitemap is opened in the browser, as a visitor (or a search engine) opens it -
// directly by its address. Checks per page: HTTP 200, stays on its URL, not "Page Not Found", title, a visible heading,
// header + footer, real text, every image loads, breadcrumb links answer. Groups of <= 30 pages (catalogue PAGE_CHUNKS).
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 09 All pages');

test.describe('Every sitemap page', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('DJ-ALL-000'), async ({ page, request }) => {
        test.setTimeout(900000);
        const live = await DJ.liveSitemap(request);
        const added = live.filter((p) => !C.SITEMAP.includes(p));
        const removed = C.SITEMAP.filter((p) => !live.includes(p));
        test.info().annotations.push({ type: 'sitemap', description: `live ${live.length} pages, snapshot ${C.SITEMAP.length}; new: ${added.join(', ') || '-'}; gone: ${removed.join(', ') || '-'}` });
        const problems = [];
        for (const p of added) problems.push(...(await DJ.checkPage(page, p, { request })));
        // pages that left the sitemap must not be broken links (they may still be linked)
        const st = await DJ.statuses(request, removed.map((p) => C.u(p)));
        for (const [url, s] of Object.entries(st)) if (s !== 200) test.info().annotations.push({ type: 'note', description: `removed from the sitemap: ${url} -> ${s}` });
        expect(live.length, 'pages in sitemap.xml').toBeGreaterThan(100);
        expect(problems, 'problems on pages added since the snapshot').toEqual([]);
    });

    test(T('DJ-ALL-URL'), async ({ page }) => {
        const broken = [];
        for (const p of Object.keys(C.KNOWN_BROKEN_URLS)) {
            await DJ.goto(page, C.u(p));
            await page.waitForTimeout(3000);
            const title = await page.title();
            test.info().annotations.push({ type: 'url', description: `${p} -> ${page.url()} "${title}"` });
            if (DJ.NOT_FOUND.test(title)) broken.push(`${p} -> ${page.url()}`);
        }
        if (broken.length) H.knownDefect(test, ...KD('DEF-DJ-URL-1'));
        expect(broken, 'sitemap URLs that end on "Page Not Found" when opened directly').toEqual([]);
    });

    for (const chunk of C.PAGE_CHUNKS) {
        test(T(chunk.id), async ({ page, request }) => {
            test.setTimeout(chunk.paths.length * 30000 + 60000);
            const problems = [];
            const skipped = [];
            for (const p of chunk.paths) {
                if (C.KNOWN_BROKEN_URLS[p]) { skipped.push(`${p} (${C.KNOWN_BROKEN_URLS[p]}, checked by DJ-ALL-URL)`); continue; }
                const found = await DJ.checkPage(page, p, { request });
                if (found.length && !/did not load/.test(found.join(' '))) problems.push(...found);
                else if (found.length) problems.push(...(await DJ.checkPage(page, p, { request }))); // slow moment: once more
            }
            test.info().annotations.push({ type: 'pages', description: `${chunk.paths.length - skipped.length} pages checked` + (skipped.length ? `; skipped: ${skipped.join(', ')}` : '') });
            // known site problems (DEF-DJ-CONT-1 empty article) are reported as known defects; anything else fails
            const isKnown = (pr) => Object.keys(C.KNOWN_EMPTY_PAGES).some((k) => pr.startsWith(k + ': almost no content'));
            expect(problems.filter((pr) => !isKnown(pr)), `${chunk.label} ${chunk.from}-${chunk.to}: page problems`).toEqual([]);
            const known = problems.filter(isKnown);
            if (known.length) {
                H.knownDefect(test, ...KD(C.KNOWN_EMPTY_PAGES[known[0].split(':')[0]]));
                expect(known, `${chunk.label} ${chunk.from}-${chunk.to}: pages without their text`).toEqual([]);
            }
        });
    }
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
