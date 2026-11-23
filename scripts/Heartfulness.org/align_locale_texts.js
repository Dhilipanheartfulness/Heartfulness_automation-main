#!/usr/bin/env node
/**
 * Builds a text map SOURCE-locale -> TARGET-locale for scaffolding a new language suite.
 *
 *   node scripts/Heartfulness.org/align_locale_texts.js in-hi in-mr
 *
 * Opens every page that exists on both sites (from data/Heartfulness.org/<locale>/crawl.json), collects the
 * visible texts (headings, links, buttons, labels, placeholders, aria-labels, paragraphs, list items) with their
 * position in the page structure, and pairs texts at the same position. Also submits the empty forms to pair
 * the validation messages. Output: data/Heartfulness.org/<target>/text-map-<source>.json  { "<source text>": "<target text>" }
 */
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const [SRC, DST] = process.argv.slice(2);
if (!SRC || !DST) { console.log('Usage: node align_locale_texts.js <source-locale> <target-locale>'); process.exit(1); }
const DATA = path.join(__dirname, '..', '..', 'data', 'Heartfulness.org');
const pathsOf = (loc) => {
    const j = JSON.parse(fs.readFileSync(path.join(DATA, loc, 'crawl.json'), 'utf8'));
    const urls = Array.isArray(j.pages) ? j.pages.map((p) => p.url) : Object.keys(j.pages);
    return new Set(urls.filter((u) => u.includes(`/${loc}/`)).map((u) => u.split(`/${loc}/`)[1].replace(/\/?$/, '/').replace(/^\/$/, '')));
};
const common = [...pathsOf(SRC)].filter((p) => pathsOf(DST).has(p));
const TRACKERS = /googletagmanager|google-analytics|doubleclick|facebook\.net|hotjar|clarity\.ms/;

async function collect(page, url) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2500);
    for (let y = 0; y < 30; y++) { // load lazy sections
        const done = await page.evaluate(() => { window.scrollBy(0, 900); return window.scrollY + window.innerHeight >= document.body.scrollHeight - 5; });
        await page.waitForTimeout(250);
        if (done) break;
    }
    await page.waitForTimeout(1200);
    return page.evaluate(() => {
        const out = [];
        const keyOf = (el) => {
            const parts = [];
            for (let e = el; e && e !== document.body; e = e.parentElement) {
                let i = 1; for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) i++;
                parts.unshift(`${e.tagName}${i}`);
            }
            return parts.join('/');
        };
        const own = (el) => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
        const SEL = 'h1,h2,h3,h4,h5,h6,a,button,label,p,li,span,option,th,td,div[role="tab"],[role="option"],summary,legend,strong,b';
        for (const el of document.querySelectorAll(SEL)) {
            const t = own(el);
            if (t && t.length < 400) out.push([keyOf(el), t]);
            for (const a of ['placeholder', 'aria-label', 'title', 'alt']) {
                const v = el.getAttribute(a); if (v) out.push([keyOf(el) + '@' + a, v.trim()]);
            }
        }
        for (const el of document.querySelectorAll('input,textarea,img,select')) {
            for (const a of ['placeholder', 'aria-label', 'title', 'alt', 'value']) {
                const v = el.getAttribute(a); if (v && el.type !== 'hidden') out.push([keyOf(el) + '@' + a, v.trim()]);
            }
        }
        document.title && out.push(['TITLE', document.title]);
        return out;
    });
}

async function formErrors(page, url) {
    // submit every empty form, then collect the messages shown (validation texts)
    const res = [];
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(3000);
        const forms = page.locator('form');
        const n = await forms.count();
        for (let i = 0; i < n; i++) {
            const btn = forms.nth(i).locator('button[type="submit"], input[type="submit"]').first();
            if (!(await btn.count())) continue;
            await btn.scrollIntoViewIfNeeded().catch(() => {});
            await btn.click({ timeout: 5000 }).catch(() => {});
            await page.waitForTimeout(1500);
            res.push(...(await forms.nth(i).evaluate((f, i) => [...f.querySelectorAll('p,span,div,small')]
                .filter((e) => !e.children.length && /error|invalid|required|text-red|helper/i.test(e.className + ' ' + (e.parentElement && e.parentElement.className)))
                .map((e, k) => [`FORM${i}/ERR${k}`, (e.innerText || '').trim()]).filter((x) => x[1]), i)));
        }
    } catch (e) { /* page without forms */ }
    return res;
}

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.route(TRACKERS, (r) => r.abort());
    const page = await ctx.newPage();
    const map = {};
    const conflicts = {};
    const add = (a, b) => {
        if (!a || !b || a === b) return;
        if (map[a] && map[a] !== b) { (conflicts[a] = conflicts[a] || new Set([map[a]])).add(b); return; }
        map[a] = b;
    };
    for (const p of common) {
        try {
            const s = await collect(page, `https://heartfulness.org/${SRC}/${p}`);
            const d = new Map(await collect(page, `https://heartfulness.org/${DST}/${p}`));
            let n = 0;
            for (const [k, t] of s) if (d.has(k)) { add(t, d.get(k)); n++; }
            const se = await formErrors(page, `https://heartfulness.org/${SRC}/${p}`);
            if (se.length) {
                const de = new Map(await formErrors(page, `https://heartfulness.org/${DST}/${p}`));
                for (const [k, t] of se) if (de.has(k)) add(t, de.get(k));
            }
            console.log(`${String(n).padStart(5)} paired  /${p}`);
        } catch (e) { console.log(`ERR /${p}: ${e.message.split('\n')[0]}`); }
    }
    await browser.close();
    const out = path.join(DATA, DST, `text-map-${SRC}.json`);
    fs.writeFileSync(out, JSON.stringify({ map, conflicts: Object.fromEntries(Object.entries(conflicts).map(([k, v]) => [k, [...v]])) }, null, 1));
    console.log(`${Object.keys(map).length} texts -> ${out}`);
})();
