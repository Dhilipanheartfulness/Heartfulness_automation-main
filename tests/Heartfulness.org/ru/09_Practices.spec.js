// HFN ru | Исследовать (Explore) > Индивидуальная Практика (four daily practices), Всемирная Молитва (Universal Prayer)
// Mirrors tests/Heartfulness.org/in-en/09_Practices.spec.js (same scenarios, IDs HFN-PRC-xxx -> HFN-RU-PRC-xxx).
// Not mirrored: the 5th practice "Explore the art of letting go" (#row_explore) does not exist on ru;
// sign-in / Personal Trainer (logged in) is out of scope for ru.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ru/09_Practices.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ru | 09 Practices - audio & video playback, Universal Prayer');

const LISTEN = 'СЛУШАТЬ АУДИО'; // in-en "LISTEN AUDIO"
// "ПЕРЕЙТИ" (GO - in-en "CLICK HERE").
const trainerCta = (page) => page.locator('#row_callToAction a').filter({ hasText: 'ПЕРЕЙТИ' }).first();

/** After СЛУШАТЬ АУДИО: an <audio> element has a source and that file is reachable (HTTP 200/206). */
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

// [section id, Russian name, expected audio track (all sections share one player, so the track proves the right audio loaded)]
const SECTIONS = [
    ['row_relaxation', 'Релаксация', /Relaxation/i],
    ['row_meditation', 'Медитация', /Meditation/i],
    ['row_cleaning', 'Очищение', /Cleaning/i],
    ['row_inner-connect', 'Внутреннее соединение', /Prayer/i],
];

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-RU-PRC-001 | Page shows Four daily practices, each practice, Universal prayer and Find a trainer', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Четыре ежедневные практики', exact: true }).first()).toBeVisible();
        for (const h of ['Релаксация', 'Медитация', 'Очищение', 'Внутреннее соединение', 'Всемирная молитва', 'Найдите тренера рядом с вами']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-RU-PRC-002 | ${name}: "${LISTEN}" loads the right track and PLAYS it`, async ({ page }) => {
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

        test(`HFN-RU-PRC-003 | ${name}: video opens and PLAYS`, async ({ page }) => {
            test.setTimeout(180000); // media under parallel load
            const section = page.locator(`#${id}`);
            await H.scrollTo(section);
            await openPlayer(page, section);
            const played = await H.expectYouTubePlays(page, section); // this section's own player: press Play -> time must advance
            test.info().annotations.push({ type: 'video', description: `${name}: ${played}` });
            await page.keyboard.press('Escape');
        });
    }

    test('HFN-RU-PRC-008b | Practice audio files are served from the production asset host (not staging) [DEF-RU-PRC-3]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-PRC-3', 'The Russian practice audio ("СЛУШАТЬ АУДИО", e.g. relaxation_RU.mp3) is served from the STAGING asset server primary-assets.staging.heartfulness.org instead of the production host');
        const section = page.locator('#row_relaxation');
        await H.scrollTo(section);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }), /Relaxation/i);
        expect(await currentTrack(page), 'audio must come from the production asset host').not.toMatch(/staging/i);
    });

    test(`HFN-RU-PRC-007 | Всемирная молитва section: "${LISTEN}" loads and PLAYS the universal prayer audio`, async ({ page }) => {
        const section = page.locator('#row_prayer');
        await H.scrollTo(section);
        test.setTimeout(180000);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }));
        await expectAudioReady(page);
        await H.expectAudioPlays(page); // the audio plays
        const src = await currentTrack(page);
        test.info().annotations.push({ type: 'audio', description: `Practices > Всемирная молитва: ${src.split('/').pop()}` });
        // ...and it must be the PRAYER (in-en DEF-018 / jp: a meditation track is played instead)
        if (!/prayer/i.test(src)) H.knownDefect(test, 'DEF-RU-PRC-1', 'Practices > Всемирная молитва: "СЛУШАТЬ АУДИО" plays a meditation recording instead of the universal prayer audio');
        await page.keyboard.press('Escape');
        expect(src, 'the universal prayer section should play the prayer audio').toMatch(/prayer/i);
    });

    test('HFN-RU-PRC-004 | Universal prayer "Читать далее" (Read More) opens the Universal Prayer page', async ({ page }) => {
        const link = page.locator('#row_prayer').getByRole('link', { name: 'Читать далее' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/ru\/universal-prayer\/?$/, { goBack: false });
    });

    test('HFN-RU-PRC-005 | "ПЕРЕЙТИ" (Find a trainer) links to heartspots on ru', async ({ page }) => {
        // in-en DEF-003 (link to /in/heartspots/) does not occur on ru: the href is /ru/heartspots/.
        const link = trainerCta(page);
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', /\/ru\/heartspots/);
    });

    test('HFN-RU-PRC-006 | "ПЕРЕЙТИ" (Find a trainer) opens the ru heartspots page in a new tab', async ({ page }) => {
        const link = trainerCta(page);
        await H.scrollTo(link);
        await H.verifyNewTab(page, link, /heartfulness\.org\/ru\/heartspots/);
    });
});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-RU-PRC-010 | Всемирная Молитва page shows the prayer and the multi-language section', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Всемирная Молитва', exact: true }))).toBeVisible();
        await expect(page.getByRole('heading', { name: /Всемирная молитва в 21:00 на разных языках мира/ })).toBeVisible(); // 9 pm prayer in many languages
    });

    test(`HFN-RU-PRC-011 | "${LISTEN}" loads and PLAYS the prayer`, async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, page.getByRole('button', { name: LISTEN }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
        const src = await currentTrack(page);
        expect(src).toMatch(/universal-pr?ayer|universal-player|prayer/i);
        test.info().annotations.push({ type: 'audio', description: `Universal Prayer: ${src.split('/').pop()}` });
    });

    test('HFN-RU-PRC-012 | "СМОТРЕТЬ PDF" (VIEW PDF) opens the prayer PDF (new tab)', async ({ page }) => {
        // Headless browsers download PDFs instead of showing them: check target=_blank + HTTP 200.
        await H.verifyFileLink(page.request, page.getByRole('link', { name: 'СМОТРЕТЬ PDF' }), /Universal_Prayer.*\.pdf/i);
    });

    test('HFN-RU-PRC-013 | "СМОТРЕТЬ PDF" is served from the production asset host (not staging) [DEF-RU-PRC-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RU-PRC-2', 'The Universal Prayer "СМОТРЕТЬ PDF" (VIEW PDF) link points to the STAGING asset server primary-assets.staging.heartfulness.org instead of the production host');
        await expect(page.getByRole('link', { name: 'СМОТРЕТЬ PDF' })).not.toHaveAttribute('href', /staging/i, { timeout: 3000 });
    });
});

// Personal Trainer (/ru/meditate-online/, logged in) is intentionally NOT covered: no sign-in scenarios for ru.

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
