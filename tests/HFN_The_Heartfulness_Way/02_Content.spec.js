// HFN Books - The Heartfulness Way | 02 Page content: practices, video, quote, authors, themes, Book 2.
// Links to other sites / pages: new-tab URL only (tab closed) or the link's status - those pages are not tested.
const { expect } = require('@playwright/test');
const B = require('./thw');
const { H, C, T, KD } = B;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN The Heartfulness Way | 02 Content');
test.use({ actionTimeout: 15000 });

/** Block of the page holding a heading (h2 / h3) and its texts. */
const around = (page, heading, minText = 2) => page.locator('div').filter({ has: page.getByRole('heading', { name: heading, exact: true }) })
    .filter({ hasText: new RegExp(`[\\s\\S]{${minText * 60},}`) }).last();

test.describe('Practices, video and quote', () => {
    test(T('THW-CNT-001'), async ({ page }) => {
        await B.openPage(page);
        const sec = page.locator('section, div').filter({ has: page.getByRole('heading', { name: 'A method, not a mystery' }) }).filter({ has: page.locator('h3') }).last();
        await sec.scrollIntoViewIfNeeded();
        await expect(sec.getByText(/^The heart of the book: four practices/)).toBeVisible();
        const cards = await sec.locator('h3').evaluateAll((hs) => hs.map((h) => ({ title: h.innerText.trim(), text: (h.nextElementSibling || h.parentElement.nextElementSibling || {}).innerText || '' })));
        console.log(`   i practices: ${cards.map((c) => c.title).join(', ')}`);
        expect(cards.length, 'four practice cards').toBe(4);
        cards.forEach((c) => expect(c.text.trim().length, `${c.title} has a description`).toBeGreaterThan(30));
        H.knownDefect(test, ...KD('DEF-THW-TXT-1'));
        expect(cards.map((c) => c.title)).toEqual(C.PRACTICES);
    });

    test(T('THW-CNT-002'), async ({ page }) => {
        await B.openPage(page);
        const sec = around(page, "A teacher, a student, and a seeker's journey inward");
        await expect(sec.getByText(/^Building on ageless oral tradition/)).toBeVisible();
        const thumb = page.getByAltText('Video thumbnail') // its accessible name is the aria-label "Play video";
        await thumb.scrollIntoViewIfNeeded();
        expect(await thumb.evaluate((i) => i.naturalWidth), 'thumbnail loaded').toBeGreaterThan(0);
        await expect(thumb).toHaveAttribute('aria-label', 'Play video');
        const ctx = page.context();
        const tab = ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null);
        await thumb.click();
        const popup = await tab;
        const player = page.locator('iframe[src*="youtube"], iframe[src*="vimeo"], iframe[src*="player"], video').filter({ visible: true });
        await page.waitForTimeout(2000);
        const players = await player.count();
        console.log(`   i after play click: players ${players}, new tab ${popup ? popup.url() : 'none'}`);
        if (popup) await popup.close();
        H.knownDefect(test, ...KD('DEF-THW-VID-1'));
        expect(players + (popup ? 1 : 0), 'a video player (or a video tab) after clicking Play').toBeGreaterThan(0);
    });

    test(T('THW-CNT-003'), async ({ page }) => {
        await B.openPage(page);
        const quote = page.locator('p').filter({ has: page.getByText(/^Meditation is not something we do/) }).first();
        await quote.scrollIntoViewIfNeeded();
        await expect(quote).toContainText('Meditation is not something we do — it is a state we allow the heart to reveal.');
        await expect(page.getByText('- Kamlesh D. Patel (Daaji)', { exact: true })).toBeVisible();
        const text = (await quote.textContent()).trim();
        console.log(`   i quote marks: first "${text[0]}" last "${text[text.length - 1]}"`);
        expect(text[0], 'opening mark').toBe('“');
        H.knownDefect(test, ...KD('DEF-THW-TXT-3'));
        expect(text[text.length - 1], 'closing mark').toBe('”');
    });
});

test.describe('About the Author', () => {
    test(T('THW-CNT-004'), async ({ page }) => {
        test.setTimeout(240000);
        await B.openPage(page);
        const sec = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Kamlesh D. Patel', exact: true }) }).filter({ has: page.locator('p.bio-text') }).last();
        await sec.scrollIntoViewIfNeeded();
        await expect(page.getByRole('heading', { name: 'About the Author', exact: true })).toBeVisible();
        await expect(sec.getByText(/Global Guide of Heartfulness \| Padma Bhushan Awardee \| Environmentalist/)).toBeVisible();
        expect(await sec.locator('p.bio-text').count(), 'biography paragraphs').toBe(3);
        expect(await B.brokenImages(sec), 'broken images (photo / icons)').toEqual([]);
        const links = sec.locator('a[target=_blank]').filter({ has: page.locator('img') });
        expect(await links.count(), 'social icons').toBe(C.DAAJI_SOCIAL.length);
        const failed = [];
        for (const [net, url] of C.DAAJI_SOCIAL) {
            const a = links.filter({ has: page.locator(`img[src*="${{ Facebook: 'fb', X: 'x_', LinkedIn: 'linkedin', Instagram: 'inst' }[net]}"]`) }).first();
            try { await H.verifyNewTab(page, a, url, { timeout: 45000 }); } catch (e) { failed.push(`${net}: ${e.message.split('\n')[0]}`); }
        }
        expect(failed, 'social icons that did not open the profile').toEqual([]);
    });

    test(T('THW-CNT-005'), async ({ page }) => {
        await B.openPage(page);
        const sec = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Joshua Pollock', exact: true }) }).filter({ hasText: 'Follow:' }).filter({ hasText: 'violinist' }).last();
        await sec.scrollIntoViewIfNeeded();
        await expect(sec.getByText('Heartfulness Trainer & Practitioner, United States')).toBeVisible();
        await expect(sec.getByText(/^An accomplished Western classical violinist/)).toBeVisible();
        expect(await B.brokenImages(sec.locator('img[alt="Joshua Pollock"]').locator('xpath=..')), 'photo loaded').toEqual([]);
        const icons = await sec.locator('a').filter({ has: page.locator('img[src*="icon"]') }).evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href'), alt: a.querySelector('img').alt })));
        console.log(`   i Follow icons: ${JSON.stringify(icons)}`);
        expect(icons.length, 'Follow icons').toBeGreaterThan(0);
        H.knownDefect(test, ...KD('DEF-THW-AUTH-1'));
        expect(icons.filter((i) => !/^https?:\/\//.test(i.href || '')).map((i) => i.alt), 'Follow icons without a link').toEqual([]);
        expect(icons.filter((i) => /undefined/.test(i.alt)).map((i) => i.alt), 'broken alt texts').toEqual([]);
    });

    test(T('THW-CNT-006'), async ({ page }) => {
        await B.openPage(page);
        const label = page.getByText(/^Other books by /).first();
        await label.scrollIntoViewIfNeeded();
        const author = (await label.innerText()).replace(/^Other books by\s*/, '').replace(/:\s*$/, '').trim();
        const links = await page.locator('p').filter({ has: page.getByRole('link', { name: 'The Secret Crypt' }) }).or(label.locator('xpath=following::p[1]')).first()
            .getByRole('link').evaluateAll((as) => as.map((a) => ({ text: a.innerText.trim(), href: a.href })));
        const bad = [];
        for (const l of links) {
            const st = await B.status(page, l.href);
            const fits = B.titleWords(l.text).some((w) => l.href.toLowerCase().includes(w));
            console.log(`   i other book "${l.text}" -> ${l.href} (${st})`);
            if (st !== 200) bad.push(`${l.text}: ${l.href} answers ${st}`);
            else if (!fits) bad.push(`${l.text}: links to ${l.href} (another book)`);
        }
        console.log(`   i author shown: "${author}"`);
        expect(links.length, 'other books listed').toBeGreaterThan(0);
        H.knownDefect(test, ...KD('DEF-THW-AUTH-2'));
        expect(author, 'other books are by the co-author').toBe('Joshua Pollock');
        expect(bad, 'other-book links').toEqual([]);
    });
});

test.describe('Themes and Book 2', () => {
    test(T('THW-CNT-007'), async ({ page }) => {
        await B.openPage(page);
        const head = page.getByRole('heading', { name: 'Three conversations, one journey inward' });
        await head.scrollIntoViewIfNeeded();
        const missing = [];
        for (const t of C.TOPICS) {
            const title = page.getByText(t, { exact: true }).first();
            if (!(await title.isVisible())) { missing.push(`${t} (not shown)`); continue; }
            // the description is the rest of the theme's block (title and text sit in nested divs)
            const desc = (await title.evaluate((p) => { let e = p; while (e.parentElement && e.innerText.trim() === p.innerText.trim()) e = e.parentElement; return e.innerText.replace(p.innerText, ''); })).trim();
            if (desc.length < 30) missing.push(`${t} (no description)`);
        }
        console.log(`   i themes missing: ${JSON.stringify(missing)}`);
        expect(missing, 'themes').toEqual([]);
    });

    test(T('THW-CNT-008'), async ({ page }) => {
        await B.openPage(page);
        const sec = page.locator('div').filter({ has: page.getByRole('heading', { name: 'The Heartfulness Way Book 2', exact: true }) }).filter({ has: page.getByRole('link', { name: 'Explore More' }) }).last();
        await sec.scrollIntoViewIfNeeded();
        await expect(sec.getByRole('heading', { name: 'Go beyond understanding. Begin living the wisdom.' })).toBeVisible();
        await expect(sec.getByText(/^The Heartfulness Way introduced millions of readers/)).toBeVisible();
        await expect(sec.getByText(/^Building on the timeless principles of the first book/)).toBeVisible();
        expect(await B.brokenImages(sec), 'cover / arrow images').toEqual([]);
        const more = sec.getByRole('link', { name: 'Explore More' });
        await expect(more).toHaveAttribute('target', '_blank');
        const url = await H.verifyNewTab(page, more, /\/books\/the-heartfulness-way-book/, { timeout: 45000 }); // URL only, tab closed
        console.log(`   i Explore More -> ${url}`);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
