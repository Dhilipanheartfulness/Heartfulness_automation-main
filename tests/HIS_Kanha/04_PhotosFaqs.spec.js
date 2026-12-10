// HIS Kanha | 04 Photographs gallery and FAQs.
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { H } = X;
const { T, KD } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 04 Photographs and FAQs');
test.use({ actionTimeout: 15000 });

const q = (page, text) => page.getByRole('button', { name: text, exact: true });

test.describe('Photographs and FAQs', () => {
    test(T('HISK-PHO-001'), async ({ page }) => {
        test.setTimeout(150000);
        await X.open(page, C.BASE, '/photographs');
        await expect(page.getByRole('heading', { name: 'The Spirit of HIS - Photographs' })).toBeVisible();
        const photos = () => page.locator('img').evaluateAll((l) => l.filter((i) => !i.closest('header, footer')).length);
        const before = await photos();
        await X.scrollAll(page);
        const more = page.getByText('View More', { exact: true }).filter({ visible: true }).first();
        await expect(more).toBeVisible();
        await more.scrollIntoViewIfNeeded();
        await more.click();
        await expect.poll(photos, { message: 'View More adds photographs', timeout: 15000 }).toBeGreaterThan(before);
        const after = await photos();
        await expect(page.getByText('View More', { exact: true }).filter({ visible: true }), 'View More hidden when all photos are shown').toHaveCount(0, { timeout: 10000 });
        await X.scrollAll(page);
        // lazy images: bring each into view and wait for it
        const imgs = page.locator('img').filter({ visible: true });
        for (let i = 0; i < await imgs.count(); i++) await imgs.nth(i).scrollIntoViewIfNeeded().catch(() => {});
        await page.waitForTimeout(1500);
        const r = await X.imageReport(page);
        console.log(`   i photographs: ${before} -> ${after} after View More; broken ${r.broken.length}`);
        expect(r.broken, 'photographs not loaded').toEqual([]);
    });

    test(T('HISK-FAQ-001'), async ({ page }) => {
        await X.open(page, C.BASE, '/faqs');
        await expect(page.getByRole('heading', { name: 'FAQs', exact: true })).toBeVisible();
        const all = await page.getByRole('button').filter({ hasText: /\?$/ }).allInnerTexts();
        console.log(`   i questions: ${JSON.stringify(all)}`);
        const got = all.map((x) => x.trim().replace(/[‘’]/g, "'"));
        expect({ missing: C.FAQS.filter((f) => !got.includes(f)), extra: got.filter((f) => !C.FAQS.includes(f)) }, 'FAQ questions').toEqual({ missing: [], extra: [] });
        const bad = [];
        for (const text of C.FAQS) {
            const box = q(page, text).locator('xpath=..');
            const len = () => box.evaluate((e) => e.innerText.trim().length);
            // the first question is open when the page loads: a click toggles the answer, a second click restores the start state
            const start = await len();
            const qLen = text.length;
            const wasOpen = start > qLen + 30;
            await q(page, text).click();
            await expect.poll(len, { message: `${text}: answer ${wasOpen ? 'hidden' : 'shown'}`, timeout: 5000 })[wasOpen ? 'toBeLessThanOrEqual' : 'toBeGreaterThan'](qLen + 30)
                .catch(() => bad.push(`${text}: click does not ${wasOpen ? 'close' : 'open'} it`));
            await q(page, text).click();
            await expect.poll(len, { message: `${text}: back to the start state`, timeout: 5000 }).toBe(start).catch(() => bad.push(`${text}: second click does not ${wasOpen ? 'reopen' : 'close'} it`));
            if (!wasOpen) {
                await q(page, text).click(); // open: the answer has real text
                const answer = (await box.innerText()).replace(text, '').trim();
                if (answer.length < 30) bad.push(`${text}: answer "${answer}"`);
                await q(page, text).click();
            }
        }
        console.log(`   i FAQ problems: ${JSON.stringify(bad)}`);
        expect(bad).toEqual([]);
    });

    test(T('HISK-FAQ-002'), async ({ page }) => {
        await X.open(page, C.BASE, '/faqs');
        const b = q(page, C.FAQS[1]);
        const before = await b.getAttribute('aria-expanded');
        await b.click();
        const after = await b.getAttribute('aria-expanded');
        console.log(`   i aria-expanded: before ${before}, after ${after}`);
        H.knownDefect(test, ...KD('DEF-HISK-A11Y-1'));
        expect([before, after]).toEqual(['false', 'true']);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
