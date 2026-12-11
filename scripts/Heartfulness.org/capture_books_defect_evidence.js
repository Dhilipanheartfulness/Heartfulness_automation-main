// Screenshots for the Books Issue Log (new defects of 10-Dec-2026): docs/Books/Defect_Evidence/<DEF-id>.png
//   node scripts/Heartfulness.org/capture_books_defect_evidence.js [DEF-id ...]
// The other Books / THW screenshots were carried over from the HFN_Books and HFN_The_Heartfulness_Way projects.
const { chromium } = require('@playwright/test');
const C = require('../../tests/Books/catalogue');
const B = require('../../tests/Books/books');
const { evidence } = require('./his_evidence');

const E = evidence('Books', C);
const WB = C.pageUrl('the-wisdom-bridge');

const capture = {
    // phone: the page is wider than the screen - scrolled to the quote, the right part is cut off
    'DEF-BK-WB-3': async (browser) => {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
        const page = await ctx.newPage();
        await B.openBooks(page, 'the-wisdom-bridge');
        await B.loadAll(page);
        const quote = page.locator('p').filter({ hasText: /The body is not separate from/ }).first();
        await E.center(quote);
        await E.mark(quote);
        const w = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        await E.box(page, [`Phone 390 x 844: page width ${w[0]} px, screen ${w[1]} px`, 'The quote (outlined) and the topic cards run off the right edge; the page scrolls sideways.'], 90);
        await E.shot(page, 'DEF-BK-WB-3', { text: 'Wisdom Bridge on a phone - page wider than the screen (quote and cards cut off)' });
        await ctx.close();
    },
    'DEF-BK-WB-1': async (browser) => {
        const page = await browser.newPage({ viewport: { width: 1366, height: 850 } });
        await B.openBooks(page, 'the-wisdom-bridge');
        const h = page.getByRole('heading', { name: /Systemsa/ }).first();
        await E.center(h);
        await E.mark(h);
        await E.shot(page, 'DEF-BK-WB-1');
        await page.close();
    },
    'DEF-BK-WB-2': async (browser) => {
        const page = await browser.newPage({ viewport: { width: 1366, height: 850 } });
        await B.openBooks(page, 'the-wisdom-bridge');
        await E.mark(page.getByText('Mapping the Subtle Body, from Chakra to Cortex').first());
        const title = await page.title();
        const heads = await page.evaluate(() => [...document.querySelectorAll('h2, h3')].filter((h) => !h.closest('header,footer')).map((h) => h.innerText.trim()).slice(0, 11));
        await E.box(page, [`Tab title: "${title}"`, 'Cover: "Nine Principles to a Life that Embraces the Heart of Your Longing"', 'Books list: "nine principles to guide you ... to live a life that inspires your children"', '',
            'Page subtitle and sections (outlined / below):', ...heads.map((h) => `  - ${h}`)], 430);
        await E.shot(page, 'DEF-BK-WB-2');
        await page.close();
    },
    'DEF-BK-WB-4': async (browser) => {
        const page = await browser.newPage({ viewport: { width: 1366, height: 850 } });
        await B.openBooks(page, 'the-wisdom-bridge');
        const logos = page.locator('a').filter({ has: page.getByAltText(/^(flipkart|hfnlife)$/i) });
        await E.center(logos.first());
        const info = await logos.evaluateAll((list) => list.map((a) => `${a.querySelector('img').alt}: href "${a.getAttribute('href')}", pointer-events ${getComputedStyle(a).pointerEvents}`));
        for (let i = 0; i < await logos.count(); i++) await E.mark(logos.nth(i));
        await E.box(page, ['Get Your Copy Today - outlined logos open nothing when clicked:', ...info, 'The Amazon logo works.'], 60);
        await E.shot(page, 'DEF-BK-WB-4');
        await page.close();
    },
    'DEF-BK-PRV-1': async (browser) => {
        const page = await browser.newPage({ viewport: { width: 1366, height: 850 } });
        await B.openBooks(page);
        const c = B.card(page, 'Dharma');
        await c.getByRole('button', { name: 'Preview' }).click();
        const r = B.reader(c);
        await B.readerReady(r);
        await page.keyboard.press('Escape');
        await page.mouse.click(60, 600);
        await page.waitForTimeout(800);
        const open = await r.viewer.isVisible();
        await E.mark(r.close);
        await E.box(page, ['Pressed Escape, then clicked the dimmed background (left):', `reader still open: ${open}`, 'Only the Close button (outlined, top right) closes it.'], 600);
        await E.shot(page, 'DEF-BK-PRV-1');
        await page.close();
    },
};

(async () => {
    const want = process.argv.slice(2);
    const browser = await chromium.launch();
    for (const [id, fn] of Object.entries(capture)) {
        if (want.length && !want.includes(id)) continue;
        try { await fn(browser); } catch (e) { console.log(`FAILED ${id}: ${e.message.split('\n')[0]}`); }
    }
    await browser.close();
})();
