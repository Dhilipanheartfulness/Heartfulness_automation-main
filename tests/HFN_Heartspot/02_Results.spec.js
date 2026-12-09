// HFN HeartSpots | 02 Results - trainer and centre cards, tabs, paging, centre contact links, Get Directions, Visit Website.
// Results are live QA data: counts and names are read from the page, never hard-coded. Photos are dummy on QA - not checked.
const { expect } = require('@playwright/test');
const S = require('./hs');
const { H, C, T, KD } = S;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN HeartSpots | 02 Results');
test.use({ actionTimeout: 15000 }); // no browser location: location access is blocked on the test PCs

/**
 * Click -> through every page of the visible list, then <- once. Checks: <- disabled on page 1, one request per page
 * (page=1, 2 ...), perPage cards on every page but the last, the last page holds the remainder and -> is disabled
 * there, number of pages = ceil(total / perPage), no card twice, all cards = the tab count. Returns the cards per page.
 */
async function walkPages(page, searches, { kind, total, perPage, read, label }) {
    const left = () => S.arrows(page).first();
    const right = () => S.arrows(page).last();
    const expectedPages = Math.ceil(total / perPage);
    const pages = [await read()];
    await expect(left(), '<- disabled on page 1').toBeDisabled();
    while (pages.length < expectedPages + 1) { // +1: never loop forever if -> stays enabled
        if (await right().isDisabled()) break;
        const before = searches.length;
        const shown = pages[pages.length - 1].join('|');
        await right().click();
        const n = pages.length; // the request page number is 0-based
        await expect.poll(() => searches.slice(before).find((r) => r.kind === kind && r.page === n), { message: `${kind} page=${n} request`, timeout: 20000 }).toBeTruthy();
        await expect.poll(async () => (await read()).join('|'), { message: `page ${n + 1} shows other ${label}`, timeout: 15000 }).not.toBe(shown);
        pages.push(await read());
    }
    console.log(`   i ${label}: ${total} in ${pages.length} pages (${pages.map((p) => p.length).join(' + ')})`);
    expect(pages.length, `pages for ${total} ${label} at ${perPage} per page`).toBe(expectedPages);
    pages.slice(0, -1).forEach((p, i) => expect(p.length, `${label} on page ${i + 1}`).toBe(perPage));
    expect(pages[pages.length - 1].length, `${label} on the last page`).toBe(total - perPage * (expectedPages - 1));
    await expect(right(), '-> disabled on the last page').toBeDisabled();
    expect(pages.flat().length, `all ${label} = the tab count`).toBe(total);
    // no trainer / centre on two pages - by the ids the server returned per page
    const ids = [];
    for (let n = 0; n < pages.length; n++) {
        await expect.poll(() => searches.ids[`${kind}:${n}`], { message: `ids of ${kind} page=${n}`, timeout: 10000 }).toBeTruthy();
        ids.push(...searches.ids[`${kind}:${n}`]);
    }
    expect(ids.length, `${label} returned by the server`).toBe(total);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i), `${label} (ids) on more than one page`).toEqual([]);
    // <- goes back to the previous page
    await expect(left()).toBeEnabled();
    await left().click();
    await expect.poll(async () => (await read()).join('|'), { message: '<- shows the previous page again', timeout: 15000 }).toBe(pages[pages.length - 2].join('|'));
    return pages;
}

test.describe('Cards and paging', () => {

    test(T('HS-RES-001'), async ({ page }) => {
        await S.openHome(page);
        const c = await S.counts(page);
        expect(c.trainers, 'trainers around Kanha Shanti Vanam (QA data)').toBeGreaterThan(0);
        await S.trainersTab(page).click();
        await expect.poll(async () => (await S.trainerCards(page)).length, { message: 'trainer cards', timeout: 15000 }).toBeGreaterThan(0);
        const cards = await S.trainerCards(page);
        expect(cards.length, 'cards on the first page').toBe(Math.min(c.trainers, 9));
        for (const card of cards) {
            expect(card.name, 'trainer name').not.toBe('');
            expect(card.unit).toBe('KM');
            expect(card.distance, `${card.name} within 5 KM`).toBeLessThanOrEqual(5);
        }
        const d = cards.map((x) => x.distance);
        expect(d, 'nearest first').toEqual([...d].sort((a, b) => a - b));
    });

    test(T('HS-RES-002'), async ({ page }) => {
        await S.openHome(page);
        const c = await S.counts(page);
        expect(c.centers, 'centres around Kanha Shanti Vanam (QA data)').toBeGreaterThan(0);
        await S.centersTab(page).click();
        await expect(page.getByRole('button', { name: 'GET DIRECTIONS' }).filter({ visible: true }).first()).toBeVisible();
        const cards = await S.centreCards(page);
        expect(cards.length, 'centre cards on the first page').toBe(Math.min(c.centers, 6));
        const bad = [];
        for (const k of cards) {
            const miss = [];
            if (!k.name) miss.push('name');
            const day = /\b(SUN|MON|TUE|WED|THU|FRI|SAT)\b/.test(k.text);
            const time = /\d{1,2}:\d{2}\s*(AM|PM)/.test(k.text);
            if (day !== time) miss.push('session day with its time'); // a centre may have no sessions, but never half of one
            if (!k.tels.length) miss.push('phone');
            if (!k.mail) miss.push('e-mail');
            if (!/India|,/.test(k.text)) miss.push('address');
            if (!/SEND A MESSAGE/.test(k.text)) miss.push('SEND A MESSAGE');
            if (!k.website) miss.push('VISIT WEBSITE');
            if (miss.length) bad.push(`${k.name || '?'}: ${miss.join(', ')}`);
        }
        expect(bad, 'centre cards missing parts').toEqual([]);
    });

    test(T('HS-RES-003'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page);
        const c = await S.counts(page);
        test.skip(c.centers <= 6, `only ${c.centers} centres near Kanha on QA - no second page`);
        await S.centersTab(page).click();
        await expect(page.getByRole('button', { name: 'GET DIRECTIONS' }).filter({ visible: true }).first()).toBeVisible();
        const read = async () => (await S.centreCards(page)).map((k) => k.text);
        await walkPages(page, searches, { kind: 'centers', total: c.centers, perPage: 6, read, label: 'centres' });
    });

    test(T('HS-RES-004'), async ({ page }) => {
        const searches = S.trackSearches(page);
        await S.openHome(page, { results: false });
        await S.choosePlace(page, 'Chennai', 'Chennai, Tamil Nadu, India');
        await S.distanceBox(page).fill('50');
        await S.search(page, searches);
        const c = await S.counts(page);
        test.skip(c.trainers <= 9, `only ${c.trainers} trainers around Chennai on QA - no second page`);
        await S.trainersTab(page).click();
        await expect.poll(async () => (await S.trainerCards(page)).length, { message: 'trainer cards', timeout: 15000 }).toBeGreaterThan(0);
        const read = async () => (await S.trainerCards(page)).map((x) => `${x.name} | ${x.distance}`);
        const pages = await walkPages(page, searches, { kind: 'trainers', total: c.trainers, perPage: 9, read, label: 'trainers' });
        const distances = pages.flat().map((x) => Number(x.split(' | ').pop()));
        expect(distances, 'nearest first across all pages').toEqual([...distances].sort((a, b) => a - b));
    });

});

test.describe('Centre links', () => {
    test(T('HS-RES-005'), async ({ page }) => {
        await S.openHome(page);
        await S.centersTab(page).click();
        await expect(page.getByRole('button', { name: 'GET DIRECTIONS' }).filter({ visible: true }).first()).toBeVisible();
        const bad = [];
        const empty = [];
        for (const k of await S.centreCards(page)) {
            for (const t of k.tels) {
                if (/undefined|null/.test(t.href) || !t.text) { empty.push(`${k.name}: "${t.href}"`); continue; }
                if (t.href.replace(/\D/g, '') !== t.text.replace(/\D/g, '')) bad.push(`${k.name}: phone ${t.text} -> ${t.href}`);
            }
            if (k.mail && k.mail.replace(/^mailto:/, '').toLowerCase() !== (k.mailText || '').toLowerCase()) bad.push(`${k.name}: e-mail ${k.mailText} -> ${k.mail}`);
        }
        expect(bad, 'tel: / mailto: links that do not match the text').toEqual([]);
        H.knownDefect(test, ...KD('DEF-HS-RES-1'));
        expect(empty, 'empty phone links').toEqual([]);
    });

    test(T('HS-RES-006'), async ({ page }) => {
        await S.openHome(page);
        await S.centersTab(page).click();
        const btn = page.getByRole('button', { name: 'GET DIRECTIONS' }).filter({ visible: true }).first();
        await expect(btn).toBeVisible();
        await H.verifyNewTab(page, btn, /google\.[a-z.]+\/maps\/dir\/\?api=1&destination=-?\d+\.\d+,-?\d+\.\d+/, { timeout: 45000 }); // URL only, tab closed
        expect(page.url(), 'HeartSpots stays open').toMatch(/heartspots\.staging\.heartfulness\.org/);
    });

    test(T('HS-RES-007'), async ({ page }) => {
        await S.openHome(page);
        await S.centersTab(page).click();
        const link = page.getByRole('link', { name: /VISIT WEBSITE/i }).filter({ visible: true }).first();
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('href', /heartfulness\.org\/meditation-places\//);
        await H.verifyNewTab(page, link, /heartfulness\.org\/meditation-places\//, { timeout: 45000 });
        expect(page.url()).toMatch(/heartspots\.staging\.heartfulness\.org/);
    });

});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
