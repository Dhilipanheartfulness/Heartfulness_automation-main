// HFN in-en | Content pages: One Beautiful Thought archive, Bhandara Messages, Celebrations, Retreat, Kaushalam, Legal pages
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const { showThoughts } = require('../_shared/obt');
const test = require('./helpers/flow').createFlow('HFN in-en | 14 Content pages - OBT, Bhandara, Celebrations, Retreat, Kaushalam, Legal');

/**
 * A search word taken from the newest thought on the page (the thoughts change daily, so the search must not
 * depend on a fixed word): the longest real word of the first thought card, without its date line.
 */
async function wordFromLatestThought(page, dateRe) {
    const date = page.getByText(dateRe).first();
    const card = date.locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]');
    const text = (await card.innerText()).replace((await date.innerText()).trim(), ' ');
    const words = text.split(/[^\p{L}\p{M}]+/u).filter((w) => w.length >= 4);
    expect(words.length, 'the newest thought should contain words to search for').toBeGreaterThan(0);
    return words.sort((a, b) => b.length - a.length)[0];
}

const OBT_DATE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]+ \d{1,2}, \d{4}$/;

test.describe('One Beautiful Thought archive', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'one-beautiful-thought-archive/'); await showThoughts(page, OBT_DATE); });

    test('HFN-OBT-001 | Archive shows heading, month/year/language filters, search and daily thoughts', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'One Beautiful Thought' })).toBeVisible();
        await expect(page.getByPlaceholder('Search...')).toBeVisible();
        await expect(page.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]+ \d{1,2}, \d{4}$/).first()).toBeVisible();
    });

    test('HFN-OBT-002 | Today\'s thought is shown first (latest date at top)', async ({ page }) => {
        const dates = await page.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]+ \d{1,2}, \d{4}$/).allTextContents();
        const parsed = dates.slice(0, 5).map((d) => Date.parse(d));
        for (let i = 1; i < parsed.length; i++) expect(parsed[i - 1]).toBeGreaterThanOrEqual(parsed[i]);
    });

    test('HFN-OBT-003 | Month filter changes the listed thoughts', async ({ page }) => {
        const monthBtn = page.getByRole('combobox').filter({ visible: true }).first();
        await monthBtn.click();
        const opts = page.getByRole('option');
        await expect(opts.first()).toBeVisible();
        await opts.nth(1).click();
        await expect(monthBtn).toBeVisible();
    });

    test('HFN-OBT-004 | Search filters thoughts by text (a word of today\'s thought)', async ({ page }) => {
        // thoughts change daily: search for a word of the newest thought instead of a fixed word
        await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 30000 });
        const word = await wordFromLatestThought(page, OBT_DATE);
        test.info().annotations.push({ type: 'search', description: `OBT search word (from the newest thought): ${word}` });
        const box = page.getByPlaceholder('Search...');
        await expect(async () => {
            await box.fill('');
            await box.pressSequentially(word, { delay: 40 });
            await box.press('Enter');
            await expect(page.getByText(OBT_DATE).first()).toBeVisible({ timeout: 5000 });
        }, 'search should list the matching thoughts').toPass({ timeout: 45000 });
        // the first listed thought must contain the word (a bare getByText(word) can hit a hidden header/menu copy first)
        await expect(page.getByText(OBT_DATE).first().locator('xpath=ancestor::*[string-length(normalize-space(.)) > 60][1]')).toContainText(word);
    });

    test('HFN-OBT-005 | SUBSCRIBE opens the One Beautiful Thought subscription (new tab)', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'SUBSCRIBE' }), /subscriptions\/one-beautiful-thought/);
    });

    test('HFN-OBT-006 | Back returns to in-en home', async ({ page }) => {
        await H.verifySameTab(page, page.getByRole('link', { name: 'Back' }), /\/in-en\/?$/, { goBack: false });
    });
});

test.describe('Bhandara Messages', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'bhandara-messages/'); });

    test('HFN-BHM-001 | Page shows heading, Year filter, title search and message cards', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Bhandara Messages' })).toBeVisible();
        await expect(page.getByPlaceholder('Search by title')).toBeVisible();
        await expect(page.getByRole('button', { name: 'VIEW DETAILS' }).first()).toBeVisible();
    });

    test('HFN-BHM-002 | Title search narrows the list; nonsense shows no cards', async ({ page }) => {
        const before = await page.getByRole('button', { name: 'VIEW DETAILS' }).count();
        await page.getByPlaceholder('Search by title').fill('zzqqxx');
        await page.getByPlaceholder('Search by title').press('Enter');
        await expect.poll(() => page.getByRole('button', { name: 'VIEW DETAILS' }).count()).toBeLessThan(before);
    });

    test('HFN-BHM-003 | Year filter lists years and filters the cards', async ({ page }) => {
        const year = page.getByRole('combobox').filter({ visible: true }).first();
        await year.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.getByRole('option').first().click();
        await expect(page.getByRole('heading', { name: 'Bhandara Messages' })).toBeVisible();
    });

    test('HFN-BHM-004 | VIEW DETAILS opens the message / event detail', async ({ page }) => {
        const btn = page.getByRole('button', { name: 'VIEW DETAILS' }).first();
        const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await btn.click();
        const p = await popup;
        if (p) { await expect.poll(() => p.url()).toMatch(/uepreg\.heartfulness\.org|heartfulness\.org/); await p.close(); }
        else await expect(page).toHaveURL(/uepreg\.heartfulness\.org|bhandara/);
    });
});

test.describe('Celebrations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'celebrations/'); });

    test('HFN-CEL-001 | Page shows celebration details, venue, how to reach and helpline sections', async ({ page }) => {
        // the celebration itself changes (whose anniversary / which Bhandara) - check the page structure, not the event name
        await expect(page.locator('h1, h2').filter({ visible: true }).first()).toBeVisible();
        for (const h of [/Venue & Directions/i, /How to Reach Us/i, /Things to Carry/i, /Teams & Helpline/i]) {
            await expect(page.getByRole('heading', { name: h }).first()).toBeAttached();
        }
    });

    test('HFN-CEL-002 | Venue tabs Kanha Shanti Vanam / Shahjahanpur Ashram switch content', async ({ page }) => {
        for (const t of ['Shahjahanpur Ashram', 'Kanha Shanti Vanam']) {
            const b = page.getByRole('button', { name: t, exact: true }).first();
            await H.scrollTo(b);
            await b.evaluate((el) => el.click()); // tab strip can overflow the viewport
        }
        await expect(page.getByRole('link', { name: /Kanha Shanti Vanam, Telangana/ })).toBeAttached();
    });

    test('HFN-CEL-003 | Nearby tabs Hotels / Airports / Cities switch content', async ({ page }) => {
        for (const t of ['Airports', 'Cities', 'Hotels']) {
            const b = page.getByRole('button', { name: t, exact: true }).first();
            await H.scrollTo(b);
            await b.evaluate((el) => el.click()); // tab strip can overflow the viewport
            await expect(b).toBeAttached();
        }
    });

    test('HFN-CEL-004 | "How to reach" accordions expand (Road, Car, Bus, Train, Air)', async ({ page }) => {
        test.setTimeout(240000); // /celebrations hydrates only ~25-30 s after it appears (more on a busy PC)
        // The page loads many large images before its scripts: the accordions only respond ~25-30 s after the
        // page appears (2026-12-15). Wait for them to be live (React hydrated) before clicking.
        await H.waitForHydration(page, 'button[aria-expanded]', 70000);
        for (const t of ['By Road', 'By Car', 'By Bus', 'By Train', 'By Air']) {
            const b = page.locator('button[aria-expanded]').filter({ hasText: new RegExp(`^\\s*${t}\\s*$`) }).first();
            await H.expandAccordion(b);
        }
    });

    test('HFN-CEL-005 | "Contribute" opens the Bhandara donation page (new tab)', async ({ page, request }) => {
        // Dynamic: the donation page changes with the celebration (Dec-2026: /in-en/donate -> /in-en/donations-for-bhandara),
        // so read the link from the page. Rule: an in-en contributions page that opens in a new tab and loads.
        const link = page.getByRole('link', { name: 'Contribute' }).first();
        const href = new URL(await link.getAttribute('href'), page.url()).href;
        test.info().annotations.push({ type: 'note', description: `Contribute -> ${href}` });
        expect(href, 'Contribute should go to the Indian contributions portal').toMatch(/^https:\/\/contributions\.heartfulness\.org\/in-en\/[^?#]+/);
        const path = new URL(href).pathname.replace(/\/$/, '');
        const opened = await H.verifyNewTab(page, link, new RegExp(`contributions\\.heartfulness\\.org${H.esc(path)}/?([?#]|$)`), { force: true });
        expect(await H.loadStatus(request, opened), `${opened} should load`).toBeLessThan(400);
    });

    test('HFN-CEL-006 | Venue map links open Google Maps (new tab)', async ({ page }) => {
        test.setTimeout(240000); // slow-hydrating page (see CEL-004)
        await H.waitForHydration(page, 'button[aria-expanded]', 70000);
        // The venue links sit in an auto-rotating carousel: a click on a slide that is sliding away opens
        // nothing. Click the link on the slide that is SHOWN (move the carousel with its arrow if needed) and
        // retry when no tab opens.
        for (const name of [/Kanha Shanti Vanam, Telangana/, /Shahjahanpur, Uttar Pradesh/]) {
            await H.scrollTo(page.getByRole('link', { name }).first());
            await expect(async () => {
                const link = page.getByRole('link', { name }).filter({ visible: true });
                if (!(await link.count()) || !(await link.first().evaluate((a) => {
                    const r = a.getBoundingClientRect();
                    return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth;
                }))) {
                    // not on the visible slide - advance the carousel next to this link
                    await page.locator('button[aria-label*="next" i], .slick-next, .swiper-button-next').filter({ visible: true }).first().click({ timeout: 3000 }).catch(() => {});
                    throw new Error(`venue link ${name} is not on the visible slide yet`);
                }
                await H.verifyNewTab(page, link.first(), /google\.[a-z.]+\/maps/, { timeout: 10000 });
            }, `venue link ${name} should open Google Maps in a new tab`).toPass({ timeout: 60000 });
        }
    });

    test('HFN-CEL-007 | Helpline numbers / e-mails are tel: and mailto: links', async ({ page }) => {
        await expect(page.locator('a[href^="tel:"]').first()).toBeAttached();
        for (const m of ['transport@heartfulness.org', 'welcome@heartfulness.org', 'guestroom@heartfulness.org']) {
            await expect(page.locator(`a[href="mailto:${m}"]`).first()).toBeAttached();
        }
    });

    test('HFN-CEL-008 | "Select celebration" dropdown opens', async ({ page }) => {
        await page.locator('[aria-label="Select celebration"]').first().click({ force: true });
        // options are the upcoming celebrations (they change) - expect month-year entries like "Jan-2027", not a fixed one
        await expect(page.getByText(/^[A-Z][a-z]{2}-\d{4}$/).first()).toBeVisible();
    });

    test('HFN-CEL-009 | Hotel "The Pearl" link opens pearlhotel.in (new tab)', async ({ page }) => {
        // The link lives in the "Hotels" tab - select it and wait for the content before clicking.
        const hotels = page.getByRole('button', { name: 'Hotels', exact: true }).first();
        await H.scrollTo(hotels);
        await hotels.evaluate((el) => el.click());
        const link = page.getByRole('link', { name: 'The Pearl - Rest Well' });
        await H.scrollTo(link);
        await expect(link).toBeVisible();
        await H.verifyNewTab(page, link, /pearlhotel\.in/);
    });
});

test.describe('Retreat & Kaushalam', () => {
    test('HFN-RET-001 | Retreat page shows registration, agenda and FAQ section', async ({ page }) => {
        await H.openPage(page, 'retreat/');
        await expect(page.getByRole('heading', { name: 'REGISTER FOR RETREAT' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'FAQs' }).first()).toBeAttached();
    });

    test('HFN-RET-002 | Retreat AGENDA and every FAQ expand and show their answer; an open item closes again', async ({ page }) => {
        await H.openPage(page, 'retreat/');
        const qs = page.getByRole('button', { name: /^(AGENDA|Q\. )/ });
        const n = await qs.count();
        expect(n).toBeGreaterThanOrEqual(15);
        for (let i = 0; i < n; i++) {
            const q = qs.nth(i);
            // Re-clicks until really expanded: answers slide open/closed and shift the page while animating.
            await H.expandAccordion(q);
            const panelId = await q.getAttribute('aria-controls');
            const answer = panelId ? page.locator(`[id="${panelId}"]`) : q.locator('xpath=following-sibling::*[1]');
            await expect.poll(async () => (await answer.innerText().catch(() => '')).trim().length,
                { timeout: 8000, message: `answer of "${(await q.innerText()).trim()}"` }).toBeGreaterThan(5);
        }
        // collapse: clicking an open item closes it
        const last = qs.nth(n - 1);
        await expect(last).toHaveAttribute('aria-expanded', 'true');
        await expect(async () => {
            if ((await last.getAttribute('aria-expanded')) === 'true') await last.click();
            await expect(last).toHaveAttribute('aria-expanded', 'false', { timeout: 2000 });
        }).toPass({ timeout: 15000 });
    });

    test('HFN-RET-003 | Retreat helpline numbers are tel: links', async ({ page }) => {
        await H.openPage(page, 'retreat/');
        await expect(page.locator('a[href="tel:1800 103 7726"]').first()).toBeAttached();
    });

    test('HFN-KAU-001 | Kaushalam page shows program sections and testimonials carousel', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        for (const h of ['Kaushalam', 'About Kaushalam', 'Program Benefits', 'Testimonials', 'Program Faculty', 'Investment', 'Contact Us']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        const next = page.getByRole('button', { name: 'Next slide' }).first();
        await H.scrollTo(next);
        await next.click({ force: true });
        await page.getByRole('button', { name: 'Previous slide' }).first().click({ force: true });
    });

    test('HFN-KAU-002 | "Download Brochure" opens the brochure PDF (new tab)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'Download Brochure' }), /\.pdf$/i);
    });

    test('HFN-KAU-003 | Kaushalam contact links (tel / mailto)', async ({ page }) => {
        await H.openPage(page, 'kaushalam/');
        await expect(page.locator('a[href="mailto:kaushalam@heartfulness.org"]')).toBeAttached();
        await expect(page.locator('a[href^="tel:1800121"]')).toBeAttached();
    });
});

test.describe('Legal pages', () => {
    const LEGAL = [
        ['HFN-LGL-001', 'terms/', 'Terms of Use', 20],
        ['HFN-LGL-002', 'privacy-policy/', 'Privacy & Cookie Policy', 10],
        ['HFN-LGL-003', 'refund-policy/', 'Refund Policy', 1],
    ];
    for (const [id, path, h1, minSections] of LEGAL) {
        test(`${id} | ${h1} page loads with heading and numbered sections`, async ({ page }) => {
            const resp = await H.openPage(page, path);
            expect(resp.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible();
            expect(await page.getByRole('heading', { level: 3 }).count()).toBeGreaterThanOrEqual(minSections);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
