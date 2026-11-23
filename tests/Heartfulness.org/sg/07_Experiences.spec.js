// HFN sg | About > Experiences: the testimonials carousel (sg has no Volunteer page - in-en 07_Volunteer is not mirrored).
// The people shown change over time: names / counts are read from the page, never hardcoded.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/sg/07_Experiences.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN sg | 07 Experiences - testimonials carousel');

/** Experience slides: one per person (the h2 names, excluding the page title). */
const people = (page) => page.locator('h2').filter({ visible: true }).filter({ hasNotText: /^\s*Experiences\s*$/i });
/** The name of the slide currently inside the viewport. */
const shownName = (page) => page.locator('h2').evaluateAll((hs) => {
    const h = hs.find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth && !/^\s*Experiences\s*$/i.test(x.innerText); });
    return h ? h.innerText.trim() : '';
});
const dots = (page) => page.getByRole('button', { name: /^Go to slide \d+$/ });
/** Number of distinct slide dots (every slide repeats the full dot row). */
const dotCount = (page) => dots(page).evaluateAll((bs) => new Set(bs.map((b) => b.getAttribute('aria-label'))).size);
/** Click "Go to slide n" on the slide currently on screen (the other copies of the dot row sit off-screen). */
const goToSlide = (page, n) => page.evaluate((label) => {
    const b = [...document.querySelectorAll('button')].filter((x) => x.getAttribute('aria-label') === label)
        .find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; });
    if (!b) throw new Error(`${label} not on screen`);
    b.click();
}, `Go to slide ${n}`);

test.describe('Experiences', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'experiences/'); await H.loadLazyContent(page); });

    test('HFN-SG-EXP-001 | Experiences page loads (HTTP 200) with its title and several testimonials', async ({ page }) => {
        const resp = await page.goto(H.BASE_URL + 'experiences/', { waitUntil: 'domcontentloaded' });
        expect(resp.status()).toBe(200);
        await expect(H.visible(page.getByRole('heading', { level: 1, name: /Experiences/i }))).toBeVisible();
        await expect.poll(() => people(page).count(), { message: 'testimonials' }).toBeGreaterThan(3);
    });

    test('HFN-SG-EXP-002 | One pagination dot per testimonial', async ({ page }) => {
        const n = await people(page).count();
        await expect.poll(() => dotCount(page), { message: "distinct slide dots" }).toBe(n);
        test.info().annotations.push({ type: 'note', description: `${n} testimonials: ${(await people(page).allInnerTexts()).map((t) => t.trim()).join(', ')}` });
    });

    test('HFN-SG-EXP-003 | Every testimonial has a name, a photo and a text', async ({ page }) => {
        const incomplete = await people(page).evaluateAll((hs) => hs.map((h) => {
            let c = h; while (c.parentElement && !c.querySelector('img')) c = c.parentElement;
            const text = c.innerText.replace(h.innerText, '').trim();
            return (c.querySelector('img') && text.length > 40) ? null : h.innerText.trim();
        }).filter(Boolean));
        expect(incomplete, `testimonials without photo or text: ${incomplete.join(', ')}`).toEqual([]);
    });

    test('HFN-SG-EXP-004 | Every pagination dot shows its own testimonial', async ({ page }) => {
        const n = await dotCount(page);
        const names = (await people(page).allInnerTexts()).map((t) => t.trim()); // slide order = DOM order
        for (const i of [...Array(n).keys()]) {
            await goToSlide(page, i + 1);
            // the slide animates in: wait until this dot's person is the one on screen
            await expect.poll(() => shownName(page), { message: `dot ${i + 1} shows "${names[i]}"`, timeout: 10000 }).toBe(names[i]);
        }
    });

    test('HFN-SG-EXP-005 | Next / Previous buttons move between testimonials', async ({ page }) => {
        const next = H.visible(page.getByRole('button', { name: 'Next slide' }));
        const prev = H.visible(page.getByRole('button', { name: 'Previous slide' }));
        await H.scrollTo(next);
        const start = await shownName(page);
        await next.click({ force: true });
        await expect.poll(() => shownName(page), { message: 'Next shows another testimonial' }).not.toBe(start);
        await prev.click({ force: true });
        await expect.poll(() => shownName(page), { message: 'Previous returns to the first testimonial' }).toBe(start);
    });

    test('HFN-SG-EXP-006 | Testimonial photos all load (no broken images)', async ({ page }) => {
        const broken = await page.locator('img').evaluateAll((imgs) => imgs
            .filter((i) => !i.closest('header, footer') && i.complete && i.naturalWidth === 0 && i.getAttribute('src'))
            .map((i) => i.currentSrc || i.src));
        expect(broken, `broken images: ${broken.join(', ')}`).toEqual([]);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
