// HFN uk | Content pages of https://www.heartfulness.uk/: FAQ, Donate, Masterclass, Terms, Privacy & Cookie Policy, Policies (PDFs).
// Mirrors in-en 14_ContentPages where the page exists (HFN-xxx -> HFN-UK-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/uk/14_ContentPages.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN uk | 14 Content pages - FAQ, Donate, Masterclass, Legal, Policies');

/** Expand every accordion button (aria-expanded) on the page and check its answer has text. */
async function expandAll(page, buttons, min) {
    const n = await buttons.count();
    expect(n, 'accordion items').toBeGreaterThanOrEqual(min);
    for (let i = 0; i < n; i++) {
        const q = buttons.nth(i);
        await H.scrollTo(q);
        await expect(async () => {
            if ((await q.getAttribute('aria-expanded')) !== 'true') await q.click();
            await expect(q).toHaveAttribute('aria-expanded', 'true', { timeout: 3000 });
        }, `"${(await q.innerText()).trim().slice(0, 50)}" should expand`).toPass({ timeout: 30000 });
        const answer = page.locator(`[id="${await q.getAttribute('aria-controls')}"]`);
        await expect.poll(async () => (await answer.innerText().catch(() => '')).trim().length, { message: `answer of "${(await q.innerText()).trim().slice(0, 50)}"` }).toBeGreaterThan(20);
    }
    return n;
}

test.describe('FAQ', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'faq'); });

    test('HFN-UK-FAQ-001 | FAQ page shows "Frequently Asked Questions" and its questions', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Frequently Asked Questions' }).first()).toBeVisible();
        expect(await page.locator('main button[aria-expanded], button[aria-expanded]').filter({ visible: true }).count()).toBeGreaterThan(10);
    });

    test('HFN-UK-FAQ-002 | Every FAQ question expands and shows its answer', async ({ page }) => {
        const n = await expandAll(page, page.locator('button[aria-expanded][aria-controls]').filter({ visible: true }).filter({ hasNot: page.locator('header') }), 10);
        test.info().annotations.push({ type: 'note', description: `${n} FAQ answers checked` });
    });
});

test.describe('FAQ links', () => {
    test('HFN-UK-FAQ-003 | FAQ "learn the basics" link opens a working page [DEF-UK-FAQ-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-FAQ-1', 'FAQ links to https://heartfulness.org/en/learn-the-basics/ - a 404 page');
        await H.openPage(page, 'faq');
        const href = await page.locator('a[href*="learn-the-basics"]').first().getAttribute('href');
        expect((await H.finalStatus(page.request, href)).status, href).toBeLessThan(400);
    });
});

test.describe('Donate', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'donate'); await H.loadLazyContent(page); });

    test('HFN-UK-DON-001 | Donate page shows one-off / monthly donation, Amazon, Give as You Live, Give as you earn and Standing Order', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Donate', exact: true }).first()).toBeVisible();
        for (const t of [/one off donation or donate monthly/i, /Support us through Amazon/i, /Give as You Live/i, /Give as you earn/i, /Standing Order/i]) {
            await expect(page.getByText(t).first(), `${t}`).toBeVisible();
        }
        await expect(page.locator('body')).toContainText(/Sort Code:?\s*\d{2} \d{2} \d{2}/);
    });

    test('HFN-UK-DON-002 | The donation form (Zeffy) is embedded and loads', async ({ page }) => {
        // the Wix embeds are added lazily (slow under load): wait for the donation frame instead of reading once
        const frames = () => page.locator('iframe').evaluateAll((fs) => fs.map((f) => f.src));
        await expect.poll(async () => (await frames()).some((s) => /filesusr\.com|zeffy/i.test(s)), { message: 'donation frame on the page', timeout: 30000 }).toBe(true);
        // the Wix HTML embed holds the Zeffy widget, which loads its own frame from zeffy.com
        const embed = page.frameLocator('iframe[src*="filesusr.com"]').first();
        await expect(embed.locator('[data-zeffy-embed]').first()).toBeAttached({ timeout: 30000 });
        await expect(embed.locator('iframe[src*="zeffy"]').first()).toBeAttached({ timeout: 30000 });
    });

    test('HFN-UK-DON-003 | No broken embeds on the Donate page [DEF-UK-DON-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-DON-1', 'Donate page contains two embedded frames whose address is "https://undefined/" - broken embeds (empty space on the page)');
        const bad = await page.locator('iframe').evaluateAll((fs) => fs.map((f) => f.src).filter((s) => /undefined/i.test(s)));
        expect(bad, 'iframes pointing to "undefined"').toEqual([]);
    });

    test('HFN-UK-DON-004 | "Shop now on Amazon" opens Amazon UK with the Heartfulness affiliate tag (new tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'Shop now on Amazon' }).first();
        await expect(link).toHaveAttribute('target', '_blank');
        expect(await link.getAttribute('href')).toMatch(/amazon\.co\.uk\/.*tag=heartfulnes/);
        await H.verifyNewTab(page, link, /amazon\.co\.uk/);
    });

    test('HFN-UK-DON-005 | "Give as You Live" offers a link to register [DEF-UK-DON-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-DON-2', 'Donate: "Give as You Live" says "You can register and shop online or in-store through Give as You Live" but gives no link to Give as You Live / the Heartfulness UK cause page');
        const sec = page.locator('section, div').filter({ has: page.getByText(/^Give as You Live$/) }).filter({ hasText: /register and shop/i }).last();
        expect(await sec.locator('a[href*="giveasyoulive"]').count(), 'Give as You Live link').toBeGreaterThan(0);
    });
});

test.describe('Masterclass', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'masterclass'); await H.loadLazyContent(page); });

    test('HFN-UK-MC-001 | Masterclass page shows the 3-day schedule, the guide book, Meet Daaji and contact', async ({ page }) => {
        for (const h of [/Schedule/, /Day 1/, /Day 2/, /Day 3/, /The guide book/, /Meet Daaji/, /Contact Info/]) {
            await expect(page.getByRole('heading', { name: h }).first(), `${h}`).toBeAttached();
        }
        await expect(page.locator('a[href="mailto:masterclass@heartfulness.org"]').first()).toBeAttached();
    });

    test('HFN-UK-MC-002 | Each day has its own masterclass video [DEF-UK-MC-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-MC-1', 'Masterclass: the "View masterclass" buttons of Day 1, Day 2 and Day 3 all open the SAME YouTube video (watch?v=-bGeWAKKckc)');
        const vids = await page.getByRole('link', { name: 'View masterclass' }).evaluateAll((as) => as.map((a) => a.href));
        expect(vids.length, 'one video per day').toBe(3);
        expect(new Set(vids).size, `videos: ${vids.join(', ')}`).toBe(3);
    });

    test('HFN-UK-MC-003 | "View masterclass" opens YouTube in a new tab', async ({ page }) => {
        const link = page.getByRole('link', { name: 'View masterclass' }).first();
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /youtube\.com|youtu\.be/);
    });

    test('HFN-UK-MC-004 | The guide book order links open theheartfulnessway.com (new tab)', async ({ page }) => {
        const hrefs = await page.locator('a[href*="theheartfulnessway.com"]').evaluateAll((as) => as.map((a) => a.href));
        expect(hrefs.length).toBeGreaterThan(0);
        expect((await H.finalStatus(page.request, hrefs[0])).status).toBeLessThan(400);
    });
});

test.describe('Legal pages', () => {
    test('HFN-UK-LGL-001 | Terms of Use page loads with its sections', async ({ page }) => {
        const resp = await H.openPage(page, 'terms');
        expect(resp.status()).toBe(200);
        await expect(page.getByRole('heading', { name: 'Terms of Use' }).first()).toBeVisible();
        await expect(page.locator('a[href="mailto:privacy@heartfulness.org"]').first()).toBeAttached();
    });

    test('HFN-UK-LGL-004 | Terms of Use: the YouTube terms link works [DEF-UK-CP-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-UK-CP-1', 'Terms of Use: the YouTube terms link is "https://www.youtube.com/t/terms." (full stop inside the address) - a 404 page');
        await H.openPage(page, 'terms');
        const href = await page.locator('a[href*="youtube.com/t/terms"]').first().getAttribute('href');
        expect((await H.finalStatus(page.request, href)).status, href).toBeLessThan(400);
    });

    test('HFN-UK-LGL-002 | Privacy & Cookie Policy: every section expands', async ({ page }) => {
        const resp = await H.openPage(page, 'privacy-policy');
        expect(resp.status()).toBe(200);
        await expect(page.getByRole('heading', { name: /Privacy & Cookie Policy/ }).first()).toBeVisible();
        await expandAll(page, page.locator('button[aria-expanded][aria-controls]').filter({ visible: true }).filter({ hasNot: page.locator('header') }), 10);
    });

    test('HFN-UK-LGL-003 | Policies: every policy PDF opens in a new tab and responds', async ({ page }) => {
        await H.openPage(page, 'policies');
        await expect(page.getByRole('heading', { name: 'Policies' }).first()).toBeVisible();
        const links = await page.locator('a[href*=".pdf"]').evaluateAll((as) => as.map((a) => [a.innerText.trim(), a.href, a.target]));
        expect(links.length, 'policy documents').toBeGreaterThanOrEqual(8);
        const bad = [];
        for (const [name, href, target] of links) {
            if (target !== '_blank') bad.push(`${name}: not a new tab`);
            const s = await H.linkStatus(page.request, href);
            if (s !== 200) bad.push(`${name}: HTTP ${s}`);
        }
        expect(bad, bad.join(' | ')).toEqual([]);
        test.info().annotations.push({ type: 'note', description: `${links.length} policy PDFs: ${links.map((l) => l[0]).join(', ')}` });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
