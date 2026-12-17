// Daaji.org | 11 Mobile (iPhone 12 size): menu button, every menu entry, no sideways scroll, home View All buttons,
// listing cards + pagination, Books filter, contact form.
const { devices } = require('@playwright/test');
const DJ = require('./daaji');
const { H, C, T, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 11 Mobile');

const PHONE = devices['iPhone 12'];
/** A phone page in its own context (closed by the caller). */
async function phone(page, path) {
    // a phone-sized context of the same browser; on a busy PC a new tab can crash while starting - one more try in a fresh context
    let ctx; let p;
    for (let attempt = 1; ; attempt++) {
        ctx = await page.context().browser().newContext({ ...PHONE, ignoreHTTPSErrors: true });
        try { p = await ctx.newPage(); break; } catch (e) {
            await ctx.close().catch(() => {});
            if (attempt === 2 || !/crash|closed/i.test(e.message)) throw e;
            await page.waitForTimeout(3000);
        }
    }
    p.setDefaultTimeout(20000);
    await DJ.open(p, path);
    return p;
}
const close = (p) => p.context().close().catch(() => {});
/** Open the phone menu (the last visible header button); returns the header. */
async function openMenu(p) {
    const btn = p.locator('header button').filter({ visible: true }).last();
    const about = p.locator('header').getByRole('link', { name: 'About', exact: true }).filter({ visible: true });
    await expect(async () => {
        if (!(await about.count())) await btn.click({ timeout: 5000 });
        await expect(about.first()).toBeVisible({ timeout: 3000 });
    }, 'phone menu should open').toPass({ timeout: 30000 });
}

test.describe('Phone', () => {
    test.beforeEach(async ({ page }) => { await page.goto('about:blank'); });

    test(T('DJ-MOB-001'), async ({ page }) => {
        const p = await phone(page, '/about');
        try {
            await expect(DJ.headerLink(p, 'Contact'), 'menu closed at first').toBeHidden();
            await openMenu(p);
            for (const n of ['About', 'Travel Diaries', 'Media/Press', 'Heartificial Intelligence', 'Contact']) await expect(DJ.headerLink(p, n), n).toBeVisible();
            for (const n of ['Wisdom', 'Publications']) await expect(p.locator('header').getByText(n, { exact: true }).filter({ visible: true }).first(), n).toBeVisible();
        } finally { await close(p); }
    });

    test(T('DJ-MOB-002'), async ({ page }) => {
        test.setTimeout(600000);
        const entries = [...C.NAV.map(([n, path]) => [null, n, path]), ...Object.entries(C.MENUS).flatMap(([m, list]) => list.map(([n, path]) => [m, n, path]))];
        for (const [menu, name, path] of entries) {
            const p = await phone(page, '/terms-of-use');
            try {
                await openMenu(p);
                if (menu) {
                    const sub = p.locator('header').getByRole('link', { name, exact: true }).filter({ visible: true });
                    await expect(async () => {
                        if (!(await sub.count())) await p.locator('header').getByText(menu, { exact: true }).filter({ visible: true }).first().click({ timeout: 5000 });
                        await expect(sub.first()).toBeVisible({ timeout: 3000 });
                    }, `phone sub-menu ${menu}`).toPass({ timeout: 30000 });
                }
                await DJ.clickTo(p, DJ.headerLink(p, name), path, { what: `phone menu ${menu ? menu + ' > ' : ''}${name}` });
                await expect(DJ.headerLink(p, 'Contact'), 'menu closes after navigating').toBeHidden({ timeout: 10000 });
            } finally { await close(p); }
        }
    });

    test(T('DJ-MOB-003'), async ({ page }) => {
        test.setTimeout(600000);
        const wide = [];
        for (const { path } of C.PAGES) {
            const p = await phone(page, path);
            try {
                await DJ.scrollAll(p);
                const [sw, w] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
                if (sw > w + 2) wide.push(`${path}: ${sw}px wide on a ${w}px screen`);
            } finally { await close(p); }
        }
        expect(wide, 'pages that scroll sideways on a phone').toEqual([]);
    });

    test(T('DJ-MOB-004'), async ({ page }) => {
        const hrefs = ['/travel-diaries', '/gallery', '/media-press'];
        for (const h of hrefs) {
            const p = await phone(page, '/');
            try {
                const l = p.locator(`a[href="${h}"]`).filter({ hasText: /View All|\+\d+/ }).filter({ visible: true }).first();
                await expect(l, `View All -> ${h} visible on a phone`).toBeVisible();
                await DJ.clickTo(p, l, h, { what: `View All ${h}` });
            } finally { await close(p); }
        }
    });

    test(T('DJ-MOB-005'), async ({ page }) => {
        const p = await phone(page, '/wisdom/articles');
        try {
            const first = await DJ.listReady(p, '/wisdom/articles/');
            const before = first.join('|');
            // on a phone the Previous / Next arrows are icons without a name (OBS-DJ-14): the pager's last button is Next
            const pagerBox = p.getByRole('button', { name: '2', exact: true }).filter({ visible: true }).first().locator('xpath=..');
            const next = pagerBox.locator('button').filter({ visible: true }).last();
            await expect(next, 'Next arrow on a phone').toBeEnabled();
            await DJ.turnPage(p, '/wisdom/articles/', next);
            expect((await DJ.cardLinks(p, '/wisdom/articles/')).join('|')).not.toBe(before);
            const href = new URL((await DJ.cardLinks(p, '/wisdom/articles/'))[0]).pathname;
            await DJ.clickTo(p, p.locator(`a[href="${href}"]`).filter({ visible: true }).last(), href);
        } finally { await close(p); }
    });

    test(T('DJ-MOB-006'), async ({ page }) => {
        const p = await phone(page, '/publications/books');
        try {
            // on a phone the publication types are shown as links right away (no Filter button)
            for (const n of ['Books', 'From the Desk of Daaji', 'Huffington Post', 'Speaking Tree']) {
                await expect(p.getByRole('link', { name: n, exact: true }).filter({ visible: true }).first(), `publication type ${n}`).toBeVisible({ timeout: 15000 });
            }
            await DJ.clickTo(p, p.getByRole('link', { name: 'Huffington Post', exact: true }).filter({ visible: true }).first(), '/publications/huffington-post');
        } finally { await close(p); }
    });

    test(T('DJ-MOB-007'), async ({ page }) => {
        const p = await phone(page, '/contact');
        try {
            await p.route('**/*', (r) => (r.request().method() === 'POST' && !/recaptcha|gstatic/.test(r.request().url()) ? r.abort() : r.continue()));
            const email = p.locator('[name="email"]');
            await email.scrollIntoViewIfNeeded();
            await p.locator('[name="name"]').fill('Test User');
            await email.fill('abc');
            await email.blur();
            await expect(p.getByText('Please enter a valid email address.')).toBeVisible();
            await email.fill('test.user@example.com');
            await p.locator('[name="your_message"]').fill('Phone check');
            await expect(p.getByRole('button', { name: 'Send' })).toBeVisible();
            await expect(p.getByRole('button', { name: 'Send' })).toBeDisabled();
        } finally { await close(p); }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
