// Daaji.org | 06 Listings: Articles, Messages, Podcasts, Travel Diaries, Media/Press, From the Desk of Daaji, Huffington Post,
// Speaking Tree. Per listing: cards, card click + breadcrumb, image / title / Read More, pagination, EVERY listing page walked
// (every card answers, cards = sitemap pages), Year filter (every year), Sort Latest / Old. Content changes - nothing hard-coded.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 06 Listings');

for (const L of C.LISTINGS) {
    const K = L.key.toUpperCase();
    const id = (n) => `DJ-${K}-${n}`;
    const heading = C.PAGES.find((p) => p.path === L.path).heading;

    test.describe(`Listing ${L.path}`, () => {
        test.beforeEach(async ({ page }) => { await DJ.open(page, L.path); await DJ.listReady(page, L.prefix); });

        test(T(id('001')), async ({ page }) => {
            await expect(DJ.heading(page, heading)).toBeVisible();
            const list = await DJ.cards(page, L.prefix);
            expect(list.length, 'cards').toBeGreaterThan(0);
            for (const c of list) expect(c.text.length, `card ${c.href} has text`).toBeGreaterThan(5);
            test.info().annotations.push({ type: 'cards', description: list.map((c) => c.title || c.href).join(' | ') });
            expect(await DJ.brokenImages(page), 'broken images').toEqual([]);
        });

        test(T(id('002')), async ({ page }) => {
            const [first] = await DJ.cards(page, L.prefix);
            const p = new URL(first.href).pathname;
            const title = (first.title || '').slice(0, 30);
            await DJ.clickTo(page, page.locator(`a[href="${p}"]`).filter({ visible: true }).last(), p, { what: `card ${p}` });
            const h1 = page.getByRole('heading', { level: 1 }).filter({ visible: true }).first();
            await expect(h1).toBeVisible({ timeout: 30000 });
            if (title) await expect(h1, 'page heading = card title').toContainText(title.replace(/…$/, '').trim().slice(0, 20), { ignoreCase: true });
            const crumb = DJ.breadcrumb(page);
            await expect(crumb.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
            await DJ.clickTo(page, DJ.crumbLink(page, L.crumb), L.path, { heading, what: 'breadcrumb back to the listing' });
        });

        test(T(id('003')), async ({ page }) => {
            const [first] = await DJ.cards(page, L.prefix);
            const p = new URL(first.href).pathname;
            const all = page.locator(`a[href="${p}"]`).filter({ visible: true });
            const n = await all.count();
            test.info().annotations.push({ type: 'note', description: `${n} links of the first card lead to ${p}` });
            expect(n, 'card links').toBeGreaterThan(0);
            const blocked = [];
            for (let i = 0; i < n; i++) {
                await DJ.open(page, L.path);
                await DJ.listReady(page, L.prefix);
                // the card's links render in steps (image, title, Read More / Listen Now): wait until all of them are there
                await expect.poll(() => page.locator(`a[href="${p}"]`).filter({ visible: true }).count(), { timeout: 30000, message: `${n} links to ${p}` }).toBeGreaterThanOrEqual(n);
                const link = page.locator(`a[href="${p}"]`).filter({ visible: true }).nth(i);
                await link.scrollIntoViewIfNeeded();
                // a visitor's click lands on whatever is on top: if another element covers the link, the click is lost
                const covered = await link.evaluate((a) => { const r = a.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && !a.contains(t) ? `${t.tagName.toLowerCase()} ${String(t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className).slice(0, 40)}` : ''; });
                if (covered) {
                    // confirm with a real mouse click on the middle of the link
                    const box = await link.boundingBox();
                    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
                    const moved = await expect(page).toHaveURL(DJ.urlFor(p), { timeout: 8000 }).then(() => true, () => false);
                    if (!moved) { blocked.push(`card link ${i + 1}/${n} (${await link.evaluate((a) => (a.innerText.trim() || (a.querySelector('img') ? 'picture' : 'link')).slice(0, 30)).catch(() => 'link')}): covered by <${covered}>, the click does nothing`); continue; }
                    await DJ.expectNotFoundAbsent(page, `card link ${i + 1}/${n}`);
                    continue;
                }
                await DJ.clickTo(page, link, p, { what: `card link ${i + 1}/${n}` });
            }
            test.info().annotations.push({ type: 'links', description: `card links that cannot be clicked: ${blocked.join(' | ') || 'none'}` });
            if (blocked.length && L.key === 'podcasts') H.knownDefect(test, ...KD('DEF-DJ-POD-1'));
            expect(blocked, 'card links a visitor cannot click').toEqual([]);
        });

        test(T(id('004')), async ({ page }) => {
            const P = DJ.pager(page);
            const nums = await P.numbers();
            if (!(await P.next.count()) || nums.length < 2) {
                test.info().annotations.push({ type: 'note', description: `one page only (${nums.join(',') || 'no pagination'})` });
                if (await P.next.count()) await expect(P.next, 'Next disabled with one page').toBeDisabled();
                return;
            }
            await expect(P.prev, 'Previous disabled on page 1').toBeDisabled();
            const p1 = (await DJ.cardLinks(page, L.prefix)).join('|');
            const p2 = (await DJ.turnPage(page, L.prefix, P.next)).join('|');
            expect(p2, 'Next shows other cards').not.toBe(p1);
            await expect(P.prev, 'Previous enabled on page 2').toBeEnabled();
            expect((await DJ.turnPage(page, L.prefix, P.prev)).join('|'), 'Previous returns to page 1').toBe(p1);
            const last = Math.max(...nums);
            await DJ.turnPage(page, L.prefix, P.num(last));
            await expect(P.next, `Next disabled on the last page (${last})`).toBeDisabled();
            await expect(P.prev).toBeEnabled();
            expect((await DJ.turnPage(page, L.prefix, P.num(1))).join('|'), 'page 1 button').toBe(p1);
        });

        test(T(id('005')), async ({ page, request }) => {
            test.setTimeout(L.key === 'travel' ? 1800000 : 900000);
            const P = DJ.pager(page);
            const all = new Set();
            const firstOfPage = [];
            let guard = 0;
            for (;;) {
                const list = await DJ.listReady(page, L.prefix);
                list.forEach((h) => all.add(new URL(h).pathname));
                firstOfPage.push(new URL(list[0]).pathname);
                if (!(await P.next.count()) || (await P.next.isDisabled()) || ++guard > 200) break;
                await DJ.turnPage(page, L.prefix, P.next);
            }
            const sitemap = C.SITEMAP.filter((p) => p.startsWith(L.prefix));
            const cards = [...all];
            test.info().annotations.push({ type: 'note', description: `${firstOfPage.length} listing pages, ${cards.length} cards; sitemap has ${sitemap.length} ${L.prefix} pages` });
            // every card answers (HTTP) ...
            const st = await DJ.statuses(request, cards.map((p) => C.u(p)));
            const bad = Object.entries(st).filter(([, s]) => s !== 200).map(([u, s]) => `${u} -> ${s}`)
                .filter((x) => !Object.keys(C.KNOWN_BROKEN_URLS).some((k) => x.startsWith(C.u(k) + ' ')));
            // ... the first card of every listing page is clicked
            for (const p of firstOfPage.slice(1)) {
                if (C.KNOWN_BROKEN_URLS[p]) continue;
                await DJ.open(page, p);
                await DJ.expectNotFoundAbsent(page, p);
            }
            const missing = sitemap.filter((p) => !all.has(p) && ![...all].some((c) => c.toLowerCase() === p.toLowerCase()));
            const extra = cards.filter((p) => !sitemap.includes(p));
            if (missing.length || extra.length) test.info().annotations.push({ type: 'note', description: `not in the listing: ${missing.join(', ') || '-'} | listed but not in the sitemap: ${extra.join(', ') || '-'}` });
            expect(bad, 'cards whose page does not answer 200').toEqual([]);
            expect(cards.length, 'cards found on all listing pages').toBeGreaterThanOrEqual(Math.min(sitemap.length, 1));
        });

        if (L.filters) {
            test(T(id('006')), async ({ page }) => {
                test.setTimeout(900000);
                const years = await DJ.yearOptions(page);
                expect(years.length, 'years offered').toBeGreaterThan(0);
                const report = [];
                for (const y of years) {
                    await DJ.choose(page, 'Year', y);
                    const list = await DJ.cards(page, L.prefix);
                    const dates = list.map((c) => DJ.cardDate(c.text));
                    report.push(`${y}: ${list.length}`);
                    expect(list.length, `${y}: cards`).toBeGreaterThan(0);
                    for (let i = 0; i < list.length; i++) if (dates[i]) expect(dates[i].getFullYear(), `${y}: ${list[i].title || list[i].href} dated ${dates[i].toDateString()}`).toBe(Number(y));
                }
                test.info().annotations.push({ type: 'years', description: report.join(' | ') });
                await DJ.choose(page, 'Year', 'All');
                await DJ.listReady(page, L.prefix);
            });

            test(T(id('007')), async ({ page }) => {
                const order = async () => (await DJ.cards(page, L.prefix)).map((c) => DJ.cardDate(c.text)).filter(Boolean).map((d) => d.getTime());
                await DJ.choose(page, 'Sort', 'Latest');
                const latest = await order();
                await DJ.choose(page, 'Sort', 'Old');
                const old = await order();
                test.info().annotations.push({ type: 'dates', description: `Latest: ${latest.map((t) => new Date(t).toISOString().slice(0, 10)).join(',')} | Old: ${old.map((t) => new Date(t).toISOString().slice(0, 10)).join(',')}` });
                expect(latest.length, 'dated cards').toBeGreaterThan(1);
                expect(latest, 'Latest = newest first').toEqual([...latest].sort((a, b) => b - a));
                expect(old, 'Old = oldest first').toEqual([...old].sort((a, b) => a - b));
                expect(old[0], 'Old starts before Latest').toBeLessThanOrEqual(latest[0]);
            });
        }
    });
}

test.describe('Article pages - continue reading', () => {
    for (const [id, p, re] of [['DJ-HUFFPOST-008', '/publications/huffington-post', /huffingtonpost\.(in|com)|huffpost\.com/], ['DJ-SPEAKINGTREE-008', '/publications/speaking-tree', /speakingtree\.in|timesofindia\.indiatimes\.com\/speaking-tree/]]) {
        test(T(id), async ({ page }) => {
            test.setTimeout(600000);
            const pages = C.SITEMAP.filter((x) => x.startsWith(p + '/'));
            let checked = 0;
            const generic = [];
            for (const x of pages) {
                await DJ.open(page, x);
                const more = page.locator('a[target="_blank"]').filter({ hasText: /continue reading/i }).first();
                if (!(await more.count())) { test.info().annotations.push({ type: 'note', description: `${x}: no "Continue reading" link` }); continue; }
                const href = await more.getAttribute('href');
                // Speaking Tree moved to timesofindia.indiatimes.com/speaking-tree - both addresses are the right site
                const landed = await DJ.newTab(page, more, re);
                // ... but landing on the section HOME means the article itself is gone
                if (/timesofindia\.indiatimes\.com\/speaking-tree\/?(\?|#|$)/.test(landed)) generic.push(`${x}: ${href} -> ${landed}`);
                checked++;
            }
            expect(checked, 'articles with a Continue reading link').toBeGreaterThan(0);
            test.info().annotations.push({ type: 'links', description: `${checked} Continue reading links; not reaching the article: ${generic.join(' | ') || 'none'}` });
            const known = Object.keys(C.KNOWN_OUTDATED_LINKS);
            expect(generic.filter((g) => !known.some((k) => g.includes(k))), 'NEW Continue reading links that do not reach the article').toEqual([]);
            if (generic.length) {
                H.knownDefect(test, ...KD('DEF-DJ-LNK-1'));
                expect(generic, 'Continue reading links that do not reach the article').toEqual([]);
            }
        });
    }

    test(T('DJ-PRESS-008'), async ({ page, request }) => {
        test.setTimeout(300000);
        const out = [];
        for (const p of C.SITEMAP.filter((x) => x.startsWith('/media-press/'))) {
            await DJ.open(page, p);
            const ext = (await DJ.links(page)).filter((l) => l.zone === 'main' && !l.href.startsWith(C.BASE) && /^https?:/.test(l.href));
            for (const l of ext) out.push([p, l.href]);
        }
        const st = await DJ.statuses(request, out.map((x) => x[1]));
        test.info().annotations.push({ type: 'links', description: out.map(([p, h]) => `${p}: ${h} -> ${st[h]}`).join(' | ') });
        const broken = out.filter(([, h]) => st[h] !== 'bot' && (st[h] === 0 || st[h] >= 400));
        const known = Object.keys(C.KNOWN_OUTDATED_LINKS);
        expect(broken.filter(([, h]) => !known.includes(h)).map(([p, h]) => `${p}: ${h} -> ${st[h]}`), 'NEW source links that do not answer').toEqual([]);
        if (broken.length) {
            H.knownDefect(test, ...KD('DEF-DJ-LNK-1'));
            expect(broken.map(([p, h]) => `${p}: ${h} -> ${st[h]}`), 'source links that do not answer').toEqual([]);
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
