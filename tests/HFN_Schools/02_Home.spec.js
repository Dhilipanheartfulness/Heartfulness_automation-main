// HFN Schools (HIS) | 02 Home - admission pop-up, banner, What's new cards, programs, Know More, contact, carousel
const { expect } = require('@playwright/test');
const S = require('./his');
const { H, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Schools | 02 Home');
test.use({ actionTimeout: 15000 });

/** The What's-new (calendar) cards: links whose text starts with "DD Mon". */
const calendarCards = (page) => page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => /^\s*\d{1,2}\s+[A-Z][a-z]{2}\b/.test(a.innerText || ''))
    .map((a) => ({ text: a.innerText.replace(/\s+/g, ' ').trim(), raw: a.getAttribute('href'), url: a.href, target: a.target, heading: (a.querySelector('h4,h3') || {}).innerText || '' })));

test.describe('Home', () => {
    test.beforeEach(async ({ page }) => { await S.openHIS(page); });

    test(T('HIS-HOME-001'), async ({ page }) => {
        const res = await S.openHIS(page);
        expect(res.status()).toBe(200);
        await expect(page).toHaveTitle('Heartfulness International School');
    });

    test(T('HIS-HOME-002'), async ({ page }) => {
        await S.openHIS(page, '/', { keepPopup: true });
        const dlg = page.locator('.p-dialog').filter({ visible: true }).first();
        await expect(dlg).toBeVisible({ timeout: 20000 });
        await expect(dlg).toContainText(/apply now/i);
        await expect(dlg.locator('a').first()).toHaveAttribute('href', /\/admission-details\/?$/);
    });

    test(T('HIS-HOME-003'), async ({ page }) => {
        await S.openHIS(page, '/', { keepPopup: true });
        const dlg = page.locator('.p-dialog').filter({ visible: true }).first();
        await expect(dlg).toBeVisible({ timeout: 20000 });
        await dlg.locator('.p-dialog-header-close').click();
        await expect(page.locator('.p-dialog').filter({ visible: true })).toHaveCount(0);
        await page.waitForTimeout(1500);
        await expect(page.locator('.p-dialog').filter({ visible: true }), 'pop-up stays closed').toHaveCount(0);
    });

    test(T('HIS-HOME-004'), async ({ page }) => {
        for (const t of ['Heartfulness International School', /Nurture children to become balanced/, 'A School of Inquiring Minds and Open Hearts']) {
            await expect(page.getByText(t).filter({ visible: true }).first()).toBeVisible();
        }
    });

    test(T('HIS-HOME-005'), async ({ page, request }) => {
        H.knownDefect(test, ...KD('DEF-HIS-HOME-1'));
        const cards = await calendarCards(page);
        expect(cards.length).toBeGreaterThan(0);
        const placeholders = cards.filter((c) => !c.raw || /^(null|#|undefined)?$/.test(c.raw.trim())).map((c) => `"${c.heading || c.text.slice(0, 40)}" -> "${c.raw}"`);
        expect(placeholders, 'cards without a real link').toEqual([]);
        expect(await S.failingUrls(request, cards.map((c) => c.url))).toEqual([]);
    });

    test(T('HIS-HOME-006'), async ({ page }) => {
        const cards = await calendarCards(page);
        expect(cards.length).toBeGreaterThanOrEqual(3);
        expect(cards.filter((c) => !c.heading.trim()).map((c) => c.text)).toEqual([]);
    });

    test(T('HIS-HOME-007'), async ({ page }) => {
        const texts = {};
        for (const p of ['Brighter Minds', 'Active Farming', 'Gitopadesh Curriculum', 'Values Education']) {
            const tab = page.getByRole('button', { name: new RegExp('^' + H.esc(p)) }).first();
            await H.scrollTo(tab);
            await tab.click();
            // the program panel names the selected program
            await expect(page.getByText(new RegExp(H.esc(p.split(' ')[0]), 'i')).filter({ visible: true }).nth(1)).toBeVisible();
            texts[p] = await page.evaluate((name) => {
                const el = [...document.querySelectorAll('p, div')].filter((e) => e.children.length < 6 && e.getBoundingClientRect().height > 0 && (e.innerText || '').length > 80
                    && new RegExp(name.split(' ')[0], 'i').test(e.innerText)).pop();
                return el ? el.innerText.slice(0, 200) : '';
            }, p);
        }
        const distinct = new Set(Object.values(texts).filter(Boolean));
        expect(distinct.size, `program texts: ${JSON.stringify(texts)}`).toBe(4);
    });

    test(T('HIS-HOME-008'), async ({ page }) => {
        for (const path of ['/classrooms/', '/labs/']) {
            await S.openHIS(page);
            const km = page.locator(`a[href="${path}"]`).filter({ hasText: /Know More/i }).filter({ visible: true }).first();
            await H.scrollTo(km);
            await km.click();
            await expect(page).toHaveURL(S.u(path));
        }
    });

    test(T('HIS-HOME-009'), async ({ page }) => {
        for (const m of ['frontoffice', 'admissions', 'principal', 'school.admin']) {
            await expect(page.getByRole('link', { name: `${m}@kan.his.edu.in` })).toHaveAttribute('href', `mailto:${m}@kan.his.edu.in`);
        }
        const tels = await page.evaluate(() => [...document.querySelectorAll('a[href^="tel:"]')].map((a) => [a.innerText.replace(/\D/g, ''), a.getAttribute('href').replace(/\D/g, '')]));
        expect(tels.length).toBeGreaterThanOrEqual(3);
        expect(tels.filter(([t, h]) => t !== h), 'tel: number differs from the number shown').toEqual([]);
    });

    test(T('HIS-HOME-010'), async ({ page }) => {
        const dot2 = page.getByRole('button', { name: 'Go to slide 2' }).filter({ visible: true }).first();
        await H.scrollTo(dot2);
        const start = await S.carouselPosition(dot2);
        await dot2.evaluate((e) => e.click());
        await expect.poll(() => S.carouselPosition(dot2), { message: 'carousel moves' }).not.toBe(start);
    });

    test(T('HIS-HOME-011'), async ({ page }) => {
        await S.openHIS(page, '/', { keepPopup: true });
        const dlg = page.locator('.p-dialog').filter({ visible: true }).first();
        await expect(dlg).toBeVisible({ timeout: 20000 });
        const apply = dlg.locator('a').filter({ hasText: /^\s*Click here to apply now\s*$/i }).first();
        await expect(apply).toHaveAttribute('target', '_blank');
        await H.verifyNewTab(page, apply, /\/admission-details\/?$/);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
