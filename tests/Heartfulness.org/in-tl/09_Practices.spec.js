// HFN in-tl | అన్వేషించండి (Explore) > Four daily practices (రోజువారీ నాలుగు సాధనలు), Universal Prayer (విశ్వప్రార్థన)
// Mirrors tests/Heartfulness.org/in-en/09_Practices.spec.js (same scenarios, IDs HFN-PRC-xxx -> HFN-TL-PRC-xxx).
// Not mirrored: the 5th practice "Explore the art of letting go" (#row_explore) does not exist on in-tl;
// sign-in / Personal Trainer (logged in) is out of scope for in-tl.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/in-tl/09_Practices.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-tl | 09 Practices - audio & video playback, Universal Prayer');

const LISTEN = 'ఆడియో వినండి'; // in-en "LISTEN AUDIO"
// "ఇక్కడ క్లిక్ చేయండి" (in-en "CLICK HERE").
const trainerCta = (page) => page.locator('#row_callToAction a').filter({ hasText: 'ఇక్కడ క్లిక్ చేయండి' }).first();

/** After ఆడియో వినండి: an <audio> element has a source and that file is reachable (HTTP 200/206). */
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

// [section id, Telugu name, expected audio track (all sections share one player, so the track proves the right audio loaded)]
// in-tl plays the ENGLISH recordings (Heartfulness_<Practice>_English.mp3) - no Telugu audio [DEF-TL-PRC-3, HFN-TL-PRC-002b].
const SECTIONS = [
    ['row_relaxation', 'రిలాక్సేషన్', /Relaxation/i],
    ['row_meditation', 'ధ్యానం', /Meditation/i],
    ['row_cleaning', 'నిర్మలీకరణ', /Cleaning/i],
    ['row_inner-connect', 'ఇన్నర్ కనెక్ట్', /Prayer/i],
];

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-TL-PRC-001 | Page shows Four daily practices, each practice, Universal prayer and Find a trainer', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'రోజువారీనాలుగు సాధనలు', exact: true }).first()).toBeVisible();
        for (const h of ['రిలాక్సేషన్', 'ధ్యానం', 'నిర్మలీకరణ', 'ఇన్నర్ కనెక్ట్', 'విశ్వప్రార్థన', 'మీకు సమీపంలో ఉన్న ప్రశిక్షకుని కనుగొనండి']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-TL-PRC-002 | ${name}: "${LISTEN}" loads the right track and PLAYS it`, async ({ page }) => {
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

        test(`HFN-TL-PRC-003 | ${name}: video opens and PLAYS`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await openPlayer(page, section);
            const played = await H.expectYouTubePlays(page, section); // this section's own player: press Play -> time must advance
            test.info().annotations.push({ type: 'video', description: `${name}: ${played}` });
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-TL-PRC-008b | Practice audio files are served from the production asset host (not staging)', async ({ page }) => {
        const section = page.locator('#row_relaxation');
        await H.scrollTo(section);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }), /Relaxation/i);
        expect(await currentTrack(page), 'audio must come from the production asset host').not.toMatch(/staging/i);
    });

    test('HFN-TL-PRC-002b | The daily-practice audio is in Telugu [DEF-TL-PRC-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-PRC-3', 'The 4 daily-practice "ఆడియో వినండి" buttons on in-tl play the ENGLISH recordings (Heartfulness_<Practice>_English.mp3) - in-hi and in-mr play recordings in their own language');
        const section = page.locator('#row_relaxation');
        await H.scrollTo(section);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }), /Relaxation/i);
        expect(await currentTrack(page), 'Telugu recording expected').not.toMatch(/_English/i);
    });

    test(`HFN-TL-PRC-007 | Universal prayer section: "${LISTEN}" loads and PLAYS the prayer audio [DEF-TL-PRC-1]`, async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-PRC-1', 'Universal prayer (విశ్వప్రార్థన) "ఆడియో వినండి" plays Heartfulness_Meditation_English_….mp3 (the Meditation recording) instead of the prayer');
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

    test('HFN-TL-PRC-004 | Universal prayer "ఇంకా చదవండి" (Read More) opens the Universal Prayer page', async ({ page }) => {
        const link = page.getByRole('link', { name: 'ఇంకా చదవండి' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/in-tl\/universal-prayer\/?$/, { goBack: false });
    });

    test('HFN-TL-PRC-005 | "ఇక్కడ క్లిక్ చేయండి" (Find a trainer) links to heartspots on in-tl', async ({ page }) => {
        // in-en DEF-003 (link to /in/heartspots/) does not occur on in-tl: the href is /in-tl/heartspots/.
        const link = trainerCta(page);
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', /\/in-tl\/heartspots/);
    });

    test('HFN-TL-PRC-006 | "ఇక్కడ క్లిక్ చేయండి" (Find a trainer) opens the in-tl heartspots page in a new tab', async ({ page }) => {
        const link = trainerCta(page);
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /heartfulness\.org\/in-tl\/heartspots/);
    });
});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-TL-PRC-010 | Universal Prayer page shows prayer text and multi-language section', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'సార్వత్రిక ప్రార్థన', exact: true }))).toBeVisible();
        await expect(page.getByRole('heading', { name: /ప్రపంచంలోని వివిధ భాషలలో రాత్రి 9 గంటల విశ్వ ప్రార్థన/ })).toBeVisible();
    });

    test(`HFN-TL-PRC-011 | "${LISTEN}" loads and PLAYS the prayer`, async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, page.getByRole('button', { name: LISTEN }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
        const src = await currentTrack(page);
        expect(src).toMatch(/universal-pr?ayer|universal-player|prayer/i);
        test.info().annotations.push({ type: 'audio', description: `Universal Prayer: ${src.split('/').pop()}` });
    });

    test('HFN-TL-PRC-012 | "PDF చూడండి" (VIEW PDF) opens the prayer PDF (new tab)', async ({ page }) => {
        // Headless browsers download PDFs instead of showing them: check target=_blank + HTTP 200.
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'PDF చూడండి' }), /Universal_Prayer.*\.pdf/i);
    });
});

// Personal Trainer (/in-tl/meditate-online/, logged in) is intentionally NOT covered: no sign-in scenarios for in-tl.

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
