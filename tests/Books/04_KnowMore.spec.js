// Books | 04 Know More - each book's Know More opens its page (same tab), the page is verified, the browser goes back to
// the books list and the next book is checked. Spiritual Anatomy's page is on heartfulness.org (new tab) - address only.
const B = require('./books');
const { T, expect } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Books | 04 Know More');
test.use({ actionTimeout: 15000 });

/** On the list: Know More of book b -> book page checked -> Back -> list with every book. */
async function knowMore(page, b) {
    const link = B.card(page, b.name).getByRole('link', { name: /^Know More$/ });
    await link.scrollIntoViewIfNeeded();
    await expect(link).not.toHaveAttribute('target', '_blank');
    const res = page.waitForResponse((r) => r.url().includes(`/books/${b.slug}`) && r.request().isNavigationRequest(), { timeout: 30000 }).catch(() => null);
    await link.click();
    await B.expectBookPage(page, b);
    const r = await res;
    if (r) expect(r.status(), `${b.name} page HTTP status`).toBeLessThan(400);
    console.log(`   i ${b.name} -> ${page.url()} | "${await page.title()}"`);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${B.H.esc(B.BASE)}/?$`), { timeout: 30000 });
    await B.listReady(page);
    expect(await B.listedBooks(page), 'books list after Back').toEqual(B.BOOKS.map((x) => x.name));
}

const halves = [B.BOOKS.slice(0, 5), B.BOOKS.slice(5)];
halves.forEach((books, i) => {
    test.describe(`Know More ${i + 1}`, () => {
        for (const b of books) {
            test(T(`BK-KM-${b.code}`), async ({ page }) => {
                await B.openBooks(page);
                if (b.slug) await knowMore(page, b);
                else {
                    const link = B.card(page, b.name).getByRole('link', { name: /^Know More$/ });
                    const href = await B.linkTo(link, b.external, 'Know More');
                    console.log(`   i ${b.name}: Know More -> ${href} (new tab, not opened)`);
                }
            });
        }
    });
});

test.describe('Know More - every book in one visit', () => {
    test(T('BK-KM-101'), async ({ page }) => {
        test.setTimeout(600000);
        await B.openBooks(page); // opened once - every later return is the browser Back button
        for (const b of B.BOOKS.filter((x) => x.slug)) await knowMore(page, b);
    });

    test(T('BK-KM-102'), async ({ page }) => {
        const b = B.BOOKS[0];
        for (const which of ['cover', 'title']) {
            await B.openBooks(page);
            const c = B.card(page, b.name);
            const link = which === 'cover' ? c.locator('a').filter({ has: page.locator('img') }).first() : c.locator('a').filter({ has: page.getByRole('heading', { level: 3 }) });
            await link.scrollIntoViewIfNeeded();
            await link.click();
            await B.expectBookPage(page, b);
            await page.goBack();
            await B.listReady(page);
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
