// HFN Books - The Heartfulness Way | 03 Carousels: Endorsement and Continue your journey with Daaji.
// Every pagination control (<-, ->, every dot) on desktop and phone; every book / audiobook link opened in a new tab -
// the URL is checked and the tab closed (the book pages are not tested). Counts are read from the page, never hard-coded.
const { expect } = require('@playwright/test');
const B = require('./thw');
const { H, C, T, KD } = B;
const test = require('../../Heartfulness.org/_shared/flow').createFlow('Books | The Heartfulness Way | 03 Carousels');
test.use({ actionTimeout: 15000 });

async function open(page, heading) {
    await B.openPage(page);
    const sec = B.section(page, heading);
    await B.ready(sec);
    return sec;
}

/**
 * Click -> from the first position until the carousel stops moving (or -> gets disabled), then <- once.
 * Checks on the way: each -> moves exactly one slide; the active dot = the position; every slide is shown.
 * Returns { positions: [visible names per position], first: start state, last: state at the end }.
 * strictEnds: <- disabled at the start and -> disabled at the end (the book carousel does this).
 */
async function walkArrows(sec, { label, strictEnds }) {
    let s = await B.ready(sec);
    const first = s;
    const per = s.visible.length;
    expect(per, `${label}: slides visible at once`).toBeGreaterThan(0);
    expect(s.visible[0], `${label}: starts at the first slide`).toBe(s.all[0]);
    expect(s.active, `${label}: dot 1 active at the start`).toBe(0);
    if (strictEnds) expect(s.prev, `${label}: <- disabled at the start`).toBe(false);
    const positions = [s.visible];
    for (let i = 0; i < s.all.length + 1; i++) {
        if (!s.next) break;
        const before = s;
        s = await B.clickAndSettle(sec, B.nextBtn(sec));
        if (s.visible.join('|') === before.visible.join('|')) break; // -> did nothing (end reached)
        const n = positions.length;
        expect(s.visible[0], `${label}: -> moves one slide (position ${n + 1})`).toBe(s.all[n]);
        expect(s.active, `${label}: active dot at position ${n + 1}`).toBe(n);
        positions.push(s.visible);
    }
    const seen = new Set(positions.flat());
    console.log(`   i ${label}: ${s.all.length} slides, ${per} visible, ${positions.length} positions, ${s.dots} dots`);
    expect(s.all.filter((x) => !seen.has(x)), `${label}: slides never shown`).toEqual([]);
    expect(positions.length, `${label}: positions = slides - visible + 1`).toBe(s.all.length - per + 1);
    expect(s.dots, `${label}: one dot per position`).toBe(positions.length);
    expect(s.visible[s.visible.length - 1], `${label}: last slide shown at the end`).toBe(s.all[s.all.length - 1]);
    if (strictEnds) expect(s.next, `${label}: -> disabled at the end`).toBe(false);
    const last = s;
    // <- goes back one position
    if (positions.length > 1) {
        await expect(B.prevBtn(sec)).toBeEnabled();
        await B.prevBtn(sec).click();
        const back = await B.moved(sec, last, `${label}: <- moves back`);
        expect(back.visible, `${label}: <- shows the previous position`).toEqual(positions[positions.length - 2]);
        expect(back.active, `${label}: active dot after <-`).toBe(positions.length - 2);
    }
    return { positions, first, last };
}

/** Click every dot (and dot 1 again at the end): dot n shows position n, only dot n is active; arrows follow when strictEnds. */
async function walkDots(sec, { label, strictEnds }) {
    const s0 = await B.ready(sec);
    const per = s0.visible.length;
    const order = [...Array(s0.dots).keys()].slice(1).concat(0); // 2 .. last, then 1
    for (const d of order) {
        const s = await B.clickAndSettle(sec, B.dots(sec).nth(d));
        const start = Math.min(d, s.all.length - per);
        expect(s.visible[0], `${label}: dot ${d + 1} shows its slide`).toBe(s.all[start]);
        expect(s.active, `${label}: dot ${d + 1} is the active dot`).toBe(d);
        if (strictEnds) {
            expect(s.prev, `${label}: <- on dot ${d + 1}`).toBe(d > 0);
            expect(s.next, `${label}: -> on dot ${d + 1}`).toBe(d < s0.dots - 1);
        }
    }
    console.log(`   i ${label}: ${s0.dots} dots checked`);
}

test.describe('Endorsement', () => {
    test(T('THW-END-001'), async ({ page }) => {
        const sec = await open(page, C.SEC.endorsement);
        const cards = await B.slides(sec).evaluateAll((list) => list.map((el) => ({
            name: (el.querySelector('h3') || {}).innerText?.trim(), role: (el.querySelector('h3 + p') || {}).innerText?.trim(),
            quote: [...el.querySelectorAll('p')].map((p) => p.innerText.trim()).find((t) => /^".+"$/s.test(t)) })));
        console.log(`   i endorsers: ${cards.map((c) => c.name).join(', ')}`);
        expect(cards.length, 'endorsement cards').toBeGreaterThan(0);
        cards.forEach((c, i) => {
            expect(c.name, `card ${i + 1} name`).toBeTruthy();
            expect(c.role, `${c.name}: role`).toBeTruthy();
            expect(c.quote, `${c.name}: quote in quotation marks`).toBeTruthy();
        });
        // photos: walk to the end so every card has been on screen
        for (let i = 0; i < cards.length; i++) { await B.nextBtn(sec).click(); await page.waitForTimeout(300); }
        expect(await B.brokenImages(sec), 'endorser photos not loaded').toEqual([]);
    });

    test(T('THW-END-002'), async ({ page }) => {
        const sec = await open(page, C.SEC.endorsement);
        await walkArrows(sec, { label: 'Endorsement', strictEnds: false });
    });

    test(T('THW-END-003'), async ({ page }) => {
        const sec = await open(page, C.SEC.endorsement);
        await walkDots(sec, { label: 'Endorsement', strictEnds: false });
    });

    test(T('THW-END-004'), async ({ page }) => {
        const sec = await open(page, C.SEC.endorsement);
        const s0 = await B.ready(sec);
        const end = await B.clickAndSettle(sec, B.dots(sec).last());
        expect(end.visible[end.visible.length - 1], 'last endorser shown').toBe(end.all[end.all.length - 1]);
        const after = end.next ? await B.clickAndSettle(sec, B.nextBtn(sec)) : end;
        console.log(`   i first slide: <- ${s0.prev ? 'enabled' : 'disabled'}; last slide: -> ${end.next ? 'enabled' : 'disabled'}${end.next ? (after.visible.join() === end.visible.join() ? ' (click does nothing)' : ' (moves)') : ''}`);
        H.knownDefect(test, ...KD('DEF-THW-CAR-1'));
        expect(s0.prev, '<- disabled on the first slide').toBe(false);
        expect(end.next, '-> disabled on the last slide').toBe(false);
    });
});

test.describe('Continue your journey - paging', () => {
    test(T('THW-JRN-001'), async ({ page }) => {
        const sec = await open(page, C.SEC.journey);
        await walkArrows(sec, { label: 'Books', strictEnds: true });
    });

    test(T('THW-JRN-002'), async ({ page }) => {
        const sec = await open(page, C.SEC.journey);
        await walkDots(sec, { label: 'Books', strictEnds: true });
    });

    test(T('THW-JRN-003'), async ({ page }) => {
        const sec = await open(page, C.SEC.journey);
        for (let d = 0; d < await B.dots(sec).count(); d++) { await B.dots(sec).nth(d).click(); await page.waitForTimeout(400); }
        const cards = await B.slides(sec).evaluateAll((list) => list.map((el) => {
            const star = el.querySelector('img[alt=Star]');
            const cover = [...el.querySelectorAll('img')].find((i) => i.alt && !['Star', 'Audio'].includes(i.alt));
            return { title: (el.querySelector('h3') || {}).innerText?.trim(), cover: !!cover && cover.complete && cover.naturalWidth > 0,
                rating: star ? (star.nextElementSibling || {}).innerText?.trim() ?? '' : null };
        }));
        console.log(`   i books: ${cards.map((c) => `${c.title} (${c.rating})`).join(', ')}`);
        expect(cards.length, 'book cards').toBeGreaterThan(0);
        expect(cards.filter((c) => !c.title).length, 'cards without a title').toBe(0);
        expect(cards.filter((c) => !c.cover).map((c) => c.title), 'covers not loaded').toEqual([]);
        H.knownDefect(test, ...KD('DEF-THW-RAT-1'));
        expect(cards.filter((c) => c.rating !== null && !(Number(c.rating) >= 1 && Number(c.rating) <= 5)).map((c) => `${c.title}: "${c.rating}"`), 'empty / invalid ratings').toEqual([]);
    });
});

test.describe('Continue your journey - book links', () => {
    test(T('THW-JRN-004'), async ({ page }) => {
        test.setTimeout(420000);
        const sec = await open(page, C.SEC.journey);
        const s = await B.ready(sec);
        const opened = [];
        const bad = [];
        for (let i = 0; i < s.all.length; i++) {
            const title = s.all[i];
            await B.dots(sec).nth(Math.min(i, s.dots - 1)).click(); // bring the book on screen
            await page.waitForTimeout(700);
            const cover = B.slides(sec).nth(i).getByRole('link').filter({ has: page.getByRole('img', { name: title, exact: true }) });
            const href = await cover.getAttribute('href');
            const fits = B.titleWords(title).some((w) => href.toLowerCase().includes(w));
            // Spiritual Anatomy has no Books-app page: its page is heartfulness.org/spiritual-anatomy (as on the books list - OBS-BK-5)
            if (!/\/books\/[a-z0-9-]+\/?$|heartfulness\.org\/spiritual-anatomy\/?$/.test(href) || !fits) { bad.push(`${title}: ${href} is not its book page`); continue; }
            try {
                const url = await B.linkTo(cover, new RegExp(href.replace(/^https?:\/\//, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))); // link checked, not opened
                opened.push({ title, url });
            } catch (e) { bad.push(`${title}: ${e.message.split('\n')[0]}`); }
        }
        opened.forEach((o) => console.log(`   i ${o.title} -> ${o.url}`));
        expect(bad, 'book covers that did not open their book page').toEqual([]);
        const other = opened.filter((o) => new URL(o.url).host !== C.HOST).map((o) => `${o.title} -> ${new URL(o.url).host}`);
        console.log(`   i ${opened.length - other.length} of ${opened.length} books open on ${C.HOST}`);
        H.knownDefect(test, ...KD('DEF-THW-LINK-2'));
        expect(other, `books opening outside ${C.HOST}`).toEqual([]);
    });

    test(T('THW-JRN-005'), async ({ page }) => {
        test.setTimeout(300000);
        const sec = await open(page, C.SEC.journey);
        const s = await B.ready(sec);
        const bad = [];
        let n = 0;
        for (let i = 0; i < s.all.length; i++) {
            const audio = B.slides(sec).nth(i).locator('a[href*="audible"]');
            if (!(await audio.count())) continue;
            n++;
            await B.dots(sec).nth(Math.min(i, s.dots - 1)).click();
            await page.waitForTimeout(700);
            const href = await audio.getAttribute('href');
            if (!B.titleWords(s.all[i]).some((w) => href.toLowerCase().includes(w))) bad.push(`${s.all[i]}: ${href} is another audiobook`);
            try {
                const url = await B.linkTo(audio, /audible\.[a-z.]+\/pd\/.+Audiobook/);
                console.log(`   i ${s.all[i]} audiobook -> ${url.slice(0, 110)}`);
            } catch (e) { bad.push(`${s.all[i]}: ${e.message.split('\n')[0]}`); }
        }
        expect(n, 'books with an audiobook icon').toBeGreaterThan(0);
        expect(bad, 'audiobook icons').toEqual([]);
    });
});

test.describe('Phone', () => {
    test(T('THW-MOB-001'), async ({ page }) => {
        test.setTimeout(240000);
        await page.setViewportSize({ width: 390, height: 844 });
        await B.openPage(page);
        await H.expectNoHorizontalScroll(page);
        for (const [heading, label, strictEnds] of [[C.SEC.endorsement, 'Endorsement (phone)', false], [C.SEC.journey, 'Books (phone)', true]]) {
            const sec = B.section(page, heading);
            const s = await B.ready(sec);
            expect(s.visible.length, `${label}: one card per slide`).toBe(1);
            await walkArrows(sec, { label, strictEnds });
            await walkDots(sec, { label, strictEnds });
        }
        await H.expectNoHorizontalScroll(page);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
