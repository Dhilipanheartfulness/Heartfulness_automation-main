// Daaji.org | 04 Wisdom: tabs, video pop-ups (every video), Load more, video / podcast pages, message page
// (Play Video, Book, Share, Download, language). Article / message / podcast listings are in 06_Listings.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 04 Wisdom');

const TABS = [['Articles', '/wisdom/articles'], ['Videos', '/wisdom/videos'], ['Podcasts', '/wisdom/podcasts'], ['Messages', '/wisdom/messages']];
const MSG = '/wisdom/messages/surrender';
/** A tab button of the message page (Play Video / Book / Share / Download). */
const msgTab = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
/**
 * Clicks the message "Download" button and returns the PDF URL it hands out.
 * The site calls window.open(pdf, '_blank'): headless Chromium saves the PDF (a "download" event), while a
 * headed browser shows it in its PDF viewer in a new tab (no download). Both count; the new tab's URL is
 * checked and the tab closed, and the PDF itself is then fetched to prove it exists.
 */
async function downloadPdf(page, what) {
    const ctx = page.context();
    const tabs = [];
    let onDl, onPage;
    const url = await new Promise((resolve, reject) => {
        let settled = false;
        const done = (u) => { if (!settled) { settled = true; clearTimeout(timer); resolve(u); } };
        const timer = setTimeout(() => { settled = true; reject(new Error(`${what}: "Download" neither saved a file nor opened the PDF in a new tab within 30s`)); }, 30000);
        onDl = (d) => done(d.url());
        onPage = (p) => {
            tabs.push(p);
            p.on('download', onDl);
            p.waitForURL(/^https?:\/\//, { timeout: 30000 }).then(() => done(p.url()), () => {});
        };
        page.on('download', onDl);
        ctx.on('page', onPage);
        msgTab(page, 'Download').click().catch(reject);
    }).finally(() => { page.off('download', onDl); ctx.off('page', onPage); });
    for (const p of tabs) await p.close().catch(() => {});
    expect(url, `${what}: the PDF link`).toMatch(/^https?:\/\/[^?#]+\.pdf([?#].*)?$/i);
    const res = await page.request.get(url, { timeout: 60000 });
    expect(res.status(), `${what}: ${url} answers`).toBe(200);
    expect(res.headers()['content-type'] || '', `${what}: ${url} is a PDF`).toMatch(/pdf|octet-stream/i);
    return { url, file: decodeURIComponent(new URL(url).pathname.split('/').pop()) };
}

/** The video cards of /wisdom/videos (button with a "Play video: <title>" control). */
const videoCards = (page) => page.locator('button').filter({ has: page.locator('h3') }).filter({ visible: true });

test.describe('Wisdom tabs and videos', () => {
    test(T('DJ-WIS-001'), async ({ page }) => {
        test.setTimeout(300000); // 12 page loads (4 tabs x 3 targets) on a slow site
        for (const [from] of TABS) {
            for (const [name, path] of TABS.filter(([n]) => n !== from)) {
                await DJ.open(page, TABS.find((t) => t[0] === from)[1]);
                const tab = page.locator(`a[href="${path}"]`).filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).filter({ visible: true }).first();
                await DJ.clickTo(page, tab, path, { heading: /^Wisdom from Daaji$/, what: `${from} -> ${name} tab` });
            }
        }
    });

    test(T('DJ-WIS-002'), async ({ page }) => {
        test.setTimeout(600000);
        await DJ.open(page, '/wisdom/videos');
        await DJ.scrollAll(page);
        await expect(videoCards(page).first()).toBeVisible({ timeout: 45000 });
        const n = await videoCards(page).count();
        expect(n, 'video cards').toBeGreaterThan(3);
        const seen = [];
        for (let i = 0; i < n; i++) {
            const card = videoCards(page).nth(i);
            const title = (await card.locator('h3').innerText()).trim();
            await card.scrollIntoViewIfNeeded();
            const dlg = page.getByRole('dialog').filter({ visible: true });
            await expect(async () => {
                if (!(await dlg.count())) await card.click({ timeout: 5000 });
                await expect(dlg.first()).toBeVisible({ timeout: 3000 });
            }, `video "${title}" opens`).toPass({ timeout: 30000 });
            const frame = dlg.first().locator('iframe');
            await expect(frame, `${title}: YouTube player`).toHaveAttribute('src', /youtube(-nocookie)?\.com\/embed\/[\w-]{6,}/);
            const src = await frame.getAttribute('src');
            await expect(dlg.first(), `${title}: pop-up shows the card title`).toContainText(title.slice(0, 25));
            seen.push(`${title} -> ${src.split('?')[0]}`);
            if (i % 2) await page.keyboard.press('Escape');
            else await dlg.first().getByRole('button', { name: 'Close' }).click();
            await expect(page.getByRole('dialog').filter({ visible: true }), `${title}: pop-up closes`).toHaveCount(0, { timeout: 10000 });
        }
        const ids = seen.map((s) => s.split('embed/')[1]);
        test.info().annotations.push({ type: 'videos', description: seen.join(' | ') });
        expect(ids.filter((x, i) => ids.indexOf(x) !== i), 'two cards play the same video').toEqual([]);
    });

    test(T('DJ-WIS-003'), async ({ page }) => {
        await DJ.open(page, '/wisdom/videos');
        await DJ.scrollAll(page);
        const more = page.getByRole('button', { name: /Load more/i }).filter({ visible: true }).first();
        let count = await videoCards(page).count();
        expect(count, 'videos before Load more').toBeGreaterThan(0);
        if (!(await more.count())) { test.info().annotations.push({ type: 'note', description: `all ${count} videos shown - no Load more button` }); return; }
        await H.waitForHydration(page);
        for (let i = 0; i < 20 && (await more.count()); i++) {
            const before = count;
            // re-click when a click is swallowed (button pressed while the list was still rendering)
            await expect(async () => {
                if ((await videoCards(page).count()) <= before && (await more.count())) { await more.scrollIntoViewIfNeeded(); await more.click({ timeout: 5000 }); }
                await expect.poll(() => videoCards(page).count(), { timeout: 8000 }).toBeGreaterThan(before);
            }, 'Load more adds videos').toPass({ timeout: 60000 });
            count = await videoCards(page).count();
        }
        test.info().annotations.push({ type: 'note', description: `${count} videos after Load more` });
    });

    test(T('DJ-WIS-004'), async ({ page, request }) => {
        test.setTimeout(300000);
        const pages = C.SITEMAP.filter((p) => p.startsWith('/wisdom/videos/'));
        expect(pages.length).toBeGreaterThan(0);
        // breadcrumb first (the player check below can end as the known defect)
        await DJ.open(page, pages[0]);
        await DJ.clickTo(page, DJ.crumbLink(page, 'Videos'), '/wisdom/videos');
        await DJ.open(page, pages[0]);
        await DJ.clickTo(page, DJ.crumbLink(page, 'Home'), '/');
        const bad = [];
        for (const p of pages) {
            await DJ.open(page, p);
            const f = page.locator('iframe[src*="youtube"]').first();
            // the player is rendered on the client: give it time before judging
            await f.waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
            if (!(await f.count())) { bad.push(`${p}: no YouTube player`); continue; }
            const src = await f.getAttribute('src');
            if (!/youtube(-nocookie)?\.com\/embed\/[\w-]{6,}/.test(src)) bad.push(`${p}: player ${src}`);
        }
        test.info().annotations.push({ type: 'videos', description: `${pages.length - bad.length} of ${pages.length} video pages have a player; without: ${bad.join(' | ') || 'none'}` });
        if (bad.length) H.knownDefect(test, ...KD('DEF-DJ-VID-1'));
        expect(bad, 'video pages without a working player').toEqual([]);
    });

    test(T('DJ-WIS-005'), async ({ page, request }) => {
        test.setTimeout(300000);
        const pages = C.SITEMAP.filter((p) => p.startsWith('/wisdom/podcasts/'));
        const bad = [];
        for (const p of pages) {
            await DJ.open(page, p);
            const srcs = await page.evaluate(() => [...new Set([...document.querySelectorAll('audio, audio source')].map((a) => a.currentSrc || a.src || a.getAttribute('src')).filter(Boolean))]);
            const episodes = await page.getByText(/^Episode \d+/).count();
            test.info().annotations.push({ type: 'podcast', description: `${p}: ${episodes} episodes, ${srcs.length} audio files` });
            // a podcast page plays the episodes (audio / embedded player) or sends the visitor to the radio / podcast site
            const outLink = await page.evaluate(() => [...document.querySelectorAll('a[href^="http"]')].filter((a) => !a.closest('header') && !a.closest('footer') && !a.href.includes(location.host) && a.offsetWidth).map((a) => a.href));
            if (!srcs.length && !(await page.locator('iframe').count()) && !outLink.length) bad.push(`${p}: no audio, no player and no link to the podcast`);
            if (!srcs.length && outLink.length) test.info().annotations.push({ type: 'podcast', description: `${p}: listened on ${outLink[0]}` });
            for (const s of srcs) {
                const r = await request.get(s, { headers: { Range: 'bytes=0-1023' }, timeout: 60000, failOnStatusCode: false }).catch(() => null);
                if (!r || r.status() >= 400) bad.push(`${p}: audio ${s} -> ${r ? r.status() : 'no answer'}`);
            }
        }
        expect(bad, 'podcast problems').toEqual([]);
    });
});

test.describe('Message page', () => {
    test.beforeEach(async ({ page }) => {
        // record what the page shares (navigator.share / clipboard) - nothing is really shared
        await page.addInitScript(() => {
            window.__shared = [];
            try { navigator.share = (d) => { window.__shared.push(JSON.stringify(d)); return Promise.resolve(); }; } catch (e) { /* read-only */ }
            try { if (navigator.clipboard) navigator.clipboard.writeText = (t) => { window.__shared.push(String(t)); return Promise.resolve(); }; } catch (e) { /* read-only */ }
        });
        await DJ.open(page, MSG);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });

    test(T('DJ-WIS-006'), async ({ page }) => {
        await msgTab(page, 'Play Video').click();
        await expect(page.locator('iframe[src*="youtube"]').first()).toBeVisible({ timeout: 20000 });
        await expect(page.locator('iframe[src*="youtube"]').first()).toHaveAttribute('src', /youtube(-nocookie)?\.com\/embed\/[\w-]{6,}/);
    });

    test(T('DJ-WIS-007'), async ({ page }) => {
        await msgTab(page, 'Book').click();
        const book = page.locator('iframe, object, embed, canvas, [class*="pdf" i]').filter({ visible: true });
        const notAvailable = page.getByText('Book is not available in this language.');
        await expect(async () => { expect((await book.count()) + (await notAvailable.count()), 'book view or "not available"').toBeGreaterThan(0); }).toPass({ timeout: 20000 });
        if (await notAvailable.count()) test.info().annotations.push({ type: 'note', description: 'English: "Book is not available in this language."' });
    });

    test(T('DJ-WIS-008'), async ({ page }) => {
        await msgTab(page, 'Share').click();
        await expect.poll(() => page.evaluate(() => window.__shared.join(' ')), { timeout: 10000, message: 'Share hands the page link to the browser share / clipboard' }).toContain('/wisdom/messages/surrender');
    });

    test(T('DJ-WIS-009'), async ({ page }) => {
        const en = await downloadPdf(page, 'English');
        test.info().annotations.push({ type: 'download', description: `English: ${en.file}` });
        await page.getByRole('button', { name: 'English' }).click();
        await page.getByRole('option', { name: 'Tamil', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Tamil' }), 'Tamil chosen').toBeVisible({ timeout: 10000 });
        await page.waitForTimeout(1500);
        const ta = await downloadPdf(page, 'Tamil');
        expect(ta.file, 'the Tamil download is another file').not.toBe(en.file);
        test.info().annotations.push({ type: 'download', description: `Tamil: ${ta.file}` });
    });

    test(T('DJ-WIS-010'), async ({ page }) => {
        const btn = page.getByRole('button', { name: 'English' });
        await btn.click();
        await expect(btn).toHaveAttribute('aria-expanded', 'true');
        const opts = page.getByRole('option');
        await expect(opts).toHaveText(C.MESSAGE_LANGUAGES.map((l) => new RegExp(DJ.esc(l))));
        await expect(page.getByRole('option', { name: 'English', exact: true })).toHaveAttribute('aria-selected', 'true');
        await page.getByRole('option', { name: 'French', exact: true }).click();
        await expect(page.getByRole('button', { name: 'French' }), 'French chosen').toBeVisible({ timeout: 10000 });
        await page.getByRole('button', { name: 'French' }).click();
        await page.getByRole('option', { name: 'English', exact: true }).click();
        await expect(page.getByRole('button', { name: 'English' }), 'back to English').toBeVisible({ timeout: 10000 });
    });

    test(T('DJ-WIS-011'), async ({ page }) => {
        const related = await page.evaluate(() => {
            const h = [...document.querySelectorAll('h2')].find((x) => /Related Messages/.test(x.innerText));
            let s = h; while (s && s.querySelectorAll('a[href^="/wisdom/messages/"]').length < 1) s = s.parentElement;
            return s ? [...new Set([...s.querySelectorAll('a[href^="/wisdom/messages/"]')].map((a) => a.getAttribute('href')))] : [];
        });
        expect(related.length, 'related messages').toBeGreaterThan(0);
        for (const href of related) {
            await DJ.open(page, MSG);
            await DJ.clickTo(page, page.locator(`a[href="${href}"]`).filter({ visible: true }).first(), href, { what: `related ${href}` });
        }
        await DJ.open(page, MSG);
        await DJ.clickTo(page, page.getByRole('link', { name: 'View More' }).first(), '/wisdom/messages', { heading: /^Messages from Daaji$/ });
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
