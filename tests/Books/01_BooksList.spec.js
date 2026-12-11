// Books | 01 Books list - hero, About the Author, the 10 book cards (content, ratings, ribbons, buttons, links), images,
// health, SEO, phone layout. Header / footer not automated. Links to other sites: address only, never opened.
const B = require('./books');
const { H, T, KD, expect } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Books | 01 Books list');
test.use({ actionTimeout: 15000 });

test.describe('Books list page', () => {
    test(T('BK-LIST-001'), async ({ page }) => {
        const res = await B.openBooks(page);
        expect(res && res.status(), 'HTTP status').toBe(200);
        expect(await page.title()).toMatch(/^Heartfulness Books/);
        await expect(page.locator('h1')).toHaveText('Heartfulness Books');
        await expect(page.getByText(/^Discover a curated collection of books by Daaji/)).toBeVisible();
    });

    test(T('BK-LIST-002'), async ({ page }) => {
        await B.openBooks(page);
        const hero = page.locator('div').filter({ has: page.locator('h1') }).filter({ has: page.locator('a') }).last();
        const know = hero.locator('a').first();
        await expect(know).toBeVisible();
        const href = await know.getAttribute('href');
        console.log(`   i hero Know More -> ${href} (target "${await know.getAttribute('target')}")`);
        expect(href).toMatch(/heartfulness\.org\/in-en\/?$/);
    });

    test(T('BK-LIST-003'), async ({ page }) => {
        await B.openBooks(page);
        const h = page.getByRole('heading', { name: 'About the Author', exact: true });
        await h.scrollIntoViewIfNeeded();
        await expect(h).toBeVisible();
        const box = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Kamlesh D. Patel', exact: true }) }).filter({ has: page.locator('img') }).last();
        await expect(box.getByText('(Global Guide of Heartfulness)')).toBeVisible();
        await expect(box.getByText(/known as Daaji to his followers/)).toBeVisible();
        await expect(box.getByText(/^Daaji is the fourth in a century-old lineage/)).toBeVisible();
        expect(await box.locator('img').first().evaluate((i) => i.naturalWidth), 'author photo loaded').toBeGreaterThan(0);
    });
});

test.describe('Book cards', () => {
    test(T('BK-LIST-004'), async ({ page }) => {
        await B.openBooks(page);
        await expect(page.getByRole('heading', { name: 'Popular Books of Daaji' })).toBeVisible();
        const books = await B.listedBooks(page);
        console.log(`   i books: ${JSON.stringify(books)}`);
        expect(books).toEqual(B.BOOKS.map((b) => b.name));
    });

    test(T('BK-LIST-005'), async ({ page }) => {
        await B.openBooks(page);
        await B.loadAll(page);
        const bad = [];
        for (const b of B.BOOKS) {
            const c = B.card(page, b.name);
            const info = await c.evaluate((el) => {
                const img = el.querySelector('img');
                // text blocks of the card (innermost elements with text): title, author, description, ratings, buttons
                const ps = [...el.querySelectorAll('p, div, span')].filter((e) => ![...e.children].some((k) => k.innerText && k.innerText.trim()))
                    .map((e) => e.innerText.trim()).filter(Boolean);
                return { cover: img ? img.naturalWidth : 0, ps };
            });
            if (!info.cover) bad.push(`${b.name}: cover not loaded`);
            if (!info.ps.includes(b.author)) bad.push(`${b.name}: author line ${JSON.stringify(info.ps.slice(0, 2))} (expected "${b.author}")`);
            if (!info.ps.some((p) => p.length >= 40 && !/Ratings/.test(p))) bad.push(`${b.name}: no description in ${JSON.stringify(info.ps)}`);
        }
        console.log(`   i card problems: ${JSON.stringify(bad)}`);
        expect(bad).toEqual([]);
    });

    test(T('BK-LIST-006'), async ({ page }) => {
        await B.openBooks(page);
        const bad = [];
        const counts = [];
        for (const b of B.BOOKS) {
            const text = (await B.card(page, b.name).innerText()).replace(/\s+/g, ' ');
            const m = text.match(/Amazon\s+([\d,]+) Ratings\s+Goodreads\s+([\d,]+) Ratings/);
            if (!m) { bad.push(`${b.name}: Amazon / Goodreads ratings rows missing`); continue; }
            counts.push(`${b.name}: Amazon ${m[1]}, Goodreads ${m[2]}`);
        }
        console.log(`   i ${counts.join(' | ')}`);
        expect(bad).toEqual([]);
    });

    test(T('BK-LIST-007'), async ({ page }) => {
        await B.openBooks(page);
        const wrong = [];
        for (const b of B.BOOKS) {
            const has = (await B.card(page, b.name).locator('a, div, span').filter({ hasText: /^New release$/i }).count()) > 0;
            if (has !== b.badge) wrong.push(`${b.name}: ribbon ${has ? 'shown' : 'missing'}`);
        }
        console.log(`   i ribbon problems: ${JSON.stringify(wrong)}`);
        expect(wrong).toEqual([]);
    });

    test(T('BK-LIST-008'), async ({ page }) => {
        await B.openBooks(page);
        const bad = [];
        const words = {};
        for (const b of B.BOOKS) {
            const c = B.card(page, b.name);
            if (!(await c.getByRole('button', { name: 'Preview' }).isVisible())) bad.push(`${b.name}: no Preview`);
            const buy = c.getByRole('link', { name: /^(Order|Buy) now$/i });
            if ((await buy.count()) !== 1) bad.push(`${b.name}: ${await buy.count()} Order / Buy buttons`);
            else {
                const w = (await buy.innerText()).trim();
                words[w] = (words[w] || 0) + 1;
                if (w !== b.order[0]) bad.push(`${b.name}: buy button "${w}" (catalogue "${b.order[0]}")`);
            }
            if ((await c.getByRole('link', { name: /^Know More$/ }).count()) !== 1) bad.push(`${b.name}: no Know More`);
            const listen = await c.getByRole('link', { name: /^Listen Now$/ }).count();
            if (listen !== (b.listen ? 1 : 0)) bad.push(`${b.name}: Listen Now ${listen ? 'shown' : 'missing'}`);
        }
        console.log(`   i buy button wording: ${JSON.stringify(words)}`);
        expect(bad).toEqual([]);
    });

    test(T('BK-LIST-009'), async ({ page }) => {
        await B.openBooks(page);
        const bad = [];
        for (const b of B.BOOKS) {
            const c = B.card(page, b.name);
            const know = await c.getByRole('link', { name: /^Know More$/ }).evaluate((a) => [a.getAttribute('href'), a.getAttribute('target') || '']);
            const title = await c.locator('a').filter({ has: page.getByRole('heading', { level: 3 }) }).evaluate((a) => [a.getAttribute('href'), a.getAttribute('target') || '']);
            const cover = await c.locator('a').filter({ has: page.locator('img') }).first().evaluate((a) => [a.getAttribute('href'), a.getAttribute('target') || '']);
            for (const [what, v] of [['title', title], ['cover', cover]]) {
                if (v.join() !== know.join()) bad.push(`${b.name}: ${what} ${JSON.stringify(v)} vs Know More ${JSON.stringify(know)}`);
            }
        }
        expect(bad).toEqual([]);
    });
});

test.describe('Images, health and SEO', () => {
    test(T('BK-LIST-010'), async ({ page }) => {
        await B.openBooks(page);
        expect(await B.brokenImages(page), 'broken images').toEqual([]);
        const noAlt = [];
        for (const b of B.BOOKS) {
            const alt = await B.card(page, b.name).locator('img').first().getAttribute('alt');
            if (!alt || !alt.trim()) noAlt.push(b.name);
        }
        expect(noAlt, 'covers without alt text').toEqual([]);
    });

    test(T('BK-LIST-011'), async ({ page }) => {
        const h = B.trackHealth(page);
        await B.openBooks(page);
        await B.loadAll(page);
        console.log(`   i failed requests ${JSON.stringify([...new Set(h.errs)])}; page errors ${JSON.stringify(h.jsErrors)}`);
        expect(h.jsErrors, 'page errors').toEqual([]);
        H.knownDefect(test, ...KD('DEF-THW-CFG-1')); // same missing _next/static chunks as on The Heartfulness Way page
        expect([...new Set(h.errs)], 'failed requests to the site').toEqual([]);
    });

    test(T('BK-LIST-012'), async ({ page }) => {
        await B.openBooks(page);
        const seo = await page.evaluate(() => ({
            desc: (document.querySelector('meta[name="description"]') || {}).content || '',
            h1: document.querySelectorAll('h1').length,
            canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
        }));
        console.log(`   i ${JSON.stringify(seo)}`);
        expect(seo.desc.length, 'meta description length').toBeGreaterThanOrEqual(50);
        expect(seo.desc).not.toMatch(/lorem ipsum/i);
        expect(seo.h1, 'H1 count').toBe(1);
        if (seo.canonical) expect(new URL(seo.canonical).pathname.replace(/\/$/, ''), 'canonical path').toBe('/books');
    });
});

test.describe('Phone', () => {
    test(T('BK-LIST-013'), async ({ page }) => {
        const p = await B.phone(page);
        try {
            await B.openBooks(p.page);
            await B.loadAll(p.page);
            expect(await B.overflow(p.page), 'sideways scrolling (px)').toBeLessThanOrEqual(0);
            const bad = [];
            let lastTop = -1;
            for (const b of B.BOOKS) {
                const c = B.card(p.page, b.name);
                await c.scrollIntoViewIfNeeded();
                const box = await c.boundingBox();
                if (box.y + (await p.page.evaluate(() => scrollY)) <= lastTop) bad.push(`${b.name}: not below the previous card`);
                lastTop = box.y + (await p.page.evaluate(() => scrollY));
                for (const name of [/^Preview$/, /^(Order|Buy) now$/i, /^Know More$/]) {
                    const el = c.getByRole(/Preview/.test(String(name)) ? 'button' : 'link', { name }).first();
                    await el.scrollIntoViewIfNeeded();
                    if (!(await el.isVisible())) bad.push(`${b.name}: ${name} not visible`);
                }
            }
            expect(bad).toEqual([]);
        } finally { await p.ctx.close(); }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
