// HFN sg | Find Us: Contact Us, Singapore Heartfulness Center, Meditation Timings & Locations.
// sg has NO contact form (in-en 06_ConnectWithUs has General/Technical forms) - this suite covers the sg contact pages:
// phone / e-mail links, address, session timings, Google-map links and the centre gallery.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/06_ContactUs.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 06 Find Us - Contact Us, Singapore centre, timings & locations');

const CENTRE_ADDRESS = /8 New Industrial R(oa)?d[\s\S]*Singapore 536200/;
const MAP = /^https:\/\/maps\.app\.goo\.gl\/\w+/;

/** Every Google-map link of the page must open in a new tab and point to a maps short link. */
async function checkMapLinks(page, min) {
    const maps = page.locator('a[href*="maps.app.goo.gl"]').filter({ visible: true });
    const n = await maps.count();
    expect(n, 'Google map links').toBeGreaterThanOrEqual(min);
    for (let i = 0; i < n; i++) {
        await expect(maps.nth(i)).toHaveAttribute('target', '_blank');
        expect(await maps.nth(i).getAttribute('href')).toMatch(MAP);
    }
    return n;
}

/**
 * Click a Google-map link: a new tab must open and navigate to the maps short link; the tab is closed.
 * (maps.app.goo.gl is not reachable from every network - e.g. this test PC - so the Google page itself is not
 *  required to load; the link target and the new-tab navigation are what the site controls.)
 */
async function opensMapTab(page, link) {
    const href = await link.getAttribute('href');
    expect(href).toMatch(MAP);
    const navs = [];
    const onReq = (r) => { try { if (r.isNavigationRequest() && r.frame().page() !== page) navs.push(r.url()); } catch (e) { /* frame gone */ } };
    page.context().on('request', onReq);
    try {
        const [popup] = await Promise.all([page.context().waitForEvent('page', { timeout: 30000 }), link.click()]);
        await popup.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
        const reached = navs.concat(popup.url()).find((u) => /google\.|goo\.gl/.test(u));
        // where the network blocks the short-link host the tab shows chrome-error: report it, do not fail
        test.info().annotations.push({ type: 'note', description: reached ? `map tab: ${reached}` : `map tab opened (${href}); Google Maps not reachable from this network` });
        await popup.close();
    } finally {
        page.context().off('request', onReq);
    }
    await expect(page).toHaveURL(/\/sg\//); // flow continues on sg
}

test.describe('Contact Us', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'contact-us/'); });

    test('HFN-SG-CON-001 | Contact Us shows Phone Support, Email Support, Visit Us and session timings', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Contact Us', exact: true }))).toBeVisible();
        const body = page.locator('body');
        for (const t of ['Phone Support', 'Email Support', 'Visit Us', 'Sunday Meditation Sessions', 'Wednesday Meditation Sessions']) {
            await expect(body, t).toContainText(t);
        }
        await expect(body).toContainText(CENTRE_ADDRESS);
        await expect(body).toContainText(/\d{1,2}[.:]\d{2}\s*(AM|PM)/);
    });

    test('HFN-SG-CON-002 | Both support phone numbers are tel: links with a Singapore (+65) number', async ({ page }) => {
        const tels = page.locator('main a[href^="tel:"], a[href^="tel:"]').filter({ visible: true });
        expect(await tels.count(), 'phone links').toBeGreaterThanOrEqual(2);
        for (const href of await tels.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
            expect(href).toMatch(/^tel:\+65\d{8}$/);
        }
    });

    test('HFN-SG-CON-003 | Email Support is a mailto:info@heartfulness.sg link', async ({ page }) => {
        await expect(H.visible(page.getByRole('link', { name: 'info@heartfulness.sg' }))).toHaveAttribute('href', 'mailto:info@heartfulness.sg');
    });

    test('HFN-SG-CON-004 | Google map link opens the centre location in a new tab', async ({ page }) => {
        await checkMapLinks(page, 1);
        const link = H.visible(page.getByRole('link', { name: /Google map/i }));
        await opensMapTab(page, link);
    });
});

test.describe('Singapore Heartfulness Center', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'sg-hfn-center/'); await H.loadLazyContent(page); });

    test('HFN-SG-CON-010 | Centre page loads with heading, description and photos', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { level: 1 }))).toContainText(/Heartfulness Center/i);
        await expect(page.locator('body')).toContainText(/meditation hall/i);
        const photos = page.locator('img').filter({ visible: true }).filter({ hasNot: page.locator('header img, footer img') });
        expect(await photos.count(), 'centre photos').toBeGreaterThan(3);
    });

    test('HFN-SG-CON-011 | Centre photos all load (no broken images)', async ({ page }) => {
        const broken = await page.locator('img').evaluateAll((imgs) => imgs
            .filter((i) => !i.closest('header, footer') && i.complete && i.getBoundingClientRect().width > 0 && i.naturalWidth === 0)
            .map((i) => i.currentSrc || i.src));
        expect(broken, `broken images: ${broken.join(', ')}`).toEqual([]);
    });

    test('HFN-SG-CON-012 | Centre Google map link opens in a new tab', async ({ page }) => {
        await checkMapLinks(page, 1);
        await opensMapTab(page, H.visible(page.getByRole('link', { name: /Google map/i })));
    });
});

test.describe('Meditation Timings & Locations', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'timings-locations/'); });

    test('HFN-SG-CON-020 | Timings page lists the Sunday, Wednesday and Saturday sessions', async ({ page }) => {
        for (const day of [/Sundays/, /Wednesdays/, /Saturdays/]) {
            await expect(H.visible(page.getByRole('heading', { name: day })), `${day} heading`).toBeVisible();
        }
        await expect(page.locator('body')).toContainText(CENTRE_ADDRESS);
    });

    test('HFN-SG-CON-021 | Every location has a Google map link (new tab, maps short link)', async ({ page }) => {
        const n = await checkMapLinks(page, 5);
        test.info().annotations.push({ type: 'note', description: `${n} Google map links` });
    });

    test('HFN-SG-CON-022 | Every session shows a time (h.mm AM/PM + day)', async ({ page }) => {
        const blocks = await locationBlocks(page);
        const noTime = blocks.filter((b) => !/\d{1,2}([.:]\d{2})?\s*(AM|PM)/i.test(b.text)).map((b) => b.name);
        expect(noTime, `sessions without a time: ${noTime.join(', ')}`).toEqual([]);
    });

    test('HFN-SG-CON-023 | Every location shows its address [DEF-SG-CON-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SG-CON-1', 'Timings & Locations: the Wednesday locations Jurong East, Senkang, Kallang, Bedok Reservoir and Yew Tee show an empty "Address"');
        const blocks = await locationBlocks(page);
        const noAddress = blocks.filter((b) => !/Address\s*\n+\s*(?!Google map)\S/i.test(b.text)).map((b) => b.name);
        expect(noAddress, `locations without an address: ${noAddress.join(', ')}`).toEqual([]);
    });

    test('HFN-SG-CON-024 | Contact numbers are clean, clickable tel: links [DEF-SG-CON-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-SG-CON-2', 'Timings & Locations: contact numbers are plain text (no tel: links, unlike Contact Us) and contain hidden Unicode direction marks (U+202A/U+202C)');
        const text = await page.locator('body').innerText();
        const hidden = (text.match(/[‎‏‪-‮]/g) || []).length;
        const phones = (text.match(/\+65\s?\d{4}\s?\d{4}/g) || []).length;
        const tels = await page.locator('a[href^="tel:"]').count();
        // (one hard assertion: a soft one would leak out of the known-defect handling)
        expect({ hiddenMarks: hidden, missingTelLinks: Math.max(0, phones - tels) }, `${phones} phone numbers shown, ${tels} tel: links, ${hidden} hidden marks`)
            .toEqual({ hiddenMarks: 0, missingTelLinks: 0 });
    });
});

/** The location cards of the timings page: { name, text } from each Google-map link's card. */
async function locationBlocks(page) {
    return page.locator('a[href*="maps.app.goo.gl"]').evaluateAll((as) => as.map((a) => {
        let c = a; for (let i = 0; i < 4 && c.parentElement; i++) c = c.parentElement;
        const text = c.innerText;
        return { name: text.trim().split('\n')[0].trim(), text };
    }));
}

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
