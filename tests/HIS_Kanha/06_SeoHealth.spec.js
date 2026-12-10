// HIS Kanha | 06 Privacy policy, SEO, health, 404 and phone layout.
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { H } = X;
const { T, KD } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 06 Privacy, SEO and health');
test.use({ actionTimeout: 15000 });

test.describe('Privacy and SEO', () => {
    test(T('HISK-PRV-001'), async ({ page }) => {
        await X.open(page, C.BASE, '/privacy');
        await expect(page.locator('h1')).toHaveText('Privacy Policy');
        for (const h of ['Introduction', 'Aim', 'Scope', 'Information We Collect', 'How We Use Information', 'Sharing of Information', 'Cookies and Tracking Technologies',
            'Data Security', 'Data Retention', 'Your Rights and Choices', 'Third-Party Sites', 'Children’s Privacy', 'Changes to This Policy']) {
            await expect(page.getByRole('heading', { name: h, exact: true }), h).toBeVisible();
        }
        await expect(page.locator(`a[href="mailto:${C.CONTACT.email}"]`).filter({ hasNot: page.locator('footer') }).first()).toBeVisible();
    });

    test(T('HISK-SEO-001'), async ({ page }) => {
        const meta = [];
        for (const p of C.PAGES) { await X.open(page, C.BASE, p.path); meta.push({ path: p.path, ...(await X.seo(page)) }); }
        meta.forEach((m) => console.log(`   i ${m.path}: "${m.title}" | ${m.desc.slice(0, 60)}`));
        expect(meta.filter((m) => !m.title || !m.desc).map((m) => m.path), 'pages without title / description').toEqual([]);
        const issues = [];
        H.knownDefect(test, ...KD('DEF-HISK-SEO-2'));
        expect(meta.filter((m) => /^["'“]/.test(m.title)).map((m) => `${m.path}: ${m.title}`), 'titles starting with a quote').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HISK-SEO-3'));
        const dup = meta.filter((m, i) => meta.findIndex((x) => x.title === m.title) !== i).map((m) => m.path);
        expect(dup, 'pages repeating another page\'s title').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HISK-SEO-4'));
        expect(meta.filter((m) => /IGCSE|A Levels/i.test(m.title)).map((m) => `${m.path}: ${m.title}`), 'titles naming grades the school does not run').toEqual(issues);
    });

    test(T('HISK-SEO-002'), async ({ page }) => {
        const counts = [];
        for (const p of C.PAGES) { await X.open(page, C.BASE, p.path); counts.push(`${p.path}=${(await X.seo(page)).h1.length}`); }
        console.log(`   i H1 per page: ${counts.join(', ')}`);
        H.knownDefect(test, ...KD('DEF-HISK-SEO-1'));
        expect(counts.filter((c) => !c.endsWith('=1')), 'pages without exactly one H1').toEqual([]);
    });

    test(T('HISK-SEO-003'), async ({ page }) => {
        await X.open(page, C.BASE, '/');
        const r = { robots: await X.status(page, C.u('/robots.txt')), sitemap: await X.status(page, C.u('/sitemap.xml')), canonical: (await X.seo(page)).canonical };
        console.log(`   i ${JSON.stringify(r)}`);
        expect((await X.seo(page)).viewport, 'viewport meta').toBe(true);
        H.knownDefect(test, ...KD('DEF-HISK-SEO-5'));
        expect([r.robots, r.sitemap], 'robots.txt / sitemap.xml').toEqual([200, 200]);
        expect(r.canonical, 'canonical link').toBeTruthy();
    });
});

test.describe('Health and phone', () => {
    test(T('HISK-HLT-001'), async ({ page }) => {
        test.setTimeout(240000);
        const errs = X.trackOwnErrors(page, C.HOST);
        const js = [];
        page.on('pageerror', (e) => js.push(`${new URL(page.url()).pathname}: ${e.message.split('\n')[0].slice(0, 90)}`));
        const img = [];
        for (const p of C.PAGES) {
            await X.open(page, C.BASE, p.path);
            await X.scrollAll(page);
            const r = await X.imageReport(page);
            r.broken.forEach((b) => img.push(`${p.path}: broken ${b}`));
            r.noAlt.forEach((b) => img.push(`${p.path}: no alt ${b}`));
        }
        console.log(`   i failed requests ${JSON.stringify([...new Set(errs)])}; page errors ${JSON.stringify([...new Set(js)])}; images ${JSON.stringify(img)}`);
        expect([...new Set(errs)], `failed requests to ${C.HOST}`).toEqual([]);
        expect(img, 'image problems').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HISK-JS-1'));
        expect([...new Set(js)], 'JavaScript errors').toEqual([]);
    });

    test(T('HISK-HLT-002'), async ({ page }) => {
        const res = await X.open(page, C.BASE, '/no-such-page-qa');
        const text = await page.locator('body').innerText();
        console.log(`   i status ${res && res.status()}; text "${text.replace(/\s+/g, ' ').slice(0, 100)}"`);
        expect(res && res.status(), 'HTTP status').toBe(404);
        H.knownDefect(test, ...KD('DEF-HISK-404-1'));
        expect(text, 'a "not found" message').toMatch(/not found|404|doesn.t exist|does not exist/i);
        expect(text, 'not the home page content').not.toContain('Our Motto');
    });

    test(T('HISK-MOB-001'), async ({ page }) => {
        test.setTimeout(180000);
        await page.setViewportSize({ width: 390, height: 844 });
        const wide = [];
        for (const p of C.PAGES) {
            await X.open(page, C.BASE, p.path);
            await X.scrollAll(page);
            const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            if (over > 1) wide.push(`${p.path}: ${over}px too wide`);
        }
        expect(wide, 'pages wider than the phone').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
