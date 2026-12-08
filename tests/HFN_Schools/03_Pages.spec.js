// HFN Schools (HIS) | 03 Pages - every inner page: load, H1, tab title, images, carousels, FAQ accordions, documents
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 03 Pages');
test.use({ actionTimeout: 15000 });

const NO_TITLE = ['ADM', 'AGE', 'HOS', 'FOD']; // DEF-HIS-SEO-1

for (const p of S.PAGES.filter((x) => x.code !== 'HOME')) {
    test.describe(p.path, () => {
        test.beforeEach(async ({ page }) => { await S.openHIS(page, p.path); });

        test(T(`HIS-${p.code}-001`), async ({ page }) => {
            if (NO_TITLE.includes(p.code)) H.knownDefect(test, ...KD('DEF-HIS-SEO-1'));
            if (p.code === 'MDD') H.knownDefect(test, ...KD('DEF-HIS-SEO-3'));
            const res = await S.openHIS(page, p.path);
            expect(res.status()).toBe(200);
            if (p.h1) {
                const h1 = await page.locator('h1').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
                expect(h1.some((t) => (p.h1 instanceof RegExp ? p.h1.test(t) : t === p.h1)), `H1s: ${JSON.stringify(h1)}`).toBe(true);
            } else {
                await expect(page.locator('h1')).toHaveCount(1); // a page needs its H1 (MDD has none)
            }
            expect((await page.title()).trim(), 'browser-tab title').not.toBe('');
            if (p.code === 'MDD') expect(await page.title()).toMatch(/Disclosure/i);
        });

        test(T(`HIS-${p.code}-002`), async ({ page }) => {
            expect(await S.brokenImages(page)).toEqual([]);
        });

        if (p.extra === 'carousel') {
            test(T(`HIS-${p.code}-003`), async ({ page }) => {
                const dot2 = page.getByRole('button', { name: 'Go to slide 2' }).filter({ visible: true }).first();
                await H.scrollTo(dot2);
                const start = await S.carouselPosition(dot2);
                expect(start, 'carousel track').not.toBeNull();
                await dot2.evaluate((e) => e.click());
                await expect.poll(() => S.carouselPosition(dot2), { message: 'carousel moves' }).not.toBe(start);
            });
        }

        if (p.extra === 'faq') {
            test(T(`HIS-${p.code}-003`), async ({ page }) => {
                const heads = page.locator('a[href^="#pr_id_"], .p-accordion-header-link').filter({ visible: true });
                const count = await heads.count();
                expect(count).toBeGreaterThan(0);
                const closed = [];
                for (let i = 0; i < count; i++) {
                    const h = heads.nth(i);
                    await H.scrollTo(h);
                    if ((await h.getAttribute('aria-expanded')) !== 'true') await h.click();
                    const id = await h.getAttribute('aria-controls');
                    const ok = await expect.poll(async () => (await h.getAttribute('aria-expanded')) === 'true'
                        && (!id || (await page.locator(`[id="${id}"]`).innerText().catch(() => '')).trim().length > 0), { timeout: 8000 }).toBe(true).then(() => true, () => false);
                    if (!ok) closed.push((await h.innerText()).trim());
                }
                expect(closed, 'questions that did not open').toEqual([]);
            });
        }
    });
}

test.describe('Page-specific', () => {
    test(T('HIS-ADM-004'), async ({ page }) => {
        await S.openHIS(page, '/admission-details/');
        const apply = page.getByRole('link', { name: /Click Here to Apply now/i }).first();
        await expect(apply).toHaveAttribute('target', '_blank');
        // the admission pop-up can open late and swallow the first click: close it, bring the button into view, and
        // retry the click (a click that opens no tab within the attempt is repeated)
        await S.closePopup(page, { wait: 5000 });
        await H.scrollTo(apply);
        await expect(async () => {
            await S.closePopup(page, { wait: 500 });
            await H.verifyNewTab(page, apply, /myclassboard\.com\/OnlineApplicationForm/, { timeout: 20000 });
        }, 'Apply now opens the application form in a new tab').toPass({ timeout: 60000 });
    });

    test(T('HIS-ADM-005'), async ({ page }) => {
        await S.openHIS(page, '/admission-details/');
        const sel = page.locator('select').filter({ visible: true }).first();
        const options = await sel.locator('option').allInnerTexts();
        expect(options.length).toBeGreaterThanOrEqual(6);
        const qs = () => page.locator('a[href^="#pr_id_"], .p-accordion-header-link').filter({ visible: true }).allInnerTexts();
        const seen = new Set();
        let prev = null;
        for (const o of options) {
            await sel.selectOption({ label: o });
            // wait until the questions are rendered (and, after the first category, have changed) - a fixed wait was too short
            await expect.poll(async () => { const q = (await qs()).join('|'); return q.length > 0 && q !== prev; },
                { message: `questions for "${o}"`, timeout: 15000 }).toBe(true);
            prev = (await qs()).join('|');
            seen.add(prev);
        }
        expect(seen.size, 'each category shows its own questions').toBe(options.length);
    });

    test(T('HIS-CAL-003'), async ({ page, request }) => {
        await S.openHIS(page, '/school-calendar/');
        for (const name of ['Cluster 1 and 2', 'Cluster 3 and 4']) {
            const l = page.getByRole('link', { name }).first();
            await H.scrollTo(l);
            await S.clickOpensPdf(page, request, l, `School Calendar > ${name}`); // real click -> new tab + real PDF
        }
    });

    test(T('HIS-KAN-003'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-KAN-1'));
        await S.openHIS(page, '/kanha/');
        await expect(page.getByRole('link', { name: /Get Directions/i }).first()).toHaveAttribute('href', /google\.com\/maps/);
        const links = (await S.allLinks(page)).filter((l) => /^(KNOW MORE|EXPERIENCE)/i.test(l.text));
        expect(links.length).toBeGreaterThanOrEqual(3);
        expect(links.filter((l) => !/^https?:\/\/.+/.test(l.href || '') || l.href.trim() === '#').map((l) => `${l.text} -> "${l.href}"`), 'KNOW MORE / EXPERIENCE links').toEqual([]);
    });

    test(T('HIS-PRA-003'), async ({ page, request }) => {
        await S.openHIS(page, '/practices-at-his/');
        const links = (await S.allLinks(page)).filter((l) => /know more/i.test(l.text));
        expect(links.length).toBe(2);
        expect(links.filter((l) => l.target !== '_blank').map((l) => l.url)).toEqual([]);
        expect(await S.failingUrls(request, links.map((l) => l.url))).toEqual([]);
    });

    test(T('HIS-GAL-003'), async ({ page }) => {
        await S.openHIS(page, '/gallery/');
        const albums = await page.locator('h2').filter({ visible: true }).allInnerTexts();
        expect(albums.length, `albums: ${albums.join(', ')}`).toBeGreaterThanOrEqual(5);
        expect(albums.some((a) => /videos/i.test(a))).toBe(true);
        const next = page.getByRole('button', { name: /Go to next slide/i }).filter({ visible: true }).first();
        await H.scrollTo(next);
        const before = await S.carouselPosition(next);
        await next.click();
        await expect.poll(() => S.carouselPosition(next), { message: 'album moves' }).not.toBe(before);
        const prev = page.getByRole('button', { name: /Go to previous slide/i }).filter({ visible: true }).first();
        const mid = await S.carouselPosition(prev);
        await prev.click();
        await expect.poll(() => S.carouselPosition(prev), { message: 'album moves back' }).not.toBe(mid);
    });

    test(T('HIS-MDD-003'), async ({ page, request }) => {
        test.setTimeout(480000);
        await S.openHIS(page, '/mandatory-disclosure-details/');
        H.knownDefect(test, ...KD('DEF-HIS-MDD-1'));
        await S.loadAll(page);
        const views = await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => /^\s*view\s*$/i.test(a.innerText))
            .map((a) => ({ url: a.href, target: a.target, row: (a.closest('tr') || a.parentElement).innerText.replace(/\s+/g, ' ').replace(/\s*View\s*$/i, '').trim().slice(0, 80) })));
        expect(views.length).toBeGreaterThanOrEqual(8);
        const self = S.u('/mandatory-disclosure-details/');
        const bad = [];
        const viewLinks = page.locator('a').filter({ hasText: /^\s*view\s*$/i });
        for (const [i, v] of views.entries()) {
            // every View is REALLY clicked: PDFs -> new tab + real PDF; the TC Drive folder -> new tab on drive.google.com
            if (v.target === '_blank' && !/^https:\/\/staging\.his\.edu\.in\//.test(v.url)) {
                const link = viewLinks.nth(i);
                try {
                    await H.scrollTo(link);
                    if (/drive\.google\.com/.test(v.url)) await H.verifyNewTab(page, link, /drive\.google\.com|accounts\.google\.com/);
                    else await S.clickOpensPdf(page, request, link, `View "${v.row}"`);
                } catch (e) { bad.push(`"${v.row}": ${e.message.split('\n')[0]}`); }
                continue;
            }
            if (v.url.split('#')[0].replace(/\/?$/, '/') === self) { bad.push(`"${v.row}": View opens this same page (no document)`); continue; }
            if (/^https:\/\/staging\.his\.edu\.in\//.test(v.url)) {                // internal page (e.g. the school calendar)
                if ((await S.BK.status(request, v.url)) !== 200) bad.push(`"${v.row}": ${v.url} does not respond`);
                continue;
            }
            if (v.target !== '_blank') bad.push(`"${v.row}": not a new tab`);
            if (/drive\.google\.com\/drive\/folders\//.test(v.url)) continue;   // the TC folder is a shared Drive folder by design
            try { await S.expectPdf(request, v.url); } catch (e) { bad.push(`"${v.row}": ${e.message.split('\n')[0]}`); }
        }
        expect(bad).toEqual([]);
    });

    test(T('HIS-TRM-002b'), async ({ page }) => {
        H.knownDefect(test, ...KD('DEF-HIS-TRM-1'));
        await S.openHIS(page, '/terms/');
        const l = page.getByRole('link', { name: 'webmaster@heartfulness.org' }).first();
        await expect(l).toHaveAttribute('href', 'mailto:webmaster@heartfulness.org');
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
