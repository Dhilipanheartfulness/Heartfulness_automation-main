// Screenshots for the "The Heartfulness Way" Issue Log: docs/HFN_The_Heartfulness_Way/Defect_Evidence/<DEF-id>.png
// Nothing is bought or shared (navigator.share is recorded). Each screenshot carries a red banner with the defect;
// facts that are not visible on screen (links, network, meta tags) are shown in a box drawn on the page.
// Run: node scripts/Heartfulness.org/capture_thw_defect_evidence.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('@playwright/test');
const B = require('../../tests/HFN_The_Heartfulness_Way/thw');
const { C } = B;

const OUT = path.join(__dirname, '..', '..', 'docs', 'HFN_The_Heartfulness_Way', 'Defect_Evidence');
fs.mkdirSync(OUT, { recursive: true });
const title = (id) => C.defects.find((d) => d.id === id).title;

async function shot(page, id, text = title(id)) {
    await page.evaluate(([id, text]) => {
        document.querySelectorAll('.__ban').forEach((e) => e.remove());
        const d = document.createElement('div');
        d.className = '__ban';
        d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 15px Arial;padding:8px 12px;';
        d.textContent = `${id}: ${text}`;
        document.body.appendChild(d);
    }, [id, text]);
    await page.screenshot({ path: path.join(OUT, `${id}.png`) });
    await page.evaluate(() => document.querySelectorAll('.__ev, .__ban').forEach((e) => e.remove())); // boxes belong to one screenshot only
    console.log('saved', id);
}
/** A dark "DevTools-like" box with lines of text, drawn over the page. */
async function box(page, lines, top = 110) {
    await page.evaluate(([lines, top]) => {
        const d = document.createElement('pre');
        d.className = '__ev';
        d.style.cssText = `position:fixed;top:${top}px;left:40px;right:40px;z-index:2147483646;background:#111;color:#7CFC00;font:13px Consolas,monospace;padding:14px;border:3px solid #b00020;white-space:pre-wrap;`;
        d.textContent = lines.join('\n');
        document.body.appendChild(d);
    }, [lines, top]);
}
/** Yellow outline on an element (stays until the page is reloaded). */
const mark = (loc) => loc.evaluate((e) => { e.style.outline = '4px solid #f5c400'; e.style.outlineOffset = '3px'; });
async function center(loc) { await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); await loc.page().waitForTimeout(600); }

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await B.stubShare(ctx);
    const page = await ctx.newPage();
    const errs = B.trackOwnErrors(page);
    await B.openPage(page);

    // TXT-2 + LINK-1 + SHARE-1 (hero)
    const formats = page.getByText(/Kindle are available/).first();
    await mark(formats);
    await shot(page, 'DEF-THW-TXT-2');
    const sellers = await page.locator('a').filter({ has: page.locator('img[alt=flipkart], img[alt=hfnlife]') }).evaluateAll((as) => as.map((a) => `${a.querySelector('img').alt}: href="${a.getAttribute('href')}"  pointer-events: ${getComputedStyle(a).pointerEvents}`));
    await mark(page.getByAltText('flipkart', { exact: true }));
    await mark(page.getByAltText('hfnlife', { exact: true }));
    await box(page, ['Get Your Copy Today - seller links:', ...sellers.map((s) => '  ' + s)], 30);
    await shot(page, 'DEF-THW-LINK-1');
    await B.openPage(page);
    await B.shareIcon(page).click();
    await page.waitForTimeout(1000);
    const [call] = await B.shared(page);
    await mark(B.shareIcon(page).locator('xpath=..'));
    await box(page, ['Share icon clicked -> navigator.share({', `  title: "${call.share.title}",`, `  text:  "${call.share.text.slice(0, 70)}...",`, `  url:   "${call.share.url}"`, '})', '', `Expected url: ${C.PAGE}`], 30);
    await shot(page, 'DEF-THW-SHARE-1');

    // SHARE-2: no Web Share API
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await B.stubShare(ctx2, { withShare: false });
    const p2 = await ctx2.newPage();
    await B.openPage(p2);
    await B.shareIcon(p2).click();
    await p2.waitForTimeout(2000);
    await mark(B.shareIcon(p2).locator('xpath=..'));
    await box(p2, ['Browser without the Web Share API (typeof navigator.share = "' + await p2.evaluate(() => typeof navigator.share) + '", like desktop Firefox)', 'Share icon clicked 2 s ago:', `  share / copy / window.open calls: ${JSON.stringify(await B.shared(p2))}`, '  no menu, no "link copied" message'], 30);
    await shot(p2, 'DEF-THW-SHARE-2');
    await ctx2.close();

    // TXT-1 practices
    await B.openPage(page);
    const pr = page.getByRole('heading', { name: 'SPrayer', exact: true });
    await center(pr); await mark(pr);
    await shot(page, 'DEF-THW-TXT-1');

    // VID-1
    const thumb = page.getByAltText('Video thumbnail');
    await center(thumb);
    await thumb.click();
    await page.waitForTimeout(4000);
    const players = await page.locator('iframe, video').count();
    await box(page, ['Play button clicked 4 s ago:', `  video / iframe elements on the page: ${players}`, `  open tabs: ${ctx.pages().length}`, '  -> nothing plays'], 30);
    await shot(page, 'DEF-THW-VID-1');

    // TXT-3 quote
    const quote = page.locator('p').filter({ has: page.getByText(/^Meditation is not something we do/) }).first();
    await center(quote); await mark(quote);
    await shot(page, 'DEF-THW-TXT-3');

    // AUTH-1 + AUTH-2 (co-author)
    await B.openPage(page);
    const follow = page.locator('p').filter({ hasText: /^Follow:$/ }).first(); // Joshua Pollock's (Daaji's is a span)
    await center(follow);
    const icons = await page.locator('a').filter({ has: page.locator('img[alt$="undefined"]') }).evaluateAll((as) => as.map((a) => `<a target="${a.target}" href=${a.getAttribute('href') === null ? '(none)' : a.getAttribute('href')}> <img alt="${a.querySelector('img').alt}">`));
    await mark(follow.locator('xpath=..'));
    await box(page, ['Joshua Pollock - Follow icons:', ...icons.map((i) => '  ' + i)], 90);
    await shot(page, 'DEF-THW-AUTH-1');
    await B.openPage(page);
    const other = page.getByText(/^Other books by /).first();
    await center(other);
    const links = await page.getByRole('link', { name: /The Secret Crypt|Burton Park|A World of Creativity/ }).evaluateAll((as) => as.map((a) => [a.innerText.trim(), a.href]));
    const lines = [];
    for (const [t, href] of links) lines.push(`  ${t.padEnd(22)} -> ${href}  (HTTP ${await B.status(page, href)})`);
    await mark(other.locator('xpath=..'));
    await box(page, ['Under co-author Joshua Pollock: "' + (await other.innerText()).trim() + '"', ...lines], 90);
    await shot(page, 'DEF-THW-AUTH-2');

    // CAR-1 Endorsement at the last card
    await B.openPage(page);
    const end = B.section(page, C.SEC.endorsement);
    await B.ready(end);
    await B.clickAndSettle(end, B.dots(end).last());
    await B.clickAndSettle(end, B.nextBtn(end));
    await mark(B.nextBtn(end));
    await shot(page, 'DEF-THW-CAR-1', `${title('DEF-THW-CAR-1')} (shown: last card R. Menon, -> still enabled)`);

    // RAT-1 + LINK-2 (book carousel)
    await B.openPage(page);
    const jr = B.section(page, C.SEC.journey);
    await B.ready(jr);
    for (const t of ['Dharma', 'Ashtavakra Mahagita']) await mark(B.slides(jr).filter({ has: page.getByRole('heading', { name: t, exact: true }) }).locator('img[alt=Star]').locator('xpath=..'));
    await shot(page, 'DEF-THW-RAT-1');
    const covers = await B.slides(jr).evaluateAll((list) => list.map((el) => { const h = el.querySelector('h3').innerText.trim(); const a = [...el.querySelectorAll('a')].find((x) => !/audible/.test(x.href)); return `${h.padEnd(30)} -> ${a.href}`; }));
    await box(page, [`Book cover links on ${C.HOST}:`, ...covers.map((c) => '  ' + c + (c.includes(C.HOST) ? '' : '   <- PRODUCTION'))], 20);
    await shot(page, 'DEF-THW-LINK-2');

    // SEO-1
    await B.openPage(page);
    const og = await page.evaluate(() => [...document.querySelectorAll('meta[property^="og:"]')].map((m) => `<meta property="${m.getAttribute('property')}" content="${m.content}">`));
    await box(page, ['Page source - Open Graph tags (what a shared link shows):', ...og.map((o) => '  ' + o)], 110);
    await shot(page, 'DEF-THW-SEO-1');

    // CFG-1 network
    await page.evaluate(() => window.scrollTo(0, 0));
    await box(page, [`Network - failed requests to ${C.HOST} while the page loaded:`, ...[...new Set(errs)].map((e) => '  ' + e)], 110);
    await shot(page, 'DEF-THW-CFG-1');

    await browser.close();
})();
