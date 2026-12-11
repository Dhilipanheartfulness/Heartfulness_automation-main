// HFN Books - The Heartfulness Way | 04 SEO, page health and images (header / footer excluded).
const { expect } = require('@playwright/test');
const B = require('./thw');
const { H, C, T, KD } = B;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | The Heartfulness Way | 04 SEO and health');
test.use({ actionTimeout: 15000 });

/** Scroll down the whole page in steps so lazy content / images load. */
async function scrollAll(page) {
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 600) { await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(150); }
    await page.waitForTimeout(1000);
}

test.describe('SEO and health', () => {
    test(T('THW-SEO-001'), async ({ page }) => {
        await B.openPage(page);
        const m = await page.evaluate(() => {
            const meta = (sel) => (document.querySelector(sel) || {}).content || '';
            return { title: document.title, desc: meta('meta[name=description]'), canonical: (document.querySelector('link[rel=canonical]') || {}).href,
                h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, robots: meta('meta[name=robots]'),
                ogTitle: meta('meta[property="og:title"]'), ogDesc: meta('meta[property="og:description"]'), ogUrl: meta('meta[property="og:url"]') };
        });
        console.log(`   i ${JSON.stringify(m)}`);
        expect(m.title).toBe(C.BOOK.pageTitle);
        expect(m.desc, 'meta description names the book').toMatch(/The Heartfulness Way/);
        expect(m.canonical, 'canonical').toBe(C.PAGE);
        expect(m.h1, 'one H1').toBe(1);
        expect(m.lang).toBe('en');
        expect(m.ogUrl, 'og:url').toBe(C.PAGE);
        expect(m.ogTitle, 'og:title names the book').toMatch(/The Heartfulness Way/);
        H.knownDefect(test, ...KD('DEF-THW-SEO-1'));
        expect(m.ogTitle, 'og:title spelling').toMatch(/\bDaaji\b/);
    });

    test(T('THW-HLT-001'), async ({ page }) => {
        const errs = B.trackOwnErrors(page);
        const jsErrors = [];
        page.on('pageerror', (e) => jsErrors.push(e.message.split('\n')[0]));
        await B.openPage(page);
        await scrollAll(page);
        console.log(`   i failed requests: ${JSON.stringify([...new Set(errs)])}; page errors: ${JSON.stringify(jsErrors)}`);
        expect(jsErrors, 'JavaScript errors').toEqual([]);
        H.knownDefect(test, ...KD('DEF-THW-CFG-1'));
        expect([...new Set(errs)], `failed requests to ${C.HOST}`).toEqual([]);
    });

    test(T('THW-HLT-002'), async ({ page }) => {
        await B.openPage(page);
        await scrollAll(page);
        // walk both carousels so every slide image has been on screen
        for (const heading of [C.SEC.endorsement, C.SEC.journey]) {
            const sec = B.section(page, heading);
            await B.ready(sec);
            for (let d = 0; d < await B.dots(sec).count(); d++) { await B.dots(sec).nth(d).click(); await page.waitForTimeout(300); }
        }
        const r = await page.evaluate(() => {
            const imgs = [...document.querySelectorAll('img')].filter((i) => !i.closest('header, footer') && !/tracking|pixel|txn_id/.test(i.src));
            return { total: imgs.length,
                broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.alt || i.src.slice(-60)),
                noAlt: imgs.filter((i) => !(i.alt || '').trim()).map((i) => i.src.slice(-60)) };
        });
        console.log(`   i ${r.total} images; broken ${r.broken.length}; without alt ${r.noAlt.length}`);
        expect(r.broken, 'broken images').toEqual([]);
        expect(r.noAlt, 'images without alt text').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
