// HFN Books - The Heartfulness Way | 01 Book details, Order Now, sellers, share. Header / footer not automated.
// Links to other sites: new-tab URL only - the tab is closed, the site is not tested. Nothing is bought or shared.
const { expect } = require('@playwright/test');
const B = require('./thw');
const { H, C, T, KD } = B;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | The Heartfulness Way | 01 Book');
test.use({ actionTimeout: 15000 });

/** The hero block (cover, title, Order Now, sellers). */
const hero = (page) => page.locator('div').filter({ has: page.locator('h1') }).filter({ has: page.getByText('Get Your Copy Today') }).last();

test.describe('Book details and Order Now', () => {
    test(T('THW-BOOK-001'), async ({ page }) => {
        const res = await B.openPage(page);
        expect(res && res.status(), 'HTTP status').toBe(200);
        const h = hero(page);
        await expect(h.locator('h1')).toHaveText(C.BOOK.title);
        await expect(h.getByText(C.BOOK.subtitle, { exact: true })).toBeVisible();
        await expect(h.getByText(/^A student in conversation with his teacher\. Daaji/)).toBeVisible();
        await expect(h.getByText(/^By Kamlesh D\. Patel \(Daaji\)/)).toBeVisible();
        const cover = page.getByRole('img', { name: C.BOOK.title, exact: true }).first();
        await expect(cover).toBeVisible();
        expect(await cover.evaluate((i) => i.naturalWidth), 'book cover loaded').toBeGreaterThan(0);
    });

    test(T('THW-BOOK-002'), async ({ page }) => {
        await B.openPage(page);
        const order = hero(page).getByRole('link').filter({ has: page.getByRole('button', { name: 'Order Now' }) });
        await expect(order).toHaveAttribute('target', '_blank');
        await B.linkTo(order, C.BOOK.amazon);
        await B.clickToStore(page, order, { title: /Heartfulness Way/i, isbn: '9393986304' }, 'Order Now'); // new tab checked, then closed
        await expect(page).toHaveURL(C.PAGE);
    });

    test(T('THW-BOOK-003'), async ({ page }) => {
        await B.openPage(page);
        const line = hero(page).getByText(/Hardcover|Kindle/).first();
        await expect(line).toBeVisible();
        const text = (await line.innerText()).trim();
        console.log(`   i formats line: "${text}"`);
        expect(text, 'formats line mentions the editions').toMatch(/Hardcover/i);
        H.knownDefect(test, ...KD('DEF-THW-TXT-2'));
        expect(text, 'correct English').not.toMatch(/Kindle are available/i);
    });
});

test.describe('Sellers and share', () => {
    test(T('THW-BOOK-004'), async ({ page }) => {
        await B.openPage(page);
        const box = page.locator('div').filter({ has: page.getByAltText('amazon', { exact: true }) }).filter({ has: page.getByAltText('flipkart', { exact: true }) }).last();
        const logo = (alt) => box.getByRole('link').filter({ has: page.getByAltText(alt, { exact: true }) });
        await expect(logo('amazon')).toHaveAttribute('target', '_blank');
        await B.linkTo(logo('amazon'), C.BOOK.amazon);
        await B.clickToStore(page, logo('amazon'), { title: /Heartfulness Way/i, isbn: '9393986304' }, 'amazon logo');
        // Flipkart / hfnlife: a real store link and clickable
        const dead = [];
        for (const [alt, store] of [['flipkart', /flipkart\.com\//], ['hfnlife', /hfnlife\.com\//]]) {
            const a = logo(alt);
            const info = await a.evaluate((el) => ({ href: el.getAttribute('href'), events: getComputedStyle(el).pointerEvents }));
            console.log(`   i ${alt}: href="${info.href}" pointer-events=${info.events}`);
            if (!store.test(info.href || '') || info.events === 'none') dead.push(`${alt} (href "${info.href}", pointer-events ${info.events})`);
            else await B.linkTo(a, store);
        }
        H.knownDefect(test, ...KD('DEF-THW-LINK-1'));
        expect(dead, 'seller logos that open nothing').toEqual([]);
    });

    test(T('THW-BOOK-005'), async ({ page }) => {
        await B.stubShare(page.context()); // records navigator.share - nothing is really shared
        await B.openPage(page);
        await B.shareIcon(page).click();
        await expect.poll(() => B.shared(page), { message: 'share called', timeout: 10000 }).not.toEqual([]);
        const [call] = await B.shared(page);
        console.log(`   i shared: ${JSON.stringify(call).slice(0, 300)}`);
        expect(call.share, 'Web Share API used').toBeTruthy();
        expect(call.share.title).toBe(C.BOOK.title);
        expect(call.share.text || '', 'share text').toMatch(/Daaji/);
        H.knownDefect(test, ...KD('DEF-THW-SHARE-1'));
        expect(call.share.url, 'shared URL = this page').toBe(C.PAGE);
    });

    test(T('THW-BOOK-006'), async ({ page }) => {
        await B.stubShare(page.context(), { withShare: false }); // like desktop Firefox
        await B.openPage(page);
        expect(await page.evaluate(() => typeof navigator.share), 'no Web Share API').not.toBe('function');
        await B.shareIcon(page).click();
        await page.waitForTimeout(2000);
        const calls = await B.shared(page);
        const ui = await page.locator('[role=dialog], [role=menu], [role=status], [data-sonner-toast], .Toastify__toast').filter({ visible: true }).count();
        console.log(`   i without Web Share: calls ${JSON.stringify(calls)}, share UI ${ui}`);
        H.knownDefect(test, ...KD('DEF-THW-SHARE-2'));
        expect(calls.length + ui, 'copy-link / share menu / message').toBeGreaterThan(0);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
