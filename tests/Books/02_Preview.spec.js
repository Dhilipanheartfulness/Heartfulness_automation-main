// Books | 02 Preview - every book's Preview reader: first page drawn, "Page x of N", Previous / Next to both ends, Close.
const B = require('./books');
const { H, T, KD, expect } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Books | 02 Preview');
test.use({ actionTimeout: 15000 });

/** Open the Preview of a book on the list (desktop page) and return its reader. */
async function openPreview(page, name) {
    const c = B.card(page, name);
    const btn = c.getByRole('button', { name: 'Preview' });
    const r = B.reader(c);
    for (let attempt = 1; ; attempt++) {
        await btn.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await btn.click();
        // the reader that opened must be this book's (a layout shift can move another card under the pointer)
        await expect(page.locator('.viewer').filter({ visible: true }), 'a reader opens').toHaveCount(1, { timeout: 20000 });
        if (await r.viewer.isVisible()) return r;
        const other = await page.locator('.viewer').filter({ visible: true }).evaluate((v) => { let x = v; while (x && !x.querySelector('h3')) x = x.parentElement; return x ? x.querySelector('h3').innerText : '?'; });
        console.log(`   ! Preview of "${name}" opened the reader of "${other}" (click moved by a layout shift) - closing it${attempt === 1 ? ', clicking again' : ''}`);
        await page.locator('.close-wr').filter({ visible: true }).first().click();
        await expect(page.locator('.viewer').filter({ visible: true })).toHaveCount(0);
        if (attempt === 2) throw new Error(`Preview of "${name}" opened the reader of "${other}" twice`);
    }
}

/** Preview of one book: open, both ends, close. */
async function previewBook(page, b) {
    const y = await page.evaluate(() => scrollY);
    const r = await openPreview(page, b.name);
    await expect(r.overlay, 'page behind is dimmed').toBeVisible();
    const [first, n] = await B.readerReady(r);
    console.log(`   i ${b.name}: Page ${first} of ${n}`);
    expect(first, 'opens on page 1').toBe(1);
    expect(n, 'page count').toBeGreaterThanOrEqual(1);
    await r.prev.click(); // Previous on page 1 stays on 1
    await page.waitForTimeout(500);
    expect((await B.pageOf(r))[0], 'Previous on page 1').toBe(1);
    for (let p = 2; p <= n; p++) await B.turn(r, r.next, p);
    await r.next.click(); // Next on the last page stays there
    await page.waitForTimeout(500);
    expect(await B.pageOf(r), 'Next on the last page').toEqual([n, n]);
    if (n > 1) await B.turn(r, r.prev, n - 1);
    await expect(r.canvas.first(), 'page still drawn').toBeVisible();
    await r.close.click();
    await expect(r.viewer, 'Close hides the reader').toBeHidden({ timeout: 10000 });
    await expect(r.overlay, 'dimmed background gone').toBeHidden();
    expect(Math.abs((await page.evaluate(() => scrollY)) - y), 'list stays where it was (px)').toBeLessThan(400);
}

// two describes so the 10 books run in two parallel parts
const halves = [B.BOOKS.slice(0, 5), B.BOOKS.slice(5)];
halves.forEach((books, i) => {
    test.describe(`Preview ${i + 1}`, () => {
        for (const b of books) {
            test(T(`BK-PRV-${b.code}`), async ({ page }) => {
                test.setTimeout(240000);
                await B.openBooks(page);
                await previewBook(page, b);
            });
        }
    });
});

test.describe('Preview - closing, several books, phone', () => {
    test(T('BK-PRV-101'), async ({ page }) => {
        await B.openBooks(page);
        const b = B.BOOKS[0];
        let r = await openPreview(page, b.name);
        await B.readerReady(r);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(800);
        const escape = await r.viewer.isHidden();
        if (!escape) { await r.close.click(); await expect(r.viewer).toBeHidden(); }
        r = await openPreview(page, b.name);
        await B.readerReady(r);
        await page.mouse.click(20, 420); // dimmed background, outside the reader
        await page.waitForTimeout(800);
        const outside = await r.viewer.isHidden();
        if (!outside) { await r.close.click(); await expect(r.viewer).toBeHidden(); }
        console.log(`   i closes with Escape: ${escape}; with a click outside: ${outside}`);
        H.knownDefect(test, ...KD('DEF-BK-PRV-1'));
        expect({ escape, outside }).toEqual({ escape: true, outside: true });
    });

    test(T('BK-PRV-102'), async ({ page }) => {
        await B.openBooks(page);
        const [a, b] = [B.BOOKS[0], B.BOOKS[1]];
        const ra = await openPreview(page, a.name);
        const [, na] = await B.readerReady(ra);
        await ra.close.click();
        await expect(ra.viewer).toBeHidden();
        const rb = await openPreview(page, b.name);
        const [first, nb] = await B.readerReady(rb);
        console.log(`   i ${a.name}: ${na} pages, ${b.name}: ${nb} pages`);
        expect(first).toBe(1);
        expect(nb, `${b.name} shows its own page count`).not.toBe(na);
        await expect(ra.viewer, `${a.name} reader stays closed`).toBeHidden();
        await expect(page.locator('.viewer').filter({ visible: true }), 'one reader open').toHaveCount(1);
        await rb.close.click();
    });

    test(T('BK-PRV-103'), async ({ page }) => {
        const p = await B.phone(page);
        try {
            await B.openBooks(p.page);
            const c = B.card(p.page, B.BOOKS[0].name);
            const btn = c.getByRole('button', { name: 'Preview' });
            await btn.scrollIntoViewIfNeeded();
            await btn.tap();
            const r = B.reader(c);
            await expect(r.viewer).toBeVisible({ timeout: 20000 });
            const [, n] = await B.readerReady(r);
            const box = await r.canvas.first().boundingBox();
            console.log(`   i phone reader: ${n} pages, page box ${Math.round(box.x)},${Math.round(box.width)} px`);
            expect(box.x, 'page starts inside the screen').toBeGreaterThanOrEqual(-1);
            expect(box.x + box.width, 'page ends inside the screen').toBeLessThanOrEqual(391);
            await r.next.scrollIntoViewIfNeeded();
            await r.next.tap();
            await expect.poll(async () => (await B.pageOf(r))[0]).toBe(2);
            await r.prev.tap();
            await expect.poll(async () => (await B.pageOf(r))[0]).toBe(1);
            await r.close.tap();
            await expect(r.viewer).toBeHidden({ timeout: 10000 });
        } finally { await p.ctx.close(); }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
