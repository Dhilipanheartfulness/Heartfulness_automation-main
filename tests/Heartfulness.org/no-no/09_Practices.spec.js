// HFN no-no | Explore > Individual Practice (Four daily practices), Universal Prayer, Personal Trainer
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 09 Practices - audio & video playback, Universal Prayer, Personal Trainer');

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
    ['row_relaxation', 'Avslapning', /Relaxation/i],
    ['row_meditation', 'Meditasjon', /Meditation/i],
    ['row_cleaning', 'Rengjøring', /Cleaning/i],
    ['row_inner-connect', 'Indre forbindelse', /Inner_Connection|Prayer/i],
    ['row_explore', 'Utforsk kunsten å gi slipp', /\.mp3/i], // 5th practice - exact track recorded in the report
];

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-NONO-PRC-001 | Page shows Four daily practices, each practice, Explore the art of letting go, Universal prayer and Find a trainer', async ({ page }) => {
        for (const h of ['Fire daglige øvelser', 'Avslapning', 'Meditasjon', 'Rengjøring', 'Indre forbindelse', 'Universell bønn', 'Finn en trener i nærheten av deg']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
        await expect(page.locator('#row_explore').getByRole('heading', { name: /Utforsk kunsten å gi slipp/ })).toBeVisible();
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-NONO-PRC-002 | ${name}: "LISTEN AUDIO" loads the right track and PLAYS it`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await listenAudio(page, section.locator('button, a').filter({ hasText: /^\s*LYTT (TIL )?LYD\s*$/i }), track);
            await expectAudioReady(page);
            const src = await currentTrack(page);
            expect(src, `${name} should load its own audio track`).toMatch(track);
            await H.expectAudioPlays(page); // press Play -> playback time must advance
            test.info().annotations.push({ type: 'audio', description: `${name}: ${src.split('/').pop()}` });
            await page.keyboard.press('Escape');
        });

        test(`HFN-NONO-PRC-003 | ${name}: video opens and PLAYS`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await openPlayer(page, section);
            const played = await H.expectYouTubePlays(page, section); // this section's own player: press Play -> time must advance
            test.info().annotations.push({ type: 'video', description: `${name}: ${played}` });
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-NONO-PRC-007 | Universal prayer section: "LISTEN AUDIO" loads and PLAYS the prayer audio', async ({ page }) => {
        test.setTimeout(180000);
        const section = page.locator('#row_prayer');
        await H.scrollTo(section);
        await listenAudio(page, section.locator('button, a').filter({ hasText: /^\s*LYTT (TIL )?LYD\s*$/i }).filter({ visible: true }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page); // the audio plays
        const src = await currentTrack(page);
        test.info().annotations.push({ type: 'audio', description: `Practices > Universal prayer: ${src.split('/').pop()}` });
        await page.keyboard.press('Escape');
        // ...and it must be the PRAYER (the Universal Prayer page plays universal-prayer.mp3)
        if (!/prayer/i.test(src)) H.knownDefect(test, 'DEF-NONO-PRC-2', 'Practices page Universal prayer LISTEN AUDIO plays a meditation track instead of the universal prayer');
        expect(src, 'Universal prayer section should play the prayer audio').toMatch(/prayer/i);
    });

    test('HFN-NONO-PRC-004 | Universal prayer "Read More" opens the no-no Universal Prayer page', async ({ page }) => {
        const link = page.getByRole('link', { name: 'Les mer' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/no-no\/universal-prayer\/?$/, { goBack: false });
    });

    test('HFN-NONO-PRC-005 | "CLICK HERE" (Find a trainer) links to heartspots on no-no', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'KLIKK HER' })).toHaveAttribute('href', /\/no-no\/heartspots/);
    });

    test('HFN-NONO-PRC-006 | "CLICK HERE" (Find a trainer) opens a heartspots page in a new tab', async ({ page }) => {
        await H.verifyNewTab(page, page.getByRole('link', { name: 'KLIKK HER' }), /heartfulness\.org\/no-no\/heartspots/);
    });
});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-NONO-PRC-010 | Universal Prayer page shows prayer text and multi-language section', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Universell bønn', exact: true }))).toBeVisible();
        await expect(page.getByRole('heading', { name: /Universell bønn kl\. 21\.00/ })).toBeVisible();
    });

    test('HFN-NONO-PRC-011 | "LISTEN AUDIO" loads and PLAYS the prayer', async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, page.locator('button, a').filter({ hasText: /^\s*LYTT (TIL )?LYD\s*$/i }).filter({ visible: true }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
    });

    test('HFN-NONO-PRC-012 | "VIEW PDF" opens the prayer PDF (new tab)', async ({ page }) => {
        // Headless browsers download PDFs instead of showing them: check target=_blank + HTTP 200.
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'SE PDF-FIL' }), /Universal_Prayer.*\.pdf/i);
    });
});

// Personal Trainer (/no-no/meditate-online/) is intentionally NOT covered in this suite (out of scope as requested).

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
