// Daaji.org | 10 Links: every link found on every sitemap page (server HTML, fetched over HTTP - fast) is requested:
// internal links, external links, PDF / audio files, links to the production site. Results list every failing link with the
// page it is on.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 10 Links');

let crawl = null; // { link: Set(pages) } - built once, shared by the scenarios of this (sequential) section
async function linksOfSite(request) {
    if (crawl) return crawl;
    const found = new Map();
    const pages = await DJ.liveSitemap(request).catch(() => C.SITEMAP);
    let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
        while (i < pages.length) {
            const p = pages[i++];
            const r = await request.get(C.u(p), { timeout: 60000, failOnStatusCode: false }).catch(() => null);
            if (!r || r.status() !== 200) continue;
            const html = await r.text();
            for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
                let href = m[1].replace(/&amp;/g, '&').trim();
                if (/^(mailto:|tel:|javascript:|#)/i.test(href) || !href) continue;
                try { href = new URL(href, C.u(p)).href; } catch { continue; }
                href = href.split('#')[0];
                if (!found.has(href)) found.set(href, new Set());
                found.get(href).add(p);
            }
        }
    }));
    crawl = found;
    return crawl;
}
const on = (pages) => [...pages].slice(0, 3).join(', ') + (pages.size > 3 ? ` (+${pages.size - 3})` : '');
const FILE = /\.(pdf|mp3|m4a|wav|docx?|pptx?|zip)(\?|$)/i;

test.describe('Links of the whole site', () => {
    test(T('DJ-LNK-001'), async ({ request }) => {
        test.setTimeout(1800000);
        const all = await linksOfSite(request);
        const internal = [...all.keys()].filter((h) => h.startsWith(C.BASE) && !FILE.test(h));
        const st = await DJ.statuses(request, internal);
        const known = Object.keys(C.KNOWN_BROKEN_URLS).map((k) => C.u(k));
        const bad = internal.filter((h) => st[h] !== 200 && !known.includes(h)).map((h) => `${h} -> ${st[h]} (on ${on(all.get(h))})`);
        test.info().annotations.push({ type: 'links', description: `${internal.length} internal links on ${new Set([...all.values()].flatMap((s) => [...s])).size} pages` });
        expect(bad, 'internal links that do not answer 200').toEqual([]);
    });

    test(T('DJ-LNK-002'), async ({ request }) => {
        test.setTimeout(1800000);
        const all = await linksOfSite(request);
        const ext = [...all.keys()].filter((h) => /^https?:/.test(h) && !h.startsWith(C.BASE) && !FILE.test(h) && !/www\.daaji\.org|\/\/daaji\.org/.test(h));
        const st = await DJ.statuses(request, ext, 6);
        // 401 / 403 / 406 / 429 = the site refuses robots (HuffPost, The Guardian, YourStory, hfnlife): not judged, listed below
        const refused = ext.filter((h) => [401, 403, 406, 429].includes(st[h]));
        test.info().annotations.push({ type: 'refused', description: `${refused.length} links on sites that refuse automated requests (open in a browser): ${refused.map((h) => `${h} -> ${st[h]}`).join(' | ')}` });
        const bad = ext.filter((h) => st[h] !== 'bot' && !refused.includes(h) && (st[h] === 0 || st[h] >= 400)).map((h) => `${h} -> ${st[h] || 'no answer'} (on ${on(all.get(h))})`);
        test.info().annotations.push({ type: 'links', description: `${ext.length} external links checked, ${Object.values(st).filter((s) => s === 'bot').length} on sites that block robots (not judged)` });
        if (bad.length) test.info().annotations.push({ type: 'broken', description: bad.join(' | ') });
        const known = Object.keys(C.KNOWN_OUTDATED_LINKS);
        expect(bad.filter((b) => !known.some((k) => b.startsWith(k + ' '))), 'NEW external links that do not answer').toEqual([]);
        if (bad.length) {
            H.knownDefect(test, ...KD('DEF-DJ-LNK-1'));
            expect(bad, 'external links that do not answer').toEqual([]);
        }
    });

    test(T('DJ-LNK-003'), async ({ request }) => {
        test.setTimeout(1800000);
        const all = await linksOfSite(request);
        const files = [...all.keys()].filter((h) => FILE.test(h));
        const bad = [];
        for (const f of files) {
            const r = await request.get(f, { headers: { Range: 'bytes=0-2047' }, timeout: 60000, failOnStatusCode: false, maxRedirects: 8 }).catch(() => null);
            const type = r ? (r.headers()['content-type'] || '') : '';
            if (!r || r.status() >= 400) bad.push(`${f} -> ${r ? r.status() : 'no answer'} (on ${on(all.get(f))})`);
            else if (/\.pdf/i.test(f) && !/pdf|octet-stream/i.test(type)) bad.push(`${f} -> served as ${type} (on ${on(all.get(f))})`);
        }
        test.info().annotations.push({ type: 'files', description: `${files.length} files checked; not downloading: ${bad.join(' | ') || 'none'}` });
        const known = Object.keys(C.KNOWN_OUTDATED_LINKS);
        expect(bad.filter((b) => !known.some((k) => b.startsWith(k + ' '))), 'NEW files that do not download').toEqual([]);
        if (bad.length) {
            H.knownDefect(test, ...KD('DEF-DJ-LNK-1'));
            expect(bad, 'files that do not download').toEqual([]);
        }
    });

    test(T('DJ-LNK-004'), async ({ request }) => {
        const all = await linksOfSite(request);
        const prod = [...all.keys()].filter((h) => /^https?:\/\/(www\.)?daaji\.org/i.test(h));
        test.info().annotations.push({ type: 'links', description: prod.map((h) => `${h} (on ${on(all.get(h))})`).join(' | ') || 'none' });
        if (prod.length) H.knownDefect(test, ...KD('DEF-DJ-NAV-1'));
        expect(prod, 'links from staging to the production site').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
