#!/usr/bin/env node
/**
 * Checks that the texts a language suite expects really exist on that language site.
 *
 *   node scripts/Heartfulness.org/check_locale_texts.js in-mr
 *
 * Loads every page of data/Heartfulness.org/<locale>/crawl.json, collects its visible text + aria-labels,
 * placeholders, titles and alt texts, then reports every non-Latin string literal of
 * tests/Heartfulness.org/<locale>/*.spec.js (scenario titles and comments excluded) that appears on NO page.
 * Texts that only show after an interaction (validation messages, pop-ups, dropdown options) are listed too -
 * check those by hand. Output: data/Heartfulness.org/<locale>/missing-texts.json
 */
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const LOCALE = process.argv[2] || 'in-mr';
const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, 'tests', 'Heartfulness.org', LOCALE);
const crawl = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'Heartfulness.org', LOCALE, 'crawl.json'), 'utf8'));
const urls = (Array.isArray(crawl.pages) ? crawl.pages.map((p) => p.url) : Object.keys(crawl.pages)).filter((u) => u.includes(`/${LOCALE}/`));
const NONLATIN = /[ऀ-෿Ѐ-ӿ぀-ヿ一-鿿]/;
const norm = (t) => t.replace(/\s+/g, ' ').trim();

function literals(src) {
    const out = [];
    const lines = src.split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l));
    const s = lines.join('\n');
    const re = /test\((['`])[^\n]*?\1|(['"`])((?:\\.|(?!\2)[^\\\n])*)\2|\/((?:\\.|[^/\n\\])+)\/[gimsuy]*/g;
    let m;
    while ((m = re.exec(s))) {
        if (m[0].startsWith('test(')) continue; // scenario title
        const t = m[3] !== undefined ? m[3] : m[4];
        if (t && NONLATIN.test(t) && !t.includes('${')) out.push({ raw: t, isRe: m[4] !== undefined });
    }
    return out;
}

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    let corpus = '';
    for (const u of urls) {
        try {
            await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 });
            await page.waitForTimeout(2500);
            for (let i = 0; i < 25; i++) { const end = await page.evaluate(() => { window.scrollBy(0, 1000); return innerHeight + scrollY >= document.body.scrollHeight - 5; }); await page.waitForTimeout(150); if (end) break; }
            corpus += '\n' + await page.evaluate(() => [document.title, document.body.innerText,
                ...[...document.querySelectorAll('[aria-label],[placeholder],[title],img[alt],option,[role="tab"]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('placeholder'), e.getAttribute('title'), e.getAttribute('alt'), e.textContent].filter(Boolean).join(' | '))].join('\n'));
            process.stdout.write('.');
        } catch (e) { process.stdout.write('x'); }
    }
    await browser.close();
    const C = norm(corpus);
    const missing = {};
    for (const f of fs.readdirSync(DIR).filter((x) => /\.spec\.js$/.test(x))) {
        for (const { raw, isRe } of literals(fs.readFileSync(path.join(DIR, f), 'utf8'))) {
            let found;
            if (isRe) { try { found = new RegExp(raw).test(C); } catch (e) { found = true; } } else found = C.includes(norm(raw));
            if (!found) (missing[f] = missing[f] || []).push(raw);
        }
    }
    for (const f of Object.keys(missing)) missing[f] = [...new Set(missing[f])];
    const out = path.join(ROOT, 'data', 'Heartfulness.org', LOCALE, 'missing-texts.json');
    fs.writeFileSync(out, JSON.stringify(missing, null, 1));
    console.log(`\n${Object.values(missing).flat().length} texts not found on any ${LOCALE} page -> ${out}`);
})();
