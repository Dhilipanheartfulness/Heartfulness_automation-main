// HIS Kanha | 01 Header and footer. Links to other sites: new-tab URL only (tab closed, site not tested).
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { H } = X;
const { T, KD } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 01 Header and footer');
test.use({ actionTimeout: 15000 });

const navLink = (page, name) => page.locator('header a').filter({ visible: true }).filter({ hasText: new RegExp(`^\\s*${X.esc(name)}\\s*$`) }).first();
const footerLink = (page, name) => page.locator('footer a').filter({ hasText: new RegExp(`^\\s*${X.esc(name)}\\s*$`) }).first();
/** The visible header menu item drawn differently from the others (the active one). */
async function activeItem(page) {
    return page.locator('header a').filter({ visible: true }).evaluateAll((as, names) => {
        const items = as.filter((a) => names.includes(a.innerText.trim()));
        const style = (a) => { const s = getComputedStyle(a); return `${s.color}|${s.fontWeight}|${s.textDecorationLine}|${s.opacity}`; };
        const styles = items.map(style);
        const odd = items.filter((a, i) => styles.filter((x) => x === styles[i]).length === 1);
        return odd.length === 1 ? odd[0].innerText.trim() : (items.find((a) => a.getAttribute('aria-current')) || {}).innerText || null;
    }, C.NAV);
}

test.describe('Header', () => {
    test(T('HISK-HDR-001'), async ({ page }) => {
        await X.open(page, C.BASE, '/privacy');
        const wrong = [];
        for (const p of C.PAGES.filter((x) => C.NAV.includes(x.name))) {
            await navLink(page, p.name).click();
            await X.expectPage(page, C.BASE, p);
            const active = await activeItem(page);
            if (active !== p.name) wrong.push(`${p.name}: highlighted "${active}"`);
        }
        expect(wrong, 'active menu item').toEqual([]);
    });

    test(T('HISK-HDR-002'), async ({ page }) => {
        await X.open(page, C.BASE, '/faqs');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'Heartfulness International School' }) }).first().click();
        await X.expectPage(page, C.BASE, C.PAGES[0]);
    });

    test(T('HISK-HDR-003'), async ({ page }) => {
        test.setTimeout(180000);
        await X.open(page, C.BASE, '/');
        const failed = [];
        for (const [label, link, url] of [
            ['Careers', navLink(page, 'Careers'), C.EXT.careersHeader],
            ['Apply now', navLink(page, 'Apply now'), C.EXT.apply],
            ['360 tour', page.locator('header a[href*="turiya"]').first(), C.EXT.tour360]]) {
            await expect(link, `${label} opens a new tab`).toHaveAttribute('target', '_blank');
            try { await X.newTabUrl(page, link, url); } catch (e) { failed.push(`${label}: ${e.message.split('\n')[0]}`); }
        }
        expect(failed).toEqual([]);
        await expect(page).toHaveURL(new RegExp(`^${X.esc(C.BASE)}/?$`));
    });

    test(T('HISK-HDR-004'), async ({ page }) => {
        test.setTimeout(300000);
        await page.setViewportSize({ width: 390, height: 844 });
        const pages = C.PAGES.filter((x) => C.NAV.includes(x.name));
        const bad = await X.walkPhoneMenu(page, C.BASE, pages, [['Careers', C.EXT.careersHeader], ['Apply now', C.EXT.apply]], '/privacy');
        // the phone header also shows the 360 icon and the logo
        const tour = page.locator('header a[href*="turiya"]').filter({ visible: true }).first();
        try { await X.newTabUrl(page, tour, C.EXT.tour360); } catch (e) { bad.push(`360 icon: ${e.message.split('\n')[0]}`); }
        await page.locator('header a[href="/"]').filter({ visible: true }).filter({ has: page.getByRole('img', { name: 'Heartfulness International School' }) }).first().click();
        await X.expectPage(page, C.BASE, C.PAGES[0]);
        console.log(`   i phone header problems: ${JSON.stringify(bad)}`);
        expect(bad, 'phone header').toEqual([]);
    });
});

test.describe('Header from every page', () => {
    test(T('HISK-HDR-005'), async ({ page }) => {
        test.setTimeout(480000);
        const r = await X.headerFromEveryPage(page, C.BASE, C.PAGES, C.PAGES.filter((x) => C.NAV.includes(x.name)));
        console.log(`   i ${r.clicks} header clicks, problems: ${JSON.stringify(r.bad)}`);
        expect(r.bad).toEqual([]);
    });
});

test.describe('Footer', () => {
    test(T('HISK-FTR-001'), async ({ page }) => {
        await X.open(page, C.BASE, '/privacy');
        for (const p of C.PAGES.filter((x) => C.NAV.includes(x.name))) {
            await footerLink(page, p.name).scrollIntoViewIfNeeded();
            await footerLink(page, p.name).click();
            await expect(page).toHaveURL(new RegExp(`^${X.esc(C.BASE)}${p.path === '/' ? '/?' : X.esc(p.path)}$`), { timeout: 20000 });
            await expect(page, `${p.name} title`).toHaveTitle(p.title);
        }
    });

    test(T('HISK-FTR-002'), async ({ page }) => {
        await X.open(page, C.BASE, '/');
        const f = page.locator('footer');
        await expect(f.locator(`a[href="mailto:${C.CONTACT.email}"]`)).toHaveText(C.CONTACT.email);
        await expect(f.locator(`a[href="${C.CONTACT.tel}"]`)).toHaveText(C.CONTACT.phone);
        const addr = f.locator('a[href*="google.com/maps"]').first();
        await expect(addr).toContainText('Kanha Campus');
        await expect(f).toContainText(`Pincode - ${C.CONTACT.pincode}`);
        await H.verifyNewTab(page, addr, C.EXT.maps, { timeout: 45000 });
    });

    test(T('HISK-FTR-003'), async ({ page }) => {
        test.setTimeout(180000);
        await X.open(page, C.BASE, '/');
        const failed = [];
        for (const [name, url] of [['Instagram', C.EXT.instagram], ['YouTube', C.EXT.youtube], ['LinkedIn', C.EXT.linkedin]]) {
            const a = footerLink(page, name);
            await expect(a).toHaveAttribute('target', '_blank');
            try { await H.verifyNewTab(page, a, url, { timeout: 45000 }); } catch (e) { failed.push(`${name}: ${e.message.split('\n')[0]}`); }
        }
        expect(failed).toEqual([]);
    });

    test(T('HISK-FTR-004'), async ({ page }) => {
        await X.open(page, C.BASE, '/');
        const f = page.locator('footer');
        await expect(f).toContainText(`© ${new Date().getFullYear()} Heartfulness International School, Kanha Campus`);
        await footerLink(page, 'Privacy Policy').click();
        await expect(page).toHaveURL(/\/privacy$/);
        await expect(page.locator('h1')).toHaveText('Privacy Policy');
        const careers = footerLink(page, 'Careers');
        await expect(careers).toHaveAttribute('target', '_blank');
        const url = await H.verifyNewTab(page, careers, /careers|zohorecruit/, { timeout: 45000 });
        console.log(`   i footer Careers -> ${url}; header Careers -> ${await navLink(page, 'Careers').getAttribute('href')}`);
        H.knownDefect(test, ...KD('DEF-HISK-LINK-1'));
        expect(await careers.getAttribute('href'), 'footer Careers = header Careers').toBe(await navLink(page, 'Careers').getAttribute('href'));
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
