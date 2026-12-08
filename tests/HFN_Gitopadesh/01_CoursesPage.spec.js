// HFN Gitopadesh | 01 Courses page - course cards, Register Now (new tab), Vidyārthi Plus, header / footer redirections.
// The "Gitopadesh Summit" banner button is NEVER clicked (agreed with the tester) - only its link is checked.
const { expect } = require('@playwright/test');
const G = require('./gito');
const { H, BK, C, T } = G;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Gitopadesh | 01 Courses page');
test.use({ actionTimeout: 15000 });

const openCourses = async (page) => {
    const res = await H.gotoWithRetry(page, C.COURSES_PAGE);
    await page.getByRole('heading', { name: 'Individual Courses' }).waitFor({ timeout: 60000 });
    return res;
};
const register = (page, c) => page.locator(`a[href="${c.path}"]`).filter({ hasText: /Register Now/i }).first();

test.describe('Courses page', () => {
    test.beforeEach(async ({ page }) => { await openCourses(page); });

    test(T('GITO-CRS-001'), async ({ page }) => {
        const res = await openCourses(page);
        expect(res.status()).toBe(200);
        expect(await page.title()).toMatch(/GITOPADESH COURSES/i);
        for (const name of ['Viśva-sākṣī', 'Sthitaprajña', 'Prajña', 'Vidyārthi', 'Vidyārthi Plus']) {
            const h = page.getByRole('heading', { name, exact: true });
            await expect(h, `course card ${name}`).toBeVisible();
            // every card has a description under its heading
            const card = h.locator('xpath=ancestor::*[.//a[contains(@class,"reg-btn")]][1]');
            expect((await card.innerText()).replace(/\s+/g, ' ').length, `${name} description`).toBeGreaterThan(name.length + 60);
        }
        await G.expectImages(page, test);
    });

    C.COURSES.forEach((c, i) => test(T(`GITO-CRS-00${i + 2}`), async ({ page }) => {
        const link = register(page, c);
        await expect(link).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, link, H.urlRe(c.url), {
            inspect: async (tab) => {
                await expect(tab.locator('#gitopdesh-form')).toBeVisible({ timeout: 60000 });
                await expect(tab.locator('#submit_gita')).toBeVisible();
            },
        });
        expect(page.url(), 'the courses page stays open').toMatch(/gitopadesh-courses/);
    }));

    test(T('GITO-CRS-006'), async ({ page }) => {
        const card = page.getByRole('heading', { name: 'Vidyārthi Plus', exact: true }).locator('xpath=ancestor::*[.//a[contains(@class,"reg-btn")]][1]');
        const btn = card.locator('a.reg-btn');
        await expect(btn).toHaveText(/Out of Stock/i);
        await expect(btn).not.toHaveAttribute('href', /./);
        await expect(btn).toHaveClass(/disabled/);
        await expect(card.getByRole('link', { name: /Register Now/i })).toHaveCount(0);
    });

    test(T('GITO-CRS-007'), async ({ page }) => {
        const btn = page.getByRole('link', { name: 'Our Courses' }).first();
        await expect(btn).toHaveAttribute('href', '#know-more');
        await btn.click(); // smooth scroll by script (the address keeps no #know-more)
        await expect.poll(() => page.locator('#know-more').evaluate((e) => Math.round(e.getBoundingClientRect().top)), { message: 'courses section scrolled to the top', timeout: 10000 })
            .toBeLessThan(120);
        await expect(page.getByRole('heading', { name: 'Individual Courses' })).toBeInViewport({ timeout: 10000 });
    });

    test(T('GITO-CRS-008'), async ({ page, request }) => {
        // NOT clicked - agreed with the tester
        const summit = page.getByRole('link', { name: /Gitopadesh Summit/i }).first();
        await expect(summit).toBeVisible();
        await expect(summit).toHaveAttribute('href', /\/education\/gitopadesh-summit\/?$/);
        await expect(summit).toHaveAttribute('target', '_blank');
        expect(await BK.failingUrls(request, [await summit.getAttribute('href')])).toEqual([]);
    });

    test(T('GITO-CRS-009'), async ({ page }) => {
        const line = page.getByText(/For questions and clarifications/i).first().locator('xpath=ancestor::*[self::p or self::div][1]');
        await expect(line).toContainText('+91 9840294781');
        await expect(line).toContainText('+91 9704463483');
        await expect(page.getByRole('link', { name: 'gitopadesh@heartfulness.org' })).toHaveAttribute('href', 'mailto:gitopadesh@heartfulness.org');
    });

    test(T('GITO-CRS-010'), async ({ page }) => {
        await page.locator('header a[href$="/education/"]').filter({ visible: true }).first().click();
        await expect(page).toHaveURL(H.urlRe(C.u('/education/')));
        await expect(page).not.toHaveURL(/gitopadesh-courses/);
    });
});

test.describe('Header and footer', () => {
    test.beforeEach(async ({ page }) => { await openCourses(page); });

    const SAME_TAB = [['GITO-HDR-001', 'Education', '/education/training-and-curriculum/'], ['GITO-HDR-002', 'Fellowship', '/education/fellowship/'], ['GITO-HDR-003', 'Essay Event', '/education/essay-event/']];
    for (const [id, name, path] of SAME_TAB) {
        test(T(id), async ({ page }) => {
            const link = page.locator('header').getByRole('link', { name, exact: true }).filter({ visible: true }).first();
            await expect(link).not.toHaveAttribute('target', '_blank');
            const [res] = await Promise.all([page.waitForNavigation({ timeout: 60000 }), link.click()]);
            await expect(page).toHaveURL(H.urlRe(C.u(path)));
            expect(res && res.status(), `${path} status`).toBeLessThan(400);
            await page.goBack();
            await expect(page).toHaveURL(/gitopadesh-courses/);
        });
    }

    test(T('GITO-HDR-004'), async ({ page }) => {
        const link = page.locator('header').getByRole('link', { name: 'Heartfulness Research Centre' }).filter({ visible: true }).first();
        await H.verifyNewTab(page, link, H.urlRe(C.u('/education/heartfulness-research-centre/')));
    });

    test(T('GITO-HDR-005'), async ({ page, request }) => {
        const yoga = page.locator('header').getByRole('link', { name: 'Yoga', exact: true }).first();
        const donate = page.locator('header').getByRole('link', { name: 'Donate', exact: true }).first();
        await expect(yoga).toHaveAttribute('href', /^https:\/\/heartfulness\.org\/yoga\/?$/);
        await expect(donate).toHaveAttribute('href', /^https:\/\/donations\.heartfulness\.org\/help\/?$/);
        expect(await BK.failingUrls(request, [await yoga.getAttribute('href'), await donate.getAttribute('href')])).toEqual([]);
    });

    // Footer: REAL clicks. New tabs are checked for their address and closed (verifyNewTab); Terms / Privacy open in the same tab.
    for (const f of C.FOOTER) {
        test(T(f.id), async ({ page }) => {
            await H.dismissOverlays(page); // the cookie bar covers the bottom of the footer
            const bad = [];
            for (const [name, re] of f.links) {
                // a 0x0 icon link is not found by role (accessibility tree) - the social icons are found by their title
                const link = f.social
                    ? page.locator(`footer .soc-ico a[title="${name}"]`).first()
                    : page.locator('footer').getByRole('link', { name, exact: true }).first();
                await link.scrollIntoViewIfNeeded().catch(() => {});
                if (f.sameTab) {
                    await expect(link, `${name}: same tab`).not.toHaveAttribute('target', '_blank');
                    await link.click();
                    await expect(page, name).toHaveURL(re, { timeout: 60000 });
                    await page.goBack();
                    await expect(page).toHaveURL(/gitopadesh-courses/);
                    continue;
                }
                await expect(link, `${name}: opens in a new tab`).toHaveAttribute('target', '_blank');
                // social icons are drawn by an icon font on a 0x0 link: the user clicks the drawn icon -> activate the link itself
                const clickable = f.social
                    ? { click: () => link.evaluate((e) => e.click()), evaluate: (fn) => link.evaluate(fn) }
                    : link;
                if (f.social) await expect(link.locator('xpath=ancestor::div[contains(@class,"soc-ico")]'), `${name}: icon row shown`).toBeVisible();
                await H.verifyNewTab(page, clickable, re, { timeout: 45000 }).catch((e) => bad.push(`${name}: ${e.message.replace(/\s+/g, ' ').slice(0, 160)}`));
            }
            expect(bad, 'footer links that did not open the expected page').toEqual([]);
            expect(page.url(), 'the courses page stays open').toMatch(/gitopadesh-courses/);
        });
    }
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
