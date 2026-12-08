// HFN Books | 03 Book pages - every book page: load, buy CTA, sample chapter, author, retailers, carousel,
// "Continue your journey", images; plus the sections that only one book has.
const { expect } = require('@playwright/test');
const B = require('./books');
const { H, T, KD } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Books | 03 Book pages');

const RETAILER = /amazon\.in|amzn\.in|flipkart\.com|hfnlife\.com|audible\.in|penguin\.co\.in/;

for (const b of B.BOOKS) {
    test.describe(`Book - ${b.name}`, () => {
        test.beforeEach(async ({ page }) => { await B.openBooks(page, b.slug); });

        test(T(`HFN-BK-${b.code}-001`), async ({ page }) => {
            const res = await B.openBooks(page, b.slug);
            expect(res.status()).toBe(200);
            const h1 = await page.locator('h1').filter({ visible: true }).evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
            expect(h1.some((t) => b.h1.test(t)), `visible H1s: ${JSON.stringify(h1)}`).toBe(true);
            expect((await page.title()).trim().length).toBeGreaterThan(3);
        });

        test(T(`HFN-BK-${b.code}-002`), async ({ page }) => {
            const cta = page.getByRole('link', { name: /^(Order|Buy) Now/i }).filter({ visible: true }).first();
            await expect(cta).toHaveAttribute('target', '_blank');
            await H.verifyNewTab(page, cta, b.buy);
        });

        test(T(`HFN-BK-${b.code}-003`), async ({ page, request }) => {
            const link = page.locator('a').filter({ hasText: b.sampleLabel }).filter({ visible: true }).first();
            await H.scrollTo(link);
            const href = await link.getAttribute('href');
            expect(href).toMatch(b.sample);
            await expect(link).toHaveAttribute('target', '_blank');
            await B.expectPdf(request, href);
            // (not clicked: Chromium downloads a PDF opened in a new tab, so the tab never shows its URL)
        });

        test(T(`HFN-BK-${b.code}-004`), async ({ page }) => {
            await expect(page.getByRole('heading', { name: 'Kamlesh D. Patel' }).first()).toBeAttached();
            await H.scrollTo(page.getByRole('heading', { name: 'Kamlesh D. Patel' }).first());
            const links = await B.allLinks(page);
            for (const host of [/facebook\.com\/kamleshdaaji/, /x\.com\/kamleshdaaji/, /linkedin\.com\/in\/kamleshdaaji/, /instagram\.com\/kamleshdaaji/]) {
                const l = links.find((x) => host.test(x.url));
                expect(l, `author link ${host}`).toBeTruthy();
                expect(l.target, `${l.url} opens in a new tab`).toBe('_blank');
            }
        });

        test(T(`HFN-BK-${b.code}-005`), async ({ page, request }) => {
            const retail = (await B.allLinks(page)).filter((l) => RETAILER.test(l.url));
            expect(retail.length).toBeGreaterThan(0);
            expect(retail.filter((l) => l.target !== '_blank').map((l) => l.url), 'retailer links open in a new tab').toEqual([]);
            expect(await B.failingUrls(request, retail.map((l) => l.url)), 'retailer pages respond').toEqual([]);
        });

        test(T(`HFN-BK-${b.code}-006`), async ({ page }) => {
            const dot2 = page.getByRole('button', { name: 'Go to slide 2' }).filter({ visible: true }).first();
            await H.scrollTo(dot2);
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

        test(T(`HFN-BK-${b.code}-007`), async ({ page }) => {
            const heading = page.getByRole('heading', { name: /Continue your journey with Daaji/i });
            await H.scrollTo(heading);
            const cards = await heading.evaluate((h) => {
                let sec = h.parentElement;
                while (sec && sec.querySelectorAll('h3').length < 2) sec = sec.parentElement;
                return [...sec.querySelectorAll('h3')].map((x) => {
                    let card = x.parentElement;
                    while (card && !card.querySelector('a')) card = card.parentElement;
                    return { title: x.innerText.trim(), hrefs: card ? [...card.querySelectorAll('a')].map((a) => a.getAttribute('href') || '') : [] };
                });
            });
            expect(cards.length).toBeGreaterThanOrEqual(3);
            const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');
            expect(cards.map((c) => c.title).filter((t) => norm(t) === norm(b.name)), 'the current book is not suggested').toEqual([]);
            expect(cards.filter((c) => !c.hrefs.some((h) => h && h !== '#')).map((c) => c.title), 'every card links somewhere').toEqual([]);
        });

        test(T(`HFN-BK-${b.code}-008`), async ({ page }) => {
            expect(await B.brokenImages(page)).toEqual([]);
        });
    });
}

test.describe('Book-specific sections', () => {
    test(T('HFN-BK-DH-009'), async ({ page }) => {
        await B.openBooks(page, 'dharma');
        await H.scrollTo(page.getByRole('heading', { name: 'A companion workbook' }));
        for (const h of ['Chapter reflections', 'Contemplative and journaling questions', 'Practical exercises', /Daily sādhanā tracker/]) {
            await expect(page.getByRole('heading', { name: h }).first()).toBeVisible();
        }
    });

    test(T('HFN-BK-AM-009'), async ({ page }) => {
        await B.openBooks(page, 'ashtavakra-mahagita');
        await H.scrollTo(page.getByRole('heading', { name: 'What the five prescriptions awaken' }));
        for (const p of ['Kshama', 'Arjava', 'Daya', 'Santosha', 'Satya']) {
            await expect(page.getByRole('heading', { name: new RegExp('^' + p + '\\b') }).first()).toBeVisible();
        }
    });

    test(T('HFN-BK-HW2-009'), async ({ page }) => {
        await B.openBooks(page, 'the-heartfulness-way-book');
        const more = page.getByRole('link', { name: /Explore More/i }).first();
        await H.scrollTo(more);
        await H.verifyNewTab(page, more, /heartfulness\.org\/global\/the-heartfulness-way/);
    });

    test(T('HFN-BK-HW2-010'), async ({ page }) => {
        await B.openBooks(page, 'the-heartfulness-way-book');
        for (const h of ['Kamlesh D. Patel', 'Elizabeth Denley', /Daaji.s Quote/, /Elizabeth.s Quote/]) {
            const el = page.getByRole('heading', { name: h }).first();
            await H.scrollTo(el);
            await expect(el).toBeVisible();
        }
    });

    test(T('HFN-BK-HT-009'), async ({ page, request }) => {
        await B.openBooks(page, 'holy-tirthankar');
        const fb = page.getByRole('link', { name: 'Read Full Feedback' });
        expect(await fb.count()).toBeGreaterThanOrEqual(3);
        const hrefs = new Set();
        for (let i = 0; i < await fb.count(); i++) {
            await expect(fb.nth(i)).toHaveAttribute('target', '_blank');
            hrefs.add(await fb.nth(i).getAttribute('href'));
        }
        for (const h of hrefs) await B.expectPdf(request, h);
    });

    test(T('HFN-BK-HT-010'), async ({ page }) => {
        await B.openBooks(page, 'holy-tirthankar');
        const more = page.getByRole('button', { name: /Read more/i }).first();
        await H.scrollTo(more);
        const textLength = () => page.evaluate(() => document.body.innerText.length);
        const before = await textLength();
        await more.click();
        await expect.poll(textLength, { message: 'biography expands' }).toBeGreaterThan(before + 20);
    });

    test(T('HFN-BK-HT-011'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-BK-HT-1'));
        await B.openBooks(page, 'holy-tirthankar');
        const bad = [];
        for (const name of ['Aalaya Virutchangal', 'Final Saral Book', 'Elephant Book Tamil Saba']) {
            const href = await page.locator('a').filter({ has: page.getByRole('button', { name }) }).first().getAttribute('href');
            if (!href || href === '#' || !/^https?:\/\//.test(href)) bad.push(`${name} -> "${href}"`);
        }
        expect(bad, 'co-author books must link to a real page').toEqual([]);
    });

    test(T('HFN-BK-DD-009'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-BK-DD-1'));
        await B.openBooks(page, 'designing-destiny');
        await H.scrollTo(page.getByRole('heading', { name: 'Available Across 8 Languages' }));
        const links = (await B.allLinks(page)).filter((l) => /^(amazon|hfnlife)$/i.test(l.text));
        expect(links.length, 'Amazon + HFN Life for 8 languages').toBe(16);
        const bad = links.filter((l) => !/^https:\/\/(www\.)?(amazon\.in|hfnlife\.com)\/./.test(l.href)).map((l) => `${l.text} -> "${l.href}"`);
        expect(bad, 'every language link goes to a product page').toEqual([]);
    });

    test(T('HFN-BK-DD-010'), async ({ page, request }) => {
        await B.openBooks(page, 'designing-destiny');
        const more = page.getByRole('link', { name: /^Explore more/i }).first();
        await H.scrollTo(more);
        await expect(more).toHaveAttribute('target', '_blank');
        await B.expectPdf(request, await more.getAttribute('href'));
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
