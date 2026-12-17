// Daaji.org | 03 About: sections, Published Works (every book link), carousel, articles-on links, CTAs, link check.
const DJ = require('./daaji');
const { H, C, T, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 03 About');

const SECTIONS = [/^Kamlesh D\. Patel$/, /^Personal & Professional Background$/, /^Daaji.s Association with Heartfulness$/, /^Timeline & Milestones$/, /^Published Works$/, /^Gallery$/];
/** Book links of "Published Works" (the carousel; hidden clones included). */
const bookLinks = (page) => page.evaluate(() => {
    const h = [...document.querySelectorAll('h2')].find((x) => /Published Works/.test(x.innerText));
    let s = h; while (s && s.querySelectorAll('a[href*="heartfulness.org"]').length < 3) s = s.parentElement;
    return s ? [...s.querySelectorAll('a[href*="heartfulness.org"]')].map((a) => ({ text: a.innerText.trim(), href: a.href, visible: !!a.offsetWidth, target: a.target || '' })) : [];
});

test.describe('About', () => {
    test.beforeEach(async ({ page }) => { await DJ.open(page, '/about'); });

    test(T('DJ-ABT-001'), async ({ page }) => {
        await expect(page).toHaveTitle(C.PAGES[1].title);
        await DJ.scrollAll(page);
        for (const s of SECTIONS) await expect(DJ.anyHeading(page, s), `section ${s}`).toBeAttached({ timeout: 20000 });
        expect(await DJ.brokenImages(page), 'broken images').toEqual([]);
    });

    test(T('DJ-ABT-002'), async ({ page, request }) => {
        test.setTimeout(300000);
        const books = await bookLinks(page);
        expect(books.length, 'published works').toBeGreaterThanOrEqual(5);
        test.info().annotations.push({ type: 'books', description: books.map((b) => `${b.text} -> ${b.href}`).join(' | ') });
        // every link answers (hidden carousel clones included) ...
        const st = await DJ.statuses(request, books.map((b) => b.href));
        expect(Object.entries(st).filter(([, s]) => s !== 'bot' && (s === 0 || s >= 400)).map(([u, s]) => `${u} -> ${s}`), 'book links that do not answer').toEqual([]);
        // ... and every visible book is clicked
        for (const b of books.filter((x) => x.visible)) {
            await DJ.open(page, '/about');
            const link = page.locator(`a[href="${b.href}"]`).filter({ visible: true }).first();
            if (b.target === '_blank') { await DJ.newTab(page, link, new RegExp(DJ.esc(new URL(b.href).host + new URL(b.href).pathname.replace(/\/$/, '')))); continue; }
            await link.scrollIntoViewIfNeeded();
            await link.click();
            await expect(page, b.text).toHaveURL(new RegExp(DJ.esc(new URL(b.href).pathname.replace(/\/$/, ''))), { timeout: 45000 });
            await expect(page, b.text).not.toHaveTitle(/not found|404/i);
        }
    });

    test(T('DJ-ABT-003'), async ({ page }) => {
        // the Next / Previous slide buttons belong to the Gallery slider (Published Works is a fixed grid)
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        const prev = page.getByRole('button', { name: 'Previous slide' }).first();
        await DJ.anyHeading(page, /^Gallery$/).scrollIntoViewIfNeeded({ timeout: 20000 });
        await next.scrollIntoViewIfNeeded();
        await expect(next).toBeVisible();
        /** The photo the slider shows now (the visible image nearest to the buttons). */
        const shown = () => page.evaluate(() => {
            const b = [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'Next slide');
            let s = b; while (s && !s.querySelector('img')) s = s.parentElement;
            const imgs = s ? [...s.querySelectorAll('img')].filter((i) => { const r = i.getBoundingClientRect(); return r.width > 50 && r.left < innerWidth && r.right > 0 && getComputedStyle(i).opacity !== '0'; }) : [];
            return imgs.map((i) => (i.currentSrc || i.src).split('?')[0]).join('|');
        });
        await expect.poll(shown, { timeout: 15000, message: 'gallery photo shown' }).not.toBe('');
        const start = await shown();
        await expect(async () => { await next.click(); await expect.poll(shown, { timeout: 4000 }).not.toBe(start); }, 'Next slide shows another photo').toPass({ timeout: 30000 });
        const second = await shown();
        await expect(async () => { if ((await shown()) === second) await prev.click(); await expect.poll(shown, { timeout: 4000 }).toBe(start); }, 'Previous slide brings the first photo back').toPass({ timeout: 30000 });
    });

    test(T('DJ-ABT-004'), async ({ page }) => {
        for (const [name, path] of [['The Speaking Tree', '/publications/speaking-tree'], ['Huffington Post', '/publications/huffington-post']]) {
            await DJ.open(page, '/about');
            // image links (the logo of the newspaper): found by the logo's alt text
            const logo = page.locator(`a[href="${path}"]`).filter({ has: page.locator(`img[alt="${name}"]`) }).filter({ visible: true }).first();
            await expect(logo, `${name} logo link`).toBeVisible({ timeout: 20000 });
            await DJ.clickTo(page, logo, path, { what: name });
        }
    });

    test(T('DJ-ABT-005'), async ({ page }) => {
        for (const [name, path] of [['Read & Listen', '/wisdom/articles'], ['View All Books', '/publications/books'], ['View Details', '/travel-diaries']]) {
            await DJ.open(page, '/about');
            await DJ.clickTo(page, page.locator('a').filter({ hasText: new RegExp(`^\\s*${DJ.esc(name)}\\s*$`) }).filter({ visible: true }).first(), path, { what: name });
        }
    });

    test(T('DJ-ABT-006'), async ({ page, request }) => {
        test.setTimeout(300000);
        const all = (await DJ.links(page)).filter((l) => /^https?:/.test(l.href));
        const st = await DJ.statuses(request, all.map((l) => l.href));
        expect(Object.entries(st).filter(([, s]) => s !== 'bot' && (s === 0 || s >= 400)).map(([u, s]) => `${u} -> ${s}`), 'broken links on About').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
