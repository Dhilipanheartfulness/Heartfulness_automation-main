// HFN Schools (HIS) | 01 Header - logo, CBSE line, Contact Us, social icons, the 7 menus and every menu item
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 01 Header');
test.use({ actionTimeout: 15000 });

const TOP = ['ABOUT US', 'ADMISSIONS', 'ACADEMICS', 'INFRASTRUCTURE', 'GALLERY', 'MANDATORY DISCLOSURES', 'CAREER'];
const PDF_ITEMS = ['Managing Committee', 'NOC', 'State Approval', 'Trust Certificate', 'Building Safety Certificate', 'Fire Safety Certificate', 'Sanitary Certificate',
    'Land Certificate', 'Self Certificate', 'CBSE Disclosure Annexure- IX', 'CBSE Affiliation Letter', 'POSH/POCSO/PTA', 'Text Books List with Declaration', 'Annual Report'];

test.describe('Header', () => {
    test.beforeEach(async ({ page }) => { await S.openHIS(page); });

    test(T('HIS-HDR-001'), async ({ page }) => {
        await expect(page.getByText(/CBSE Affiliation Number\s*–\s*3630424/).first()).toBeVisible();
        await expect(page.locator('#header_wrapper img, header img').filter({ visible: true }).first()).toBeVisible();
        await expect(page.getByRole('link', { name: /^Contact Us$/i }).filter({ visible: true }).first()).toBeVisible();
        for (const m of TOP) await expect(page.locator('#header_wrapper a, header a').filter({ hasText: new RegExp('^\\s*' + H.esc(m) + '\\s*$', 'i') }).filter({ visible: true }).first(), m).toBeVisible();
        const social = (await S.allLinks(page)).filter((l) => l.header || !l.footer).map((l) => l.url).join(' ');
        for (const s of [/facebook\.com/, /instagram\.com/, /twitter\.com|x\.com/, /linkedin\.com/]) expect(social, `header ${s}`).toMatch(s);
    });

    test(T('HIS-HDR-002'), async ({ page }) => {
        await S.openHIS(page, '/labs/');
        await page.locator('#header_wrapper a[href="/"], header a[href="/"]').filter({ visible: true }).first().click();
        await expect(page).toHaveURL(S.u('/'), { timeout: 30000 });
    });

    test(T('HIS-HDR-003'), async ({ page }) => {
        await page.getByRole('link', { name: /^Contact Us$/i }).filter({ visible: true }).first().click();
        await expect(page).toHaveURL(/#contact_us$/);
        await expect(page.getByRole('link', { name: 'admissions@kan.his.edu.in' })).toBeInViewport({ timeout: 15000 });
    });

    test(T('HIS-HDR-004'), async ({ page }) => {
        const links = await page.evaluate(() => [...document.querySelectorAll('#header_wrapper a, header a')].map((a) => ({ raw: a.getAttribute('href') || '', target: a.target })));
        const expected = [/facebook\.com\/hiskanha/, /instagram\.com\/his_cbsekanha/, /twitter\.com\/hfnlearning/, /linkedin\.com\/company\/heartfulness-international-school/];
        for (const re of expected) {
            const l = links.find((x) => re.test(x.raw));
            expect(l, String(re)).toBeTruthy();
            expect(l.target, `${re} opens in a new tab`).toBe('_blank');
        }
    });

    for (const [menu, items] of Object.entries(S.MENUS)) {
        const ids = Object.entries(S.cases).filter(([, c]) => c.feature === `${menu} menu`).map(([id]) => id);
        test(T(ids[0]), async ({ page }) => {
            await S.menuItem(page, menu, items[0][0]);
            for (const [item] of items) await expect(S.subItem(page, item), item).toBeVisible();
            // every item the live menu shows must be covered by a scenario: a NEW menu item fails here by name
            const known = [...items.map(([i]) => i), ...(menu === 'MANDATORY DISCLOSURES' ? PDF_ITEMS : [])].map((i) => i.toLowerCase());
            const live = (await page.locator('.p-submenu-list a').filter({ visible: true }).allInnerTexts()).map((t) => t.trim()).filter(Boolean);
            expect(live.filter((t) => !known.includes(t.toLowerCase())), `${menu}: menu items not covered by the suite`).toEqual([]);
        });
        items.forEach(([item, target], i) => {
            test(T(ids[i + 1]), async ({ page, request }) => {
                const link = await S.menuItem(page, menu, item);
                if (target.startsWith('/')) {
                    await link.click();
                    await expect(page).toHaveURL(S.u(target), { timeout: 45000 });
                    await expect(page.locator('h1, h2, table').filter({ visible: true }).first()).toBeVisible();
                } else if (target === 'pdf') {
                    // real click on the menu item -> new tab with the PDF (+ the file is a real PDF)
                    await S.clickOpensPdf(page, request, link, `${menu} > ${item}`, { reopen: () => S.menuItem(page, menu, item) });
                } else {
                    await expect(link).toHaveAttribute('target', '_blank');
                    expect(await link.getAttribute('href')).toMatch(/myclassboard\.com\/OnlineApplicationForm/);
                    await H.verifyNewTab(page, link, /myclassboard\.com/);
                }
            });
        });
    }

    test(T(`HIS-HDR-${String(S.MDD_PDFS).padStart(3, '0')}`), async ({ page, request }) => {
        test.setTimeout(480000);
        const open = () => S.menuItem(page, 'MANDATORY DISCLOSURES', 'Mandatory Disclosure Details');
        await open();
        // the PDF items the live menu shows right now (new-tab links) - a newly added PDF is clicked too
        const live = await page.locator('.p-submenu-list a[target="_blank"]').filter({ visible: true }).allInnerTexts();
        const items = [...new Set([...PDF_ITEMS, ...live.map((t) => t.trim()).filter(Boolean)])];
        const bad = [];
        for (const item of items) {
            const link = S.subItem(page, item);
            try {
                await open();
                if (!(await link.count())) { bad.push(`${item}: missing from the menu`); continue; }
                await S.clickOpensPdf(page, request, link, item, { reopen: open });
            } catch (e) { bad.push(`${item}: ${e.message.split('\n')[0]}`); }
        }
        test.info().annotations.push({ type: 'note', description: `clicked ${items.length} MANDATORY DISCLOSURES PDF items` });
        expect(bad).toEqual([]);
    });

    test(T(`HIS-HDR-${String(S.MDD_PDFS + 1).padStart(3, '0')}`), async ({ page }) => {
        await page.locator('#header_wrapper a, header a').filter({ hasText: /^\s*GALLERY\s*$/i }).filter({ visible: true }).first().click();
        await expect(page).toHaveURL(S.u('/gallery/'));
        await expect(page.getByRole('heading', { name: 'PHOTO GALLERY' })).toBeVisible();
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
