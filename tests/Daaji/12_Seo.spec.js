// Daaji.org | 12 SEO & health of the main pages: title + description, one H1, image alt texts, JavaScript errors,
// lang / viewport, load time.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 12 SEO & health');

const MAIN = C.PAGES.map((p) => p.path);
/** Facts of one page. */
const facts = (page) => page.evaluate(() => ({
    title: document.title.trim(),
    desc: (document.querySelector('meta[name="description"]')?.content || '').trim(),
    h1: document.querySelectorAll('h1').length,
    noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.currentSrc || i.src),
    lang: document.documentElement.lang,
    viewport: !!document.querySelector('meta[name="viewport"]'),
}));

test.describe('SEO and health', () => {
    test(T('DJ-SEO-001'), async ({ page }) => {
        test.setTimeout(600000);
        const bad = [];
        for (const p of MAIN) {
            await DJ.open(page, p);
            const f = await facts(page);
            if (!f.title) bad.push(`${p}: empty title`);
            if (!f.desc) bad.push(`${p}: no meta description`);
        }
        if (bad.some((b) => b.startsWith('/masterclass: empty title'))) H.knownDefect(test, ...KD('DEF-DJ-SEO-1'));
        expect(bad, 'title / description problems').toEqual([]);
    });

    test(T('DJ-SEO-002'), async ({ page }) => {
        test.setTimeout(600000);
        const bad = [];
        for (const p of MAIN) {
            await DJ.open(page, p);
            const { h1 } = await facts(page);
            if (h1 !== 1) bad.push(`${p}: ${h1} H1`);
        }
        test.info().annotations.push({ type: 'h1', description: bad.join(' | ') || 'every page has one H1' });
        if (bad.length) H.knownDefect(test, ...KD('DEF-DJ-SEO-2'));
        expect(bad, 'pages without exactly one H1').toEqual([]);
    });

    test(T('DJ-SEO-003'), async ({ page }) => {
        test.setTimeout(600000);
        const bad = [];
        for (const p of MAIN) {
            await DJ.open(page, p);
            await DJ.scrollAll(page);
            const { noAlt } = await facts(page);
            if (noAlt.length) bad.push(`${p}: ${noAlt.length} image(s) without alt (${noAlt.slice(0, 2).join(', ')})`);
        }
        test.info().annotations.push({ type: 'alt', description: bad.join(' | ') || 'every image has an alt text' });
        // /about is DEF-DJ-A11Y-1; any other page fails as a new problem
        expect(bad.filter((b) => !C.KNOWN_NO_ALT.some((k) => b.startsWith(k + ':'))), 'NEW pages with images without alt text').toEqual([]);
        if (bad.length) {
            H.knownDefect(test, ...KD('DEF-DJ-A11Y-1'));
            expect(bad, 'images without alt text').toEqual([]);
        }
    });

    test(T('DJ-SEO-004'), async ({ page }) => {
        test.setTimeout(600000);
        const errors = DJ.pageErrors(page);
        const per = [];
        for (const p of MAIN) {
            const n = errors.length;
            await DJ.open(page, p);
            await page.waitForTimeout(1500);
            if (errors.length > n) per.push(`${p}: ${errors.slice(n).join(' / ').slice(0, 160)}`);
        }
        test.info().annotations.push({ type: 'errors', description: per.join(' | ') || 'none' });
        if (per.length && per.every((x) => /React error #418/.test(x))) H.knownDefect(test, ...KD('DEF-DJ-JS-1'));
        expect(per, 'JavaScript errors').toEqual([]);
    });

    test(T('DJ-SEO-005'), async ({ page }) => {
        const bad = [];
        for (const p of MAIN.slice(0, 8)) {
            await DJ.open(page, p);
            const f = await facts(page);
            if (!/^en/i.test(f.lang)) bad.push(`${p}: lang="${f.lang}"`);
            if (!f.viewport) bad.push(`${p}: no viewport meta`);
        }
        expect(bad).toEqual([]);
    });

    test(T('DJ-SEO-006'), async ({ page }) => {
        test.setTimeout(600000);
        const slow = [];
        const times = [];
        for (const p of MAIN) {
            const t0 = Date.now();
            await page.goto(C.u(p), { waitUntil: 'load', timeout: 90000 }).catch(() => {});
            const s = (Date.now() - t0) / 1000;
            times.push(`${p} ${s.toFixed(1)}s`);
            if (s > 15) slow.push(`${p}: ${s.toFixed(1)} s`);
        }
        test.info().annotations.push({ type: 'load', description: times.join(' | ') });
        // a page that is not known to be slow is measured once more: one slow moment of the network is not a defect
        const isKnown = (s) => C.KNOWN_SLOW.some((k) => s.startsWith(k + ':'));
        const fresh = [];
        for (const s of slow.filter((x) => !isKnown(x))) {
            const p = s.split(':')[0];
            const t0 = Date.now();
            await page.goto(C.u(p), { waitUntil: 'load', timeout: 90000 }).catch(() => {});
            const again = (Date.now() - t0) / 1000;
            if (again > 15) fresh.push(`${s} (again ${again.toFixed(1)} s)`);
            else test.info().annotations.push({ type: 'note', description: `${s} at first, ${again.toFixed(1)} s measured again` });
        }
        expect(fresh, 'NEW pages slower than 15 s').toEqual([]);
        const known = slow.filter(isKnown);
        if (known.length) {
            H.knownDefect(test, ...KD('DEF-DJ-PERF-1'));
            expect(known, 'pages slower than 15 s').toEqual([]);
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
