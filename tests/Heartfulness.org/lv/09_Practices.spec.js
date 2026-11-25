// HFN lv | Izmēģini > Individuālā Prakse (daily practices), Vispasaules lūgšana (Universal Prayer)
// lv texts verified 24-Nov-2026: buttons "KLAUSĪTIES AUDIO" (the 5th practice is still English: "Explore the art of letting go" / "LISTEN AUDIO").
//npx playwright test tests/Heartfulness.org/lv/09_Practices.spec.js --project=chromium --headed
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN lv | 09 Practices - audio & video playback, Universal Prayer, Personal Trainer');

/** Source of the (single, shared) audio player, '' when none is loaded yet. */
const audioSrc = (page) => page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean) || '');

/** Click LISTEN AUDIO until the player loads the track: a click that lands before the page has hydrated
 *  (slow PC / many parallel workers) is ignored, so click again instead of failing. */
async function listenAudio(page, button, track = /^https:\/\/.+/) {
    await expect(async () => {
        await H.scrollTo(button);
        await button.click({ timeout: 10000 });
        await expect.poll(() => audioSrc(page), { timeout: 8000 }).toMatch(track);
    }, 'LISTEN AUDIO should load the audio track').toPass({ timeout: 75000 });
}

/** Open a section's video player and wait until its YouTube embed is initialised (the <video> exists).
 *  The "Open video player" button only reacts once the page has hydrated - click again until it opens. */
async function openPlayer(page, scope) {
    const iframe = scope.locator('iframe[src*="youtube"]');
    await expect(async () => {
        if (!(await iframe.count())) await scope.getByLabel('Open video player').first().click({ timeout: 10000 });
        await expect(iframe.first()).toBeVisible({ timeout: 5000 });
    }, 'video player should open').toPass({ timeout: 75000 });
    await iframe.first().contentFrame().locator('video').first().waitFor({ state: 'attached', timeout: 45000 });
    await page.waitForTimeout(1000);
}

/** After LISTEN AUDIO: an <audio> element has a source and that file is reachable (HTTP 200/206). */
async function expectAudioReady(page) {
    await expect.poll(() => audioSrc(page), { timeout: 30000 }).toMatch(/^https:\/\/.+/);
    const src = await page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean));
    const resp = await page.request.get(src, { headers: { Range: 'bytes=0-1023' } });
    expect([200, 206]).toContain(resp.status());
}

/** Track currently loaded in the (single, shared) audio player. */
const currentTrack = (page) => page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean) || '');

// [section id, name, expected audio track (all sections share one player, so the track proves the right audio loaded)]
const SECTIONS = [
    ['row_relaxation', 'Relaksācija', /Relaxation/i],
    ['row_meditation', 'Meditācija', /Meditation/i],
    ['row_cleaning', 'Attīrīšanās', /Cleaning/i],
    ['row_inner-connect', 'Iekšēja savienošanās', /Prayer/i],
    ['row_explore', 'Explore the art of letting go', /\.mp3/i], // 5th practice - exact track recorded in the report
];
/** The section's audio button: "KLAUSĪTIES AUDIO" (lv) or "LISTEN AUDIO" (the untranslated 5th practice). */
const audioButton = (scope) => scope.getByRole('button', { name: /klausīties audio|listen audio/i }).first();

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-LV-PRC-001 | Page shows Relaksācija, Meditācija, Attīrīšanās, Iekšēja savienošanās, Explore the art of letting go, Vispasaules lūgšana and the trainer section', async ({ page }) => {
        for (const h of ['Relaksācija', 'Meditācija', 'Attīrīšanās', 'IEKŠĒJA SAVIENOŠANĀS', 'Vispasaules lūgšana', 'Sazināties ar sertificētu treneri']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first(), h).toBeVisible();
        }
        await expect(page.locator('#row_explore').getByRole('heading', { name: /Explore the art of\s*letting go/ })).toBeVisible();
    });

    test('HFN-LV-PRC-008 | The 5th practice "Explore the art of letting go" is translated to Latvian [DEF-LV-PRC-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-LV-PRC-1', 'Practices page: the 5th practice is still in English - heading "Explore the art of letting go" and button "LISTEN AUDIO" (the other practices say "KLAUSĪTIES AUDIO")');
        await expect(page.locator('#row_explore').getByRole('button', { name: /listen audio/i })).toHaveCount(0);
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-LV-PRC-002 | ${name}: the audio button loads the right track and PLAYS it`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await listenAudio(page, audioButton(section), track);
            await expectAudioReady(page);
            const src = await currentTrack(page);
            expect(src, `${name} should load its own audio track`).toMatch(track);
            await H.expectAudioPlays(page); // press Play -> playback time must advance
            test.info().annotations.push({ type: 'audio', description: `${name}: ${src.split('/').pop()}` });
            await page.keyboard.press('Escape');
        });

        test(`HFN-LV-PRC-003 | ${name}: video opens and PLAYS`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await openPlayer(page, section);
            const played = await H.expectYouTubePlays(page, section); // this section's own player: press Play -> time must advance
            test.info().annotations.push({ type: 'video', description: `${name}: ${played}` });
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-LV-PRC-007 | Vispasaules lūgšana section: "KLAUSĪTIES AUDIO" loads and PLAYS the prayer audio', async ({ page }) => {
        test.setTimeout(180000);
        const section = page.locator('#row_prayer');
        await H.scrollTo(section);
        await listenAudio(page, audioButton(section));
        await expectAudioReady(page);
        await H.expectAudioPlays(page); // the audio plays
        const src = await currentTrack(page);
        test.info().annotations.push({ type: 'audio', description: `Practices > Universal prayer: ${src.split('/').pop()}` });
        await page.keyboard.press('Escape');
        // ...and it must be the PRAYER (the Universal Prayer page plays universal-prayer.mp3)
        if (!/prayer/i.test(src)) H.knownDefect(test, 'DEF-LV-PRC-2', 'Practices page Vispasaules lūgšana KLAUSĪTIES AUDIO plays a meditation track instead of the universal prayer (same as in-en DEF-018)');
        expect(src, 'Universal prayer section should play the prayer audio').toMatch(/prayer/i);
    });

    test('HFN-LV-PRC-004 | Vispasaules lūgšana "Lasīt vairāk" opens the Universal Prayer page', async ({ page }) => {
        const link = page.getByRole('link', { name: /lasīt vairāk/i }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/lv\/universal-prayer\/?$/, { goBack: false });
    });

    test('HFN-LV-PRC-005 | "Sazināties" (contact a certified trainer) opens lv Heartspots in a new tab', async ({ page }) => {
        const link = page.locator('#row_callToAction').getByRole('link', { name: /sazināties/i }).first();
        await expect(link).toHaveAttribute('href', /\/lv\/heartspots/);
        await H.verifyNewTab(page, link, /heartfulness\.org\/lv\/heartspots/);
    });
});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-LV-PRC-010 | Universal Prayer page shows Vispasaules lūgšana and the multi-language section', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Vispasaules lūgšana', exact: true }))).toBeVisible();
        await expect(page.getByRole('heading', { name: /Vispasaules lūgšana pl\.21\.00 dažādās valodās/ })).toBeVisible();
    });

    test('HFN-LV-PRC-011 | "KLAUSĪTIES AUDIO" loads and PLAYS the prayer', async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, audioButton(page));
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
    });

    test('HFN-LV-PRC-012 | "Skatīt PDF" opens the prayer PDF (new tab)', async ({ page }) => {
        // Headless browsers download PDFs instead of showing them: check target=_blank + HTTP 200.
        await H.verifyFileLink(page.request, page.getByRole('link', { name: /skatīt pdf/i }), /Universal_Prayer.*\.pdf/i);
    });
});

// Personal Trainer (/lv/meditate-online/) is intentionally NOT covered in this suite (out of scope as requested - as in-en).

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
