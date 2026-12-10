// Shared helpers for the HIS defect screenshots (Kanha, Tiruppur, Thumkunta).
// Each screenshot carries a red banner naming the defect; facts not visible on screen (links, requests, meta tags)
// are shown in a dark box drawn on the page. Real e-mail addresses / phone numbers of people are masked.
const path = require('path');
const fs = require('fs');

function evidence(docsDir, catalogue, keep = []) {
    const OUT = path.join(__dirname, '..', '..', 'docs', docsDir, 'Defect_Evidence');
    fs.mkdirSync(OUT, { recursive: true });
    const title = (id) => catalogue.defects.find((d) => d.id === id).title;
    async function shot(page, id, opts = {}) {
        await mask(page, keep);
        await page.evaluate(([id, text]) => {
            document.querySelectorAll('.__ban').forEach((e) => e.remove());
            const d = document.createElement('div');
            d.className = '__ban';
            d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 15px Arial;padding:8px 12px;';
            d.textContent = `${id}: ${text}`;
            document.body.appendChild(d);
        }, [id, opts.text || title(id)]);
        await page.screenshot({ path: path.join(OUT, `${id}.png`), fullPage: !!opts.fullPage });
        await page.evaluate(() => document.querySelectorAll('.__ev, .__ban').forEach((e) => e.remove()));
        console.log('saved', id);
    }
    async function box(page, lines, top = 110) {
        await page.evaluate(([lines, top]) => {
            const d = document.createElement('pre');
            d.className = '__ev';
            d.style.cssText = `position:fixed;top:${top}px;left:40px;right:40px;z-index:2147483646;background:#111;color:#7CFC00;font:13px Consolas,monospace;padding:14px;border:3px solid #b00020;white-space:pre-wrap;max-height:70vh;overflow:hidden;`;
            d.textContent = lines.join('\n');
            document.body.appendChild(d);
        }, [lines, top]);
    }
    const mark = (loc) => loc.evaluate((e) => { e.style.outline = '4px solid #f5c400'; e.style.outlineOffset = '3px'; });
    async function center(loc) { await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); await loc.page().waitForTimeout(600); }
    /** Hide e-mail addresses and phone numbers of people (not the school's own info@ address) on the page. */
    const mask = (page, keep = []) => page.evaluate((keep) => {
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const re = /([\w.+-]+@[\w-]+\.[\w.]+)|(\+?\d[\d\s-]{8,}\d)/g;
        for (let n; (n = w.nextNode());) n.nodeValue = n.nodeValue.replace(re, (m) => (keep.some((k) => m.includes(k)) ? m : '•••••'));
    }, keep);
    return { OUT, title, shot, box, mark, center, mask };
}
module.exports = { evidence };
