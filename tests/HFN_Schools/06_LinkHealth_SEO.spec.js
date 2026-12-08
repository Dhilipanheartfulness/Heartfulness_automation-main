// HFN Schools (HIS) | 06 Link health + SEO - every page: links respond, no placeholder links, title / one H1 / canonical
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 06 Link health and SEO');
test.use({ actionTimeout: 15000 });

const PH_KNOWN = { HOME: 'DEF-HIS-HOME-1', KAN: 'DEF-HIS-KAN-1', WWU: 'DEF-HIS-WWU-2' };
const SEO_KNOWN = (code) => (['ADM', 'AGE', 'HOS', 'FOD'].includes(code) ? 'DEF-HIS-SEO-1' : code === 'MDD' ? 'DEF-HIS-SEO-3' : code === 'HOME' ? 'DEF-HIS-SEO-4' : 'DEF-HIS-SEO-2');

for (const p of S.PAGES) {
    test.describe(p.path, () => {
        test.beforeEach(async ({ page }) => { await S.openHIS(page, p.path); await S.loadAll(page); });

        test(T(`HIS-LNK-${p.code}`), async ({ page, request }) => {
            test.setTimeout(240000);
            const urls = (await S.allLinks(page)).map((l) => l.url.trim().split('#')[0]).filter((x) => /^https?:/.test(x) && !/\/null$/.test(x));
            const bad = await S.failingUrls(request, urls);
            expect(bad.map((x) => `${x.status} ${x.url}`)).toEqual([]);
        });

        test(T(`HIS-PH-${p.code}`), async ({ page }) => {
            if (PH_KNOWN[p.code]) H.knownDefect(test, ...KD(PH_KNOWN[p.code]));
            // header menu toggles (ABOUT US, ADMISSIONS ...) are href="#" by design - not counted
            // a link with NO href (a content card that goes nowhere) counts too, when it has text
            const ph = (await S.allLinks(page)).filter((l) => !l.header && (l.href === null ? !!l.text : /^\s*(#|null|undefined)?\s*$/.test(l.href)) && !/^(ABOUT US|ADMISSIONS|ACADEMICS|INFRASTRUCTURE|MANDATORY DISCLOSURES|CAREER)$/i.test(l.text));
            expect(ph.map((l) => `"${(l.text || '(no text)').slice(0, 50)}" -> "${l.href}"`)).toEqual([]);
        });

        test(T(`HIS-SEO-${p.code}`), async ({ page }) => {
            H.knownDefect(test, ...KD(SEO_KNOWN(p.code)));
            expect((await page.title()).trim(), 'title').not.toBe('');
            const h1 = await page.locator('h1').count();
            expect(h1, 'number of H1').toBe(1);
            const canonical = await page.locator('link[rel="canonical"]').first().getAttribute('href').catch(() => null);
            if (canonical) expect(canonical, 'canonical on this site').toBe(p.url);
        });
    });
}

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
