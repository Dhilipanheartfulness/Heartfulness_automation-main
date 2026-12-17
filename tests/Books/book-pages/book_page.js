// Books | book pages - the checks every book page gets (BK-<code>-001 .. 010). Each book has its own spec file in this
// folder that calls common() and adds the sections only that book has. Order / Buy Now and the Amazon / HFN Life logos are clicked and the
// store page they open is checked (B.clickToStore); every other link to another site: address only, never opened.
const B = require('../books');
const { H, T, KD, expect } = B;

const RETAILER = /amazon\.in|amzn\.in|flipkart\.com|hfnlife\.com|audible\.in|penguin\.co\.in/;
/** Known defects per check: `${code}-${check}` -> defect id (only where the defect is). */
const KNOWN = { 'HW2-009': 'DEF-BK-SEO-1', 'POP-009': 'DEF-BK-SEO-1', 'WB-010': 'DEF-BK-WB-3', 'WB-005': 'DEF-BK-WB-4' };

function common(test, b) {
    const id = (n) => `BK-${b.code}-${n}`;
    const open = (page) => B.openBooks(page, b.slug);

    test.describe(`${b.name} - page, buy, author`, () => {
        test(T(id('001')), async ({ page }) => {
            const h = B.trackHealth(page);
            const res = await open(page);
            expect(res && res.status(), 'HTTP status').toBe(200);
            const h1 = await page.locator('h1').filter({ visible: true }).evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
            expect(h1.some((t) => b.h1.test(t)), `visible H1s: ${JSON.stringify(h1)}`).toBe(true);
            const title = await page.title();
            console.log(`   i tab title "${title}"`);
            expect(title.trim().length).toBeGreaterThan(3);
            await B.loadAll(page);
            expect(h.jsErrors, 'page errors').toEqual([]);
        });

        test(T(id('002')), async ({ page }) => {
            await open(page);
            const cta = page.getByRole('link', { name: /^(Order|Buy) Now/i }).filter({ visible: true }).first();
            await B.linkTo(cta, b.buy, 'Order / Buy Now');
            await B.clickToStore(page, cta, { title: b.storeTitle, isbn: b.isbn }, 'Order / Buy Now');
        });

        if (b.sample) {
            test(T(id('003')), async ({ page }) => {
                await open(page);
                const link = page.locator('a').filter({ hasText: b.sampleLabel }).filter({ visible: true }).first();
                await H.scrollTo(link);
                await B.linkTo(link, b.sample, 'sample chapter');
            });
        }

        test(T(id('004')), async ({ page }) => {
            await open(page);
            const head = page.getByRole('heading', { name: 'Kamlesh D. Patel' }).first();
            await H.scrollTo(head);
            await expect(head).toBeVisible();
            const links = await B.bodyLinks(page);
            const bad = [];
            for (const host of [/facebook\.com\/kamleshdaaji/, /(x|twitter)\.com\/kamleshdaaji/, /linkedin\.com\/in\/kamleshdaaji/, /instagram\.com\/kamleshdaaji/]) {
                const l = links.find((x) => host.test(x.url));
                if (!l) bad.push(`no link ${host}`);
                else if (l.target !== '_blank') bad.push(`${l.url} does not open in a new tab`);
            }
            expect(bad).toEqual([]);
        });

        test(T(id('005')), async ({ page }) => {
            await open(page);
            const retail = (await B.bodyLinks(page)).filter((l) => RETAILER.test(l.url));
            console.log(`   i ${retail.length} store links`);
            expect(retail.length).toBeGreaterThan(0);
            expect(retail.filter((l) => l.target !== '_blank').map((l) => l.url), 'store links that do not open in a new tab').toEqual([]);
            expect(retail.filter((l) => !/^https:\/\//.test((l.href || '').trim())).map((l) => l.href), 'store links without an https address').toEqual([]);
            // Get Your Copy Today: the store logos. Amazon / HFN Life are clicked; Flipkart is checked by address only.
            const dead = [];
            if (KNOWN[`${b.code}-005`]) H.knownDefect(test, ...KD(KNOWN[`${b.code}-005`]));
            for (const store of ['amazon', 'hfnlife', 'flipkart']) {
                const logo = page.locator('a').filter({ has: page.getByAltText(new RegExp(`^${store}$`, 'i')) }).filter({ visible: true }).first();
                if (!await logo.count()) continue;
                const info = await logo.evaluate((a) => ({ href: (a.getAttribute('href') || '').trim(), pe: getComputedStyle(a).pointerEvents }));
                console.log(`   i ${store} logo: "${info.href.slice(0, 80)}" pointer-events ${info.pe}`);
                if (!/^https:\/\/./.test(info.href) || info.pe === 'none') { dead.push(`${store} (href "${info.href}", pointer-events ${info.pe})`); continue; }
                if (store === 'flipkart') continue;
                // a store page that does not load is collected, so every logo is still checked
                await B.clickToStore(page, logo, { title: b.storeTitle }, `${store} logo`).catch((e) => dead.push(`${store} (${info.href.slice(0, 90)}): ${String(e.message || e).split('\n')[0]}`));
            }
            expect(dead, 'store logos that open nothing or a broken store page').toEqual([]);
        });
    });

    test.describe(`${b.name} - carousel, books, images, SEO, phone`, () => {
        test(T(id('006')), async ({ page }) => {
            await open(page);
            const dot2 = page.getByRole('button', { name: 'Go to slide 2' }).filter({ visible: true }).first();
            await H.scrollTo(dot2);
            await page.waitForTimeout(800);
            const start = await B.carouselPosition(dot2);
            expect(start, 'carousel slide track found').not.toBeNull();
            await dot2.evaluate((el) => el.click());
            await expect.poll(() => B.carouselPosition(dot2), { message: '"Go to slide 2" moves the carousel' }).not.toBe(start);
            const next = page.getByRole('button', { name: 'Next slide' }).filter({ visible: true }).first();
            const prev = page.getByRole('button', { name: 'Previous slide' }).filter({ visible: true }).first();
            await H.scrollTo(next);
            const p1 = await B.carouselPosition(next);
            await next.evaluate((el) => el.click());
            await expect.poll(() => B.carouselPosition(next), { message: '"Next slide" moves the carousel' }).not.toBe(p1);
            const p2 = await B.carouselPosition(next);
            await prev.evaluate((el) => el.click());
            await expect.poll(() => B.carouselPosition(prev), { message: '"Previous slide" moves the carousel back' }).not.toBe(p2);
        });

        test(T(id('007')), async ({ page }) => {
            await open(page);
            const heading = page.getByRole('heading', { name: /Continue your journey with Daaji/i });
            await H.scrollTo(heading);
            const cards = await heading.evaluate((h) => {
                let sec = h.parentElement;
                while (sec && sec.querySelectorAll('h3').length < 2) sec = sec.parentElement;
                return [...sec.querySelectorAll('h3')].map((x) => {
                    let c = x.parentElement;
                    while (c && !c.querySelector('a')) c = c.parentElement;
                    return { title: x.innerText.trim(), hrefs: c ? [...c.querySelectorAll('a')].map((a) => a.getAttribute('href') || '') : [] };
                });
            });
            console.log(`   i ${cards.map((c) => c.title).join(', ')}`);
            expect(cards.length).toBeGreaterThanOrEqual(3);
            const norm = (s) => s.toLowerCase().replace(/book 2|,/g, (m) => (m === ',' ? '' : 'book2')).replace(/[^a-z0-9]/g, '').replace(/s$/, '');
            expect(cards.map((c) => c.title).filter((t) => norm(t) === norm(b.name)), 'this book is not suggested').toEqual([]);
            expect(cards.filter((c) => !c.hrefs.some((h) => h && h !== '#')).map((c) => c.title), 'cards without a link').toEqual([]);
        });

        test(T(id('008')), async ({ page }) => {
            await open(page);
            expect(await B.brokenImages(page), 'broken images').toEqual([]);
        });

        test(T(id('009')), async ({ page }) => {
            await open(page);
            const seo = await page.evaluate(() => ({
                desc: (document.querySelector('meta[name="description"]') || {}).content || '',
                h1: document.querySelectorAll('h1').length,
                og: (document.querySelector('meta[property="og:image"]') || {}).content || '',
            }));
            console.log(`   i ${JSON.stringify(seo).slice(0, 220)}`);
            if (KNOWN[`${b.code}-009`]) H.knownDefect(test, ...KD(KNOWN[`${b.code}-009`]));
            if (b.code === 'HW2' || b.code === 'POP') {
                // two defects on these pages: placeholder description (SEO-1) and two H1s (SEO-2)
                expect.soft(seo.h1, `H1 count (${KD('DEF-BK-SEO-2')[0]})`).toBe(1);
            } else expect(seo.h1, 'H1 count').toBe(1);
            expect(seo.desc.length, 'meta description length').toBeGreaterThanOrEqual(50);
            expect(seo.desc, 'meta description').not.toMatch(/lorem ipsum/i);
            if (seo.og) expect(seo.og, 'og:image').toMatch(/^https:\/\/(?!localhost)/);
        });

        test(T(id('010')), async ({ page }) => {
            const p = await B.phone(page);
            try {
                await B.openBooks(p.page, b.slug);
                await B.loadAll(p.page);
                const over = await B.overflow(p.page);
                console.log(`   i phone: ${over}px wider than the screen`);
                if (KNOWN[`${b.code}-010`]) H.knownDefect(test, ...KD(KNOWN[`${b.code}-010`]));
                expect(over, 'sideways scrolling (px)').toBeLessThanOrEqual(0);
                await expect(p.page.locator('h1').filter({ visible: true }).first(), 'H1 visible').toBeVisible();
                const buy = p.page.getByRole('link', { name: /^(Order|Buy) Now/i }).filter({ visible: true }).first();
                await buy.scrollIntoViewIfNeeded();
                await expect(buy, 'buy button visible').toBeVisible();
            } finally { await p.ctx.close(); }
        });
    });
}

/** The book entry of the catalogue for a code. */
const book = (code) => B.BOOKS.find((x) => x.code === code);

module.exports = { common, book, B, H, T, KD, expect };
