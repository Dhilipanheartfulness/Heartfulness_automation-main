// HFN no-en | Explore > Heartfulness Initiatives: section navigation, search, EVERY offering card (button + title link),
// EVERY card video, FAQ, "Explore all offerings", "Plan your visit" and a link audit of all sections.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// New tabs are opened, their URL + page load verified, then closed - the flow stays on the Initiatives page.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-en | 11 Initiatives - every card, video, FAQ and link');

const PATH = 'heartfulness-initiatives/';

// Every offering card: [section id, card heading, button text, expected new-tab URL, nth card with that heading]
// Known defects on a card button: heading -> [id, text]
const CARD_DEFECTS = {
    'Retreat Programmes': ['DEF-NOEN-INI-1', 'Initiatives > Retreat Programmes "Explore retreats" opens the US page heartfulness.org/us/retreat/ instead of a no-en page (/no-en/retreat/ does not exist; the no-en retreat page is /no-en/wellness-retreats/)'],
};

const CARDS = [
    ['row_deepen', 'Connect to Self', 'Begin', /heartfulness\.org\/no-en\/heartfulness-practices/],
    ['row_deepen', 'Masterclasses', 'Start learning', /heartfulness\.org\/no-en\/masterclass/],
    ['row_deepen', 'Heartfulness App', 'Download the app', /heartfulness\.app\.link|play\.google\.com|apps\.apple\.com/],
    ['row_deepen', 'HeartSpots', 'Find a HeartSpot', /heartfulness\.org\/no-en\/heartspots/],
    ['row_deepen', 'Retreat Programmes', 'Explore retreats', /heartfulness\.org\/no-en\/retreat/],
    ['row_deepen', 'Udemy Classes', 'Know more', /daaji\.org\/masterclass/],
    ['row_wellness', 'Ayurveda', 'Know more', /wellnessbyheartfulness\.com\/integratedapproach\/ayurveda/],
    ['row_wellness', 'Naturopathy', 'Know more', /wellnessbyheartfulness\.com\/integratedapproach\/naturopathy/],
    ['row_wellness', 'Homeopathy', 'Know more', /wellnessbyheartfulness\.com\/integratedapproach\/others/],
    ['row_wellness', 'Yoga', 'Explore yoga', /yogaacademy\.heartfulness\.org/],
    ['row_wellness', 'Quantum Healing', 'Learn more', /wellnessbyheartfulness\.com\/integratedapproach\/others/],
    ['row_wellness', 'Physiotherapy', 'Book a consultation', /wellnessbyheartfulness\.com\/integratedapproach\/physiotheraphy/],
    ['row_wellness', 'Polarity for Energy Balancing', 'Know more', /wellnessbyheartfulness\.com\/integratedapproach\/others/],
    ['row_sustainable', 'Organic Farming', 'Explore', /heartfulness\.org\/kanha\/green-initiatives/],
    ['row_sustainable', 'Hydroponics', 'Know more', /heartfulness\.org\/magazine\/hydroponics/],
    ['row_sustainable', 'Heartyculture Biochar', 'Learn more', /biochar\.heartyculture\.com/],
    ['row_sustainable', 'Heartyculture Nursery', 'Visit the nursery', /heartyculturenursery\.com/],
    ['row_programmes', 'Pause. Connect. Reflect.', 'Explore programmes', /heartfulness\.org\/magazine\/art-of-pausing/],
    ['row_programmes', 'Heartful Communication', 'Start learning', /heartfulness\.org\/heartful-communication/],
    ['row_programmes', 'Kaushalam', 'Know more', /heartfulness\.org\/no-en\/kaushalam/],
    ['row_programmes', 'Heartful Adizes Leadership Foundations', 'Explore the programme', /hileadership\.org/],
    ['row_programmes', 'Contemplate Meditate Evolve', 'Know more', /heartfulnessinstitute\.org\/healthcare/],
    ['row_programmes', 'Heartfulness at Work', 'Know more', /heartfulness\.org\/heartfulness-at-work/],
    ['row_programmes', 'Heartfulness Kanha', 'Know more', /heartfulness\.org\/kanha/],
    ['row_education', 'Heartfulness International School', 'Visit school website', /his\.edu\.in/, 0],
    ['row_education', 'Heartfulness International School', 'Know more', /his\.edu\.in/, 0],
    ['row_education', 'Kanha Coaching Centre', 'Enquire now', /kanhacc\.com/],
    ['row_education', 'Heartfulness International Sports Academy', 'Explore HISA', /sports\.heartfulness\.org/],
    ['row_education', 'Shantaben International Cricket Academy for Girls', 'Enquire now', /sports\.heartfulness\.org\/facilities\/cricket/],
    ['row_education', 'Heartfulness Students', 'Know more', /heartfulness\.org\/education\/heartfulness-research-centre/],
    ['row_education', 'Heartfulness Teachers', 'Know more', /heartfulness\.org\/education\/heartfulness-research-centre/],
    ['row_education', 'Heartfulness Learning Platform', 'Know more', /learning\.heartfulness\.org/],
    ['row_education', 'Heartfulness Green', 'Know more', /greenheartfulnessrun\.com/],
];

// Cards with a video ("Play video: <name>") and the YouTube title expected for that card.
// Retreat Programmes and Contemplate Meditate Evolve currently play the Kaushalam video (DEF-NOEN-INI-3).
const VIDEOS = [
    ['Masterclasses', /Masterclass/i],
    ['Retreat Programmes', /Retreat/i, 'DEF-NOEN-INI-3'],
    ['Udemy Classes', /Udemy/i],
    ['Kaushalam', /K(a|o)ushalam/i],
    ['Contemplate Meditate Evolve', /Contemplate|Meditat|Evolve|Healthcare/i, 'DEF-NOEN-INI-3'],
    ['Heartfulness Students', /S Connect|Student/i],
    ['Heartfulness Teachers', /Teacher/i],
    ['Heartfulness Green', /Kanha|Green|Nature/i],
];

/** Title of a YouTube video (via YouTube oEmbed), or '' if unavailable. */
async function youtubeTitle(request, src) {
    const id = (String(src).match(/embed\/([^?&/]+)/) || [])[1];
    if (!id) return '';
    const r = await request.get(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { failOnStatusCode: false }).catch(() => null);
    return r && r.ok() ? (await r.json()).title : '';
}

const SECTIONS = [
    ['row_deepen', 'Deepen your experience'],
    ['row_wellness', 'Wellness by Heartfulness'],
    ['row_sustainable', 'Sustainable living'],
    ['row_programmes', 'Programmes and workshops'],
    ['row_education', 'Education and sports'],
];

/** Button link of a card: the nth link with that text whose card heading matches. */
async function cardButton(page, section, heading, buttonText, nth = 0) {
    const links = page.locator(`#${section}`).getByRole('link', { name: buttonText, exact: true });
    const n = await links.count();
    let found = -1;
    for (let i = 0; i < n; i++) {
        const h = await links.nth(i).evaluate((a) => { let p = a; for (let k = 0; k < 8 && p; k++) { p = p.parentElement; const hh = p && p.querySelector('h3'); if (hh) return hh.innerText.trim(); } return ''; });
        if (h === heading && ++found === nth) return links.nth(i);
    }
    throw new Error(`Button "${buttonText}" of card "${heading}" not found in #${section}`);
}

// ======================================================================================
test.describe('Initiatives - page, navigation, search, FAQ', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.loadLazyContent(page); });

    test('HFN-NOEN-INI-001 | Page shows hero and all main sections', async ({ page }) => {
        for (const h of ['Explore. Experience. Evolve.', 'Find your Heartfulness experience', 'Deepen your experience', 'Wellness by Heartfulness', 'Programmes and workshops', 'Education and sports']) {
            await expect(page.getByRole('heading', { name: h }).first()).toBeAttached();
        }
    });

    const NAV = [['Deepen your experience', 'row_deepen'], ['Wellness by Heartfulness', 'row_wellness'], ['Programmes and workshops', 'row_programmes'], ['Education and sports', 'row_education']];
    for (const [name, anchor] of NAV) {
        test(`HFN-NOEN-INI-002 | Section navigation "${name}" jumps to #${anchor}`, async ({ page }) => {
            const link = page.locator(`a[href$="#${anchor}"]`).first();
            await link.click({ force: true });
            await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
            await expect(page.locator(`#${anchor}`)).toBeInViewport({ ratio: 0.05 });
        });
    }

    test('HFN-NOEN-INI-003 | Search offerings filters the cards', async ({ page }) => {
        const box = page.getByPlaceholder('Search offerings…');
        await box.fill('Ayurveda');
        await expect(page.getByRole('heading', { name: 'Ayurveda' }).first()).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Hydroponics', exact: true })).toBeHidden();
    });

    test('HFN-NOEN-INI-004 | Search with no match hides the cards; clearing restores them', async ({ page }) => {
        const box = page.getByPlaceholder('Search offerings…');
        await box.fill('zzqqxx');
        await expect(page.getByRole('heading', { name: 'Ayurveda' })).toBeHidden();
        await box.fill('');
        await expect(page.getByRole('heading', { name: 'Ayurveda' }).first()).toBeVisible();
    });

    test('HFN-NOEN-INI-007 | FAQ: each of the 7 questions expands and shows its answer', async ({ page }) => {
        for (const q of ['How do I choose the right programme?', 'Are Heartfulness programmes available online?', 'Do I need previous experience?', 'How can I register?', 'Are the programmes free?', 'Where can I find programme dates?', 'Can I open an offering on my phone?']) {
            const btn = page.getByRole('button', { name: q });
            await H.expandAccordion(btn); // single-open accordion
            // The answer is the element right after the question's heading (aria-controls ids are not reliable here).
            const answer = btn.locator('xpath=ancestor::h3[1]/following-sibling::*[1]');
            await expect(answer).toBeVisible({ timeout: 8000 });
            await expect.poll(async () => (await answer.innerText()).trim().length, { timeout: 8000, message: `answer to "${q}"` }).toBeGreaterThan(20);
        }
    });

    test('HFN-NOEN-INI-010 | "Send an enquiry" is a mailto: link', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'Send an enquiry' })).toHaveAttribute('href', /^mailto:info@heartfulness\.org/);
    });

    test('HFN-NOEN-INI-012 | "Explore all offerings" jumps to the Deepen your experience section', async ({ page }) => {
        const link = page.getByRole('link', { name: 'Explore all offerings' }).first();
        // Lazy-loaded sections above can shift the link out of view between scroll and click: retry both.
        await expect(async () => {
            await H.scrollTo(link);
            await link.click({ timeout: 5000 });
            await expect(page).toHaveURL(/#row_deepen$/, { timeout: 5000 });
        }, '"Explore all offerings" should jump to #row_deepen').toPass({ timeout: 45000 });
        await expect(page.locator('#row_deepen')).toBeInViewport({ ratio: 0.05 });
    });

    test('HFN-NOEN-INI-013 | "Plan your visit" opens Heartfulness Kanha (new tab, page loads, closed)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'Plan your visit' });
        // Lazy-loaded sections above can shift the link between scroll and click (click opens nothing): retry.
        let url;
        await expect(async () => {
            await H.scrollTo(link);
            await expect(link).toBeInViewport({ timeout: 5000 });
            url = await H.verifyNewTab(page, link, /heartfulness\.org\/kanha/, { timeout: 15000 });
        }, '"Plan your visit" should open Kanha in a new tab').toPass({ timeout: 60000 });
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-NOEN-INI-011 | Link audit: every offering link in every section responds (HTTP < 400)', async ({ page, request }) => {
        const hrefs = await page.locator(SECTIONS.map(([id]) => `#${id} a[href^="http"]`).join(', ') + ', #row_kanha a[href^="http"]')
            .evaluateAll((as) => [...new Set(as.map((a) => a.href.trim()))]);
        expect(hrefs.length).toBeGreaterThan(25);
        test.setTimeout(240000); // ~30 external links; slow hosts under parallel load
        const broken = [];
        const toCheck = hrefs.filter((u) => !H.BOT_PROTECTED.test(u));
        for (let i = 0; i < toCheck.length; i += 4) { // 4 concurrent requests at a time
            await Promise.all(toCheck.slice(i, i + 4).map(async (u) => {
                const s = await H.linkStatus(request, u);
                if (s >= 400) broken.push({ s, u });
            }));
        }
        test.info().annotations.push({ type: 'broken-links', description: broken.map((b) => `${b.s} ${b.u}${H.KNOWN_BROKEN[b.u] ? ' (' + H.KNOWN_BROKEN[b.u] + ')' : ''}`).join(' | ') || 'none' });
        expect(broken.filter((b) => !H.KNOWN_BROKEN[b.u]).map((b) => `${b.s} ${b.u}`), 'NEW broken offering links').toEqual([]);
    });
});

// ======================================================================================
test.describe('Initiatives - every card button (new tab)', () => {
    test.beforeEach(async ({ page }) => {
        if (!/\/no-en\/heartfulness-initiatives/.test(page.url())) { await H.openPage(page, PATH); await H.loadLazyContent(page); }
    });

    CARDS.forEach(([section, heading, buttonText, url, nth = 0], i) => {
        const defect = CARD_DEFECTS[heading];
        test(`HFN-NOEN-INI-${101 + i} | ${heading} > "${buttonText}" opens in a new tab (URL + page load verified, closed)${defect ? ' [' + defect[0] + ']' : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect[0], defect[1]);
            const btn = await cardButton(page, section, heading, buttonText, nth);
            await H.scrollTo(btn);
            await expect(btn).toHaveAttribute('target', '_blank');
            // normal click: Playwright waits until nothing (e.g. the sticky section bar) covers the button
            const opened = await H.verifyNewTab(page, btn, url);
            if (!H.BOT_PROTECTED.test(opened)) expect(await H.loadStatus(page.request, opened), `${heading} page should load`).toBeLessThan(400);
            test.info().annotations.push({ type: 'link', description: `${heading} > ${buttonText} -> ${opened}` });
            await expect(page).toHaveURL(/\/no-en\/heartfulness-initiatives/); // flow continues on the Initiatives page
        });
    });
});

// ======================================================================================
test.describe('Initiatives - card title links (same tab)', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.loadLazyContent(page); });

    SECTIONS.forEach(([section, name], i) => {
        test(`HFN-NOEN-INI-0${40 + i} | ${name}: every card title link opens in the same tab and goes where its button goes`, async ({ page }) => {
            // Group every link of the section by the heading of its card (nearest h3 when walking up).
            // Title links = same-tab links; buttons = new-tab (_blank) links of the same card.
            const pairs = await page.locator(`#${section}`).evaluate((sec) => {
                const cardOf = (a) => { let p = a; for (let k = 0; k < 8 && p; k++) { p = p.parentElement; const h = p && p.querySelector('h3'); if (h) return h.innerText.trim(); } return ''; };
                const groups = {};
                for (const a of sec.querySelectorAll('a[href^="http"]')) {
                    const c = cardOf(a); if (!c) continue;
                    (groups[c] = groups[c] || { titles: [], buttons: [] })[a.target === '_blank' ? 'buttons' : 'titles'].push(a.href.trim());
                }
                const out = [];
                for (const [card, g] of Object.entries(groups)) {
                    for (const t of g.titles) out.push({ card, titleHref: t, titleTarget: '', buttonHrefs: g.buttons });
                }
                return out;
            });
            expect(pairs.length, `${name}: cards with a title link`).toBeGreaterThan(0);
            const problems = [];
            for (const p of pairs) {
                const norm = (u) => u.replace(/\/$/, '');
                if (!p.buttonHrefs.length) problems.push(`${p.card}: title link but no button`);
                else if (!p.buttonHrefs.map(norm).includes(norm(p.titleHref))) problems.push(`${p.card}: title -> ${p.titleHref} but button -> ${p.buttonHrefs.join(', ')}`);
                if (!H.BOT_PROTECTED.test(p.titleHref)) {
                    const s = await H.linkStatus(page.request, p.titleHref);
                    if (s >= 400) problems.push(`${p.card}: title link ${p.titleHref} -> HTTP ${s}`);
                }
            }
            test.info().annotations.push({ type: 'link', description: `${name}: ${pairs.length} title links checked` + (problems.length ? ' | ' + problems.join(' | ') : '') });
            expect(problems, `${name}: title link problems`).toEqual([]);
        });
    });
});

// ======================================================================================
test.describe('Initiatives - every card video', () => {
    test.beforeEach(async ({ page }) => {
        if (!/\/no-en\/heartfulness-initiatives/.test(page.url())) { await H.openPage(page, PATH); await H.loadLazyContent(page); }
    });

    VIDEOS.forEach(([name, expectedTitle, defect], i) => {
        test(`HFN-NOEN-INI-0${50 + i} | "${name}" video opens in the pop-up, is the RIGHT video and PLAYS, then the pop-up closes${defect ? ` [${defect}]` : ''}`, async ({ page }) => {
            const btn = page.getByRole('button', { name: `Play video: ${name}` });
            await H.scrollTo(btn);
            const player = page.getByRole('dialog').filter({ visible: true }).first();
            await expect(async () => { // the pulsing play button sometimes ignores the first click
                if (!(await player.isVisible())) await btn.evaluate((el) => el.click());
                await expect(player).toBeVisible({ timeout: 4000 });
            }).toPass({ timeout: 20000 });
            const src = await H.expectYouTubePlays(page, player); // this pop-up's video: plays (time advances), then paused
            const title = await youtubeTitle(page.request, src);
            test.info().annotations.push({ type: 'video', description: `${name}: ${src.split('?')[0]} "${title}"` });
            // close with the X button (the pop-up has no accessible label for it)
            await player.locator('button').first().click();
            await expect(page.getByRole('dialog').filter({ visible: true })).toHaveCount(0);
            // finally: the video must be the one that belongs to this card
            if (defect && !expectedTitle.test(title)) H.knownDefect(test, defect, `${name} card plays another card's video ("${title}")`);
            expect(title, `${name} should play its own video`).toMatch(expectedTitle);
        });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
