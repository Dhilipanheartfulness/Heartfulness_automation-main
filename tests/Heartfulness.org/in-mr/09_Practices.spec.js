// HFN in-mr | जानिए (Explore) > Four daily practices (चार दैनिक अभ्यास), Universal Prayer (सार्वभौमिक प्रार्थना)
// Mirrors tests/Heartfulness.org/in-en/09_Practices.spec.js (same scenarios, IDs HFN-PRC-xxx -> HFN-MR-PRC-xxx).
// Not mirrored: the 5th practice "Explore the art of letting go" (#row_explore) does not exist on in-mr;
// sign-in / Personal Trainer (logged in) is out of scope for in-mr.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/in-mr/09_Practices.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-mr | 09 Practices - audio & video playback, Universal Prayer');

const LISTEN = 'ऑडिओ ऐका'; // in-en "LISTEN AUDIO"
// "येथे क्लिक करा" (in-en "CLICK HERE").
const trainerCta = (page) => page.locator('#row_callToAction a').filter({ hasText: 'येथे क्लिक करा' }).first();

/** After ऑडियो सुनें: an <audio> element has a source and that file is reachable (HTTP 200/206). */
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

// [section id, Marathi name, expected audio track (all sections share one player, so the track proves the right audio loaded)]
// in-mr plays the Marathi recordings (…_Marathi_Heartfulness_….mp3).
const SECTIONS = [
    ['row_relaxation', 'शिथिलीकरण', /Relaxation_Marathi/i],
    ['row_meditation', 'ध्यान', /Meditation_Marathi/i],
    ['row_cleaning', 'शुद्धीकरण', /Cleaning_Marathi/i],
    ['row_inner-connect', 'आंतरिक जुडाव', /Prayer_Marathi/i],
];

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-MR-PRC-001 | Page shows Four daily practices, each practice, Universal prayer and Find a trainer', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'रोज चार सराव', exact: true }).first()).toBeVisible();
        for (const h of ['शिथिलीकरण', 'ध्यान', 'शुद्धीकरण', 'आंतरिक जुडाव', 'वैश्विक प्रार्थना', 'तुमच्या जवळील प्रशिक्षक शोधा']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-MR-PRC-002 | ${name}: "${LISTEN}" loads the right track and PLAYS it`, async ({ page }) => {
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

        test(`HFN-MR-PRC-003 | ${name}: video opens and PLAYS`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await openPlayer(page, section);
            const played = await H.expectYouTubePlays(page, section); // this section's own player: press Play -> time must advance
            test.info().annotations.push({ type: 'video', description: `${name}: ${played}` });
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-MR-PRC-008b | Practice audio files are served from the production asset host (not staging) [DEF-MR-PRC-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-PRC-2', 'The live in-mr practices page loads its Marathi audio from https://primary-assets.STAGING.heartfulness.org/... (staging asset host)');
        const section = page.locator('#row_relaxation');
        await H.scrollTo(section);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }), /Relaxation_Marathi/i);
        expect(await currentTrack(page), 'audio must come from the production asset host').not.toMatch(/staging/i);
    });

    test(`HFN-MR-PRC-007 | Universal prayer section: "${LISTEN}" loads and PLAYS the prayer audio [DEF-MR-PRC-1]`, async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-PRC-1', 'Universal prayer (वैश्विक प्रार्थना) "ऑडिओ ऐका" plays Guided_Meditation_Marathi…mp3 (the Meditation recording) instead of the prayer');
        const section = page.locator('#row_prayer');
        await H.scrollTo(section);
        test.setTimeout(180000);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }));
        await expectAudioReady(page);
        await H.expectAudioPlays(page); // the audio plays
        const src = await currentTrack(page);
        test.info().annotations.push({ type: 'audio', description: `Practices > Universal prayer: ${src.split('/').pop()}` });
        await page.keyboard.press('Escape');
        // ...and it must be the universal prayer recording
        expect(src, 'Universal prayer section should play the prayer audio').toMatch(/universal-pr?ayer|universal-player|prayer/i);
    });

    test('HFN-MR-PRC-004 | Universal prayer "अधिक वाचा" (Read More) opens the Universal Prayer page', async ({ page }) => {
        const link = page.getByRole('link', { name: 'अधिक वाचा' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/in-mr\/universal-prayer\/?$/, { goBack: false });
    });

    test('HFN-MR-PRC-005 | "येथे क्लिक करा" (Find a trainer) links to heartspots on in-mr', async ({ page }) => {
        // in-en DEF-003 (link to /in/heartspots/) does not occur on in-mr: the href is /in-mr/heartspots/.
        const link = trainerCta(page);
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', /\/in-mr\/heartspots/);
    });

    test('HFN-MR-PRC-006 | "येथे क्लिक करा" (Find a trainer) opens the in-mr heartspots page in a new tab', async ({ page }) => {
        const link = trainerCta(page);
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /heartfulness\.org\/in-mr\/heartspots/);
    });
});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-MR-PRC-010 | Universal Prayer page shows prayer text and multi-language section', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'सार्वत्रिक प्रार्थना', exact: true }))).toBeVisible();
        await expect(page.getByRole('heading', { name: /रात्री 9 वाजताची वैश्विक प्रार्थना जगातील विविध भाषांमध्ये/ })).toBeVisible();
    });

    test(`HFN-MR-PRC-011 | "${LISTEN}" loads and PLAYS the prayer`, async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, page.getByRole('button', { name: LISTEN }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
        const src = await currentTrack(page);
        expect(src).toMatch(/universal-pr?ayer|universal-player|prayer/i);
        test.info().annotations.push({ type: 'audio', description: `Universal Prayer: ${src.split('/').pop()}` });
    });

    test('HFN-MR-PRC-012 | "पीडीएफ देखें" (VIEW PDF) opens the prayer PDF (new tab)', async ({ page }) => {
        // Headless browsers download PDFs instead of showing them: check target=_blank + HTTP 200.
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'पीडीएफ देखें' }), /Universal_Prayer.*\.pdf/i);
    });
});

// Personal Trainer (/in-mr/meditate-online/, logged in) is intentionally NOT covered: no sign-in scenarios for in-mr.

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
