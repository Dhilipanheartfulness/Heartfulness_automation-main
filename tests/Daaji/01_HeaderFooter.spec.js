// Daaji.org | 01 Header & footer: logo, header menu, Wisdom / Publications hover menus, sticky header, every footer link,
// social icons / app badges / newsletter (new tab: URL checked, tab closed), legal links, e-mail.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 01 Header & footer');

const MAIN = C.PAGES.map((p) => p.path);

test.describe('Header', () => {
    test(T('DJ-HDR-001'), async ({ page }) => {
        test.setTimeout(300000);
        for (const p of MAIN) {
            await DJ.open(page, p);
            await expect(DJ.header(page).getByRole('link', { name: 'Heartfulness' }).first(), `${p}: logo`).toBeVisible();
            for (const [name] of C.NAV) await expect(DJ.headerLink(page, name), `${p}: ${name}`).toBeVisible();
            for (const name of Object.keys(C.MENUS)) await expect(DJ.menuButton(page, name), `${p}: ${name}`).toBeVisible();
        }
    });

    test(T('DJ-HDR-002'), async ({ page }) => {
        test.setTimeout(300000);
        for (const p of MAIN.filter((x) => x !== '/')) {
            await DJ.open(page, p);
            await DJ.clickTo(page, DJ.header(page).getByRole('link', { name: 'Heartfulness' }).first(), '/', { heading: /Daaji\s*–\s*the Global Guide of Heartfulness/, what: `logo on ${p}` });
        }
    });

    test(T('DJ-HDR-003'), async ({ page }) => {
        for (const [name, path, hd] of C.NAV) {
            await DJ.open(page, '/terms-of-use');
            await expect(DJ.headerLink(page, name)).not.toHaveAttribute('target', '_blank');
            await DJ.clickTo(page, DJ.headerLink(page, name), path, { heading: hd, what: `header ${name}` });
        }
    });

    for (const [menu, idShow, idClick] of [['Wisdom', 'DJ-HDR-004', 'DJ-HDR-005'], ['Publications', 'DJ-HDR-006', 'DJ-HDR-007']]) {
        test(T(idShow), async ({ page }) => {
            await DJ.open(page, '/about');
            const box = await DJ.openMenu(page, menu);
            for (const [name, path] of C.MENUS[menu]) {
                const l = box.getByRole('link', { name, exact: true });
                await expect(l, name).toBeVisible();
                expect(DJ.pathOf(await l.evaluate((a) => a.href)), `${name} link`).toBe(path);
            }
            await page.mouse.move(600, 850);
            await expect(box.getByRole('link', { name: C.MENUS[menu][0][0], exact: true }), 'menu hides when the mouse leaves').toBeHidden({ timeout: 10000 });
        });

        test(T(idClick), async ({ page }) => {
            for (const [name, path] of C.MENUS[menu]) {
                await DJ.open(page, '/about');
                const box = await DJ.openMenu(page, menu);
                await DJ.clickTo(page, box.getByRole('link', { name, exact: true }), path, { what: `${menu} > ${name}` });
            }
        });
    }

    test(T('DJ-HDR-008'), async ({ page }) => {
        await DJ.open(page, '/about');
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(800);
        const box = await DJ.header(page).boundingBox();
        expect(box && box.y, 'header at the top after scrolling').toBeLessThanOrEqual(1);
        await expect(DJ.headerLink(page, 'Contact')).toBeInViewport();
    });
});

test.describe('Footer', () => {
    test(T('DJ-FTR-001'), async ({ page }) => {
        test.setTimeout(300000);
        for (const p of MAIN) {
            await DJ.open(page, p);
            const f = DJ.footer(page);
            for (const h of ['Social', 'Quick Links', "From Daaji's Desk", 'Wisdom', 'Publications', 'Talk To US']) {
                await expect(f.getByRole('heading', { name: h, exact: true }), `${p}: footer "${h}"`).toBeAttached();
            }
            await expect(f.getByRole('link', { name: /Play Store/ }).first(), `${p}: Play Store badge`).toBeAttached();
            await expect(f.getByRole('link', { name: /App Store/ }).first(), `${p}: App Store badge`).toBeAttached();
        }
    });

    const IDS = { 'Quick Links': 'DJ-FTR-002', "From Daaji's Desk": 'DJ-FTR-003', Wisdom: 'DJ-FTR-004', Publications: 'DJ-FTR-005', Legal: 'DJ-FTR-006' };
    for (const [col, list] of Object.entries(C.FOOTER)) {
        test(T(IDS[col]), async ({ page }) => {
            for (const [name, path] of list) {
                await DJ.open(page, '/gallery');
                const col = DJ.footer(page);
                // footer columns repeat a few names (Wisdom, Publications): take the link with this exact target
                const link = col.locator(`a[href="${path}"]`).filter({ hasText: new RegExp(`^\\s*${DJ.esc(name)}\\s*$`, 'i') }).first();
                await expect(link, `footer ${name}`).toBeAttached();
                await DJ.clickTo(page, link, path, { what: `footer ${name}` });
            }
        });
    }

    test(T('DJ-FTR-007'), async ({ page }) => {
        for (const [name, re] of C.SOCIAL) {
            await DJ.open(page, '/gallery');
            await DJ.newTab(page, DJ.footerLink(page, name), re);
        }
    });

    test(T('DJ-FTR-008'), async ({ page }) => {
        for (const [name, re] of C.FOOTER_NEW_TAB.filter(([n]) => /Store/.test(n))) {
            await DJ.open(page, '/gallery');
            await DJ.newTab(page, DJ.footer(page).getByRole('link', { name: new RegExp(name) }).first(), re);
        }
    });

    test(T('DJ-FTR-009'), async ({ page }) => {
        await DJ.open(page, '/gallery');
        await DJ.newTab(page, DJ.footerLink(page, 'Newsletter'), /awsstaging\.heartfulness\.org\/subscriptions/);
    });

    test(T('DJ-FTR-010'), async ({ page }) => {
        await DJ.open(page, '/gallery');
        const link = DJ.footerLink(page, 'Heartificial Intelligence');
        const href = await link.evaluate((a) => a.href);
        test.info().annotations.push({ type: 'link', description: `footer Heartificial Intelligence -> ${href} (target ${await link.getAttribute('target')})` });
        if (!href.startsWith(C.BASE)) H.knownDefect(test, ...KD('DEF-DJ-NAV-1'));
        expect(href, 'footer link stays on this site').toMatch(DJ.urlFor('/heartificial-intelligence'));
        await DJ.clickTo(page, link, '/heartificial-intelligence', { heading: /^Heartificial Intelligence$/ });
    });

    test(T('DJ-FTR-011'), async ({ page, request }) => {
        await DJ.open(page, '/gallery');
        const link = DJ.footerLink(page, 'New Book Release');
        const href = await link.evaluate((a) => a.href);
        expect(href).toMatch(/heartfulness\.org\/books/);
        const status = await H.linkStatus(request, href);
        expect(status, `${href} answers`).toBeLessThan(400);
        if ((await link.getAttribute('target')) === '_blank') await DJ.newTab(page, link, /heartfulness\.org\/books/);
        else {
            await link.click();
            await expect(page).toHaveURL(/heartfulness\.org\/(publications\/)?books/, { timeout: 45000 });
        }
    });

    test(T('DJ-FTR-012'), async ({ page }) => {
        await DJ.open(page, '/gallery');
        await expect(DJ.footerLink(page, 'daaji@heartfulness.org')).toHaveAttribute('href', 'mailto:daaji@heartfulness.org');
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
