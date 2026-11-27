// HFN ro | Explorează (Explore) > Practica Individuală (four daily practices + "Explorează arta de a lăsa să plece"),
// Rugăciune universală (Universal Prayer). Mirrors tests/Heartfulness.org/in-en/09_Practices.spec.js (HFN-PRC-xxx -> HFN-RO-PRC-xxx).
// ro specifics (verified 27-Nov-2026): the 5th practice (#row_explore) exists on ro; every practice plays the ENGLISH audio
// recording (DEF-RO-PRC-3); the universal-prayer section button reads "LISTEN AUDIO" in English (DEF-RO-PRC-4).
// Sign-in / Personal Trainer (logged in) is out of scope for ro.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ro/09_Practices.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 09 Practices - audio & video playback, Universal Prayer');

const LISTEN = 'ASCULTĂ AUDIO'; // in-en "LISTEN AUDIO"
// the universal-prayer section still says "LISTEN AUDIO" (DEF-RO-PRC-4): accept both labels where it matters
const LISTEN_ANY = /^(ASCULTĂ AUDIO|LISTEN AUDIO)$/i;
// "CLICK AICI" (in-en "CLICK HERE").
const trainerCta = (page) => page.locator('#row_callToAction a').filter({ hasText: 'CLICK AICI' }).first();

/** After ASCULTĂ AUDIO: an <audio> element has a source and that file is reachable (HTTP 200/206). */
async function expectAudioReady(page) {
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean) || ''), { timeout: 30000 })
        .toMatch(/^https:\/\/.+/);
    const src = await page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean));
    const resp = await page.request.get(src, { headers: { Range: 'bytes=0-1023' } });
    expect([200, 206]).toContain(resp.status());
}

/** Click the listen button until the player loads the track (a click before hydration is ignored - click again). */
async function listenAudio(page, button, track = /^https:\/\/.+/) {
    await expect(async () => {
        await H.scrollTo(button);
        await button.click({ timeout: 10000 });
        await expect.poll(() => currentTrack(page), { timeout: 8000 }).toMatch(track);
    }, `${LISTEN} should load the audio track`).toPass({ timeout: 75000 });
}

/** Track currently loaded in the (single, shared) audio player. */
const currentTrack = (page) => page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean) || '');

/** Open a section's video player and wait until its YouTube embed is initialised (the <video> exists),
 *  so the Play click is not lost. The "Open video player" button only reacts once the page has hydrated. */
async function openPlayer(page, scope) {
    const iframe = scope.locator('iframe[src*="youtube"]');
    await expect(async () => {
        if (!(await iframe.count())) await scope.getByLabel('Open video player').first().click();
        await expect(iframe.first()).toBeVisible({ timeout: 5000 });
    }).toPass({ timeout: 75000 });
    await iframe.first().contentFrame().locator('video').first().waitFor({ state: 'attached', timeout: 45000 });
    await page.waitForTimeout(1000);
}

// [section id, Romanian name, expected audio track (all sections share one player, so the track proves the right audio loaded)]
const SECTIONS = [
    ['row_relaxation', 'Relaxare', /Relaxation/i],
    ['row_meditation', 'Meditaţie', /Meditation/i],
    ['row_cleaning', 'Curățare', /Cleaning/i],
    ['row_inner-connect', 'Conexiune interioară', /Prayer/i],
    ['row_explore', 'Explorează arta de a lăsa să plece', /Meditation|Letting|Explore/i],
];

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-RO-PRC-001 | Page shows each practice, Universal prayer and Find a trainer (ro has no "Four daily practices" heading)', async ({ page }) => {
        for (const h of ['Relaxare', 'Meditaţie', 'Curățare', 'Conexiune interioară', 'Rugăciune universală', 'Găsește un trainer în apropiere']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-RO-PRC-002 | ${name}: "${LISTEN}" loads the right track and PLAYS it`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await listenAudio(page, section.getByRole('button', { name: LISTEN }), track);
            await expectAudioReady(page);
            const src = await currentTrack(page);
            expect(src, `${name} should load its own audio track`).toMatch(track);
            await H.expectAudioPlays(page); // press Play -> playback time must advance
            test.info().annotations.push({ type: 'audio', description: `${name}: ${src.split('/').pop()}` });
            await page.keyboard.press('Escape');
        });

        test(`HFN-RO-PRC-003 | ${name}: video opens and PLAYS`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await openPlayer(page, section);
            const played = await H.expectYouTubePlays(page, section); // this section's own player: press Play -> time must advance
            test.info().annotations.push({ type: 'video', description: `${name}: ${played}` });
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-RO-PRC-008b | Practice audio files are served from the production asset host (not staging)', async ({ page }) => {
        const section = page.locator('#row_relaxation');
        await H.scrollTo(section);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }), /Relaxation/i);
        expect(await currentTrack(page), 'audio must come from the production asset host').not.toMatch(/staging/i);
    });

    test(`HFN-RO-PRC-007 | Rugăciune universală section: "${LISTEN}" loads and PLAYS the universal prayer audio`, async ({ page }) => {
        const section = page.locator('#row_prayer');
        await H.scrollTo(section);
        test.setTimeout(180000);
        await listenAudio(page, section.getByRole('button', { name: LISTEN_ANY }));
        await expectAudioReady(page);
        await H.expectAudioPlays(page); // the audio plays
        const src = await currentTrack(page);
        test.info().annotations.push({ type: 'audio', description: `Practices > Rugăciune universală: ${src.split('/').pop()}` });
        // ...and it must be the PRAYER (in-en DEF-018 / jp: a meditation track is played instead)
        if (!/prayer/i.test(src)) H.knownDefect(test, 'DEF-RO-PRC-1', 'Practices > Rugăciune universală: "LISTEN AUDIO" plays a meditation recording instead of the universal prayer audio');
        await page.keyboard.press('Escape');
        expect(src, 'the universal prayer section should play the prayer audio').toMatch(/prayer/i);
    });

    test('HFN-RO-PRC-004 | Universal prayer "Citeşte mai mult" (Read More) opens the Universal Prayer page', async ({ page }) => {
        const link = page.locator('#row_prayer').getByRole('link', { name: 'Citeşte mai mult' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/ro\/universal-prayer\/?$/, { goBack: false });
    });

    test('HFN-RO-PRC-005 | "CLICK AICI" (Find a trainer) links to heartspots on ro', async ({ page }) => {
        // in-en DEF-003 (link to /in/heartspots/) does not occur on ro: the href is /ro/heartspots/.
        const link = trainerCta(page);
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', /\/ro\/heartspots/);
    });

    test('HFN-RO-PRC-006 | "CLICK AICI" (Find a trainer) opens the ro heartspots page in a new tab', async ({ page }) => {
        const link = trainerCta(page);
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /heartfulness\.org\/ro\/heartspots/);
    });
});

test.describe('Practices - Romanian content', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-RO-PRC-008c | Practice audio is the Romanian recording (not the English one) [DEF-RO-PRC-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-PRC-3', 'Every guided practice on the Romanian page ("ASCULTĂ AUDIO" - Relaxare, Meditaţie, Curățare, Conexiune interioară) plays the ENGLISH recording (Heartfulness_Relaxation_English.mp3, ...) - the ru page plays Russian recordings');
        const section = page.locator('#row_relaxation');
        await H.scrollTo(section);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }), /Relaxation/i);
        expect(await currentTrack(page), 'relaxation audio language').not.toMatch(/English/i);
    });

    test('HFN-RO-PRC-009 | Every "listen" button is in Romanian ("ASCULTĂ AUDIO") [DEF-RO-PRC-4]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-PRC-4', 'The Rugăciune universală (universal prayer) section and the Universal Prayer page show the English button "Listen Audio" (the practice sections say "ASCULTĂ AUDIO"); the Universal Prayer page heading is also English ("Universal Prayer")');
        await H.loadLazyContent(page);
        await expect(page.getByRole('button', { name: /^\s*LISTEN AUDIO\s*$/i })).toHaveCount(0, { timeout: 3000 });
    });
});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-RO-PRC-010 | Rugăciune universală page shows the prayer and the multi-language section', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Rugăciune universală', exact: true }))).toBeVisible();
        await expect(page.getByRole('heading', { name: /Rugăciunea Universală la ora 21:00 în diferite limbi ale lumii/ })).toBeVisible(); // 9 pm prayer in many languages
    });

    test(`HFN-RO-PRC-011 | "${LISTEN}" loads and PLAYS the prayer`, async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, page.getByRole('button', { name: LISTEN_ANY }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
        const src = await currentTrack(page);
        expect(src).toMatch(/universal-pr?ayer|universal-player|prayer/i);
        test.info().annotations.push({ type: 'audio', description: `Universal Prayer: ${src.split('/').pop()}` });
    });

    test('HFN-RO-PRC-012 | "VIZUALIZARE PDF" (VIEW PDF) opens the prayer PDF (new tab)', async ({ page }) => {
        // Headless browsers download PDFs instead of showing them: check target=_blank + HTTP 200.
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'VIZUALIZARE PDF' }), /Universal_Prayer.*\.pdf/i);
    });
});

// Personal Trainer (/ro/meditate-online/, logged in) is intentionally NOT covered: no sign-in scenarios for ro.

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
