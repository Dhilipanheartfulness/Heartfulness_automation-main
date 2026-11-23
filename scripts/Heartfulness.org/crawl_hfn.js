#!/usr/bin/env node
/*
 * Crawls a Heartfulness.org language site (pages and sub-pages under /<locale>/) and writes
 * data/Heartfulness.org/<locale>/crawl.json, used by the scenario builders for the "Page Inventory" sheet.
 *
 * Usage (project root):  node scripts/Heartfulness.org/crawl_hfn.js [locale=in-en] [maxPages=120]
 * Output format: { pages: { "<url>": { status, title, buttons: [...], forms: [...], links: [{href, tgt}] } | { error } } }
 */
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const LOCALE = process.argv[2] || 'in-en';
const START = `https://heartfulness.org/${LOCALE}/`;
const MAX = Number(process.argv[3] || 120);
const OUT = path.join(__dirname, '..', '..', 'data', 'Heartfulness.org', LOCALE, 'crawl.json');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const norm = (u) => { const x = new URL(u); x.hash = ''; x.search = ''; return x.href.replace(/\/?$/, '/'); };

(async () => {
    const browser = await chromium.launch();
    const page = await (await browser.newContext()).newPage();
    const queue = [START];
    const seen = new Set(queue);
    const pages = {};
    while (queue.length && Object.keys(pages).length < MAX) {
        const url = queue.shift();
        try {
            const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
            await page.waitForTimeout(1500); // let client-rendered content appear
            const info = await page.evaluate(() => ({
                title: document.title,
                buttons: [...document.querySelectorAll('button, [role="button"]')].map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean),
                forms: [...document.querySelectorAll('form')].map((f) => f.id || f.getAttribute('name') || f.action || 'form'),
                links: [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.href, tgt: a.getAttribute('target') || '' })),
            }));
            pages[url] = { status: resp ? resp.status() : 0, ...info };
            for (const l of info.links) {
                if (!l.href.startsWith(START) || /\.(pdf|jpg|jpeg|png|zip|mp3|mp4)$/i.test(l.href)) continue;
                const n = norm(l.href);
                if (!seen.has(n)) { seen.add(n); queue.push(n); }
            }
            console.log(`${pages[url].status} ${url}`);
        } catch (e) {
            pages[url] = { error: String(e.message || e).split('\n')[0] };
            console.log(`ERR ${url}`);
        }
    }
    await browser.close();
    fs.writeFileSync(OUT, JSON.stringify({ crawledAt: new Date().toISOString(), start: START, pages }, null, 1));
    console.log(`\n${Object.keys(pages).length} pages -> ${OUT}`);
})();
