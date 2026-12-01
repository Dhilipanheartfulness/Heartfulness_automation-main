// HFN ua | Практика (Explore) > Індивідуальна Практика (four daily practices + Молитва за людство), Молитва За Людство page
// Mirrors tests/Heartfulness.org/in-en/09_Practices.spec.js (IDs HFN-PRC-xxx -> HFN-UA-PRC-xxx). Verified on the live ua page 01-Dec-2026.
// Not mirrored: ua practices have NO videos (only "СЛУХАТИ АУДІО"), no "Find a trainer" call-to-action, the 5th practice
// (#row_explore_Hiding_this_meditation_for_now) is empty, and the Universal Prayer page has no PDF link (HFN-PRC-003/005/006/012 omitted).
// All ua audio tracks (UA_Relaxation / UA_Meditation / UA_Cleaning / UA_Prayer / UA_Universal_Prayer) come from the production host.
// Sign-in / Personal Trainer (logged in) is out of scope for ua.
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//npx playwright test tests/Heartfulness.org/ua/09_Practices.spec.js --project=chromium --headed
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 09 Practices - audio & video playback, Universal Prayer');

const LISTEN = 'СЛУХАТИ АУДІО'; // in-en "LISTEN AUDIO"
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

// [section id, Ukrainian name, expected audio track (all sections share one player, so the track proves the right audio loaded)]
const SECTIONS = [
    ['row_relaxation', 'Релаксація', /UA_Relaxation/i],
    ['row_meditation', 'Медитація', /UA_Meditation/i],
    ['row_cleaning', 'Очищення', /UA_Cleaning/i],
    ['row_inner-connect', 'Внутрішнє з\'єднання', /UA_Prayer/i],
];

test.describe('Heartfulness practices', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'heartfulness-practices/'); });

    test('HFN-UA-PRC-001 | Page shows Чотири щоденні практики (Four daily practices), each practice and Молитва за людство (Prayer for humanity)', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Чотири щоденні практики', exact: true }).first()).toBeVisible();
        for (const h of ['Релаксація', 'Медитація', 'Очищення', 'Внутрішнє з\'єднання', 'Молитва за людство']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeVisible();
        }
    });

    for (const [id, name, track] of SECTIONS) {
        test(`HFN-UA-PRC-002 | ${name}: "${LISTEN}" loads the right track and PLAYS it`, async ({ page }) => {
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

    }

    test(`HFN-UA-PRC-007 | Молитва за людство (Prayer for humanity) section: "${LISTEN}" loads and PLAYS the universal prayer audio`, async ({ page }) => {
        const section = page.locator('#row_prayer');
        await H.scrollTo(section);
        test.setTimeout(180000);
        await listenAudio(page, section.getByRole('button', { name: LISTEN }));
        await expectAudioReady(page);
        await H.expectAudioPlays(page); // the audio plays
        const src = await currentTrack(page);
        test.info().annotations.push({ type: 'audio', description: `Practices > Молитва за людство: ${src.split('/').pop()}` });
        // ...and it must be the PRAYER (in-en DEF-018 / jp: a meditation track is played instead)
        if (!/Universal_Prayer/i.test(src)) H.knownDefect(test, 'DEF-UA-PRC-1', 'Practices > Молитва за людство: "СЛУХАТИ АУДІО" plays a meditation recording instead of the universal prayer audio');
        await page.keyboard.press('Escape');
        expect(src, 'the universal prayer section should play the prayer audio').toMatch(/Universal_Prayer/i);
    });

    test('HFN-UA-PRC-004 | Молитва за людство "Детальніше" (Read More) opens the Universal Prayer page', async ({ page }) => {
        const link = page.locator('#row_prayer').getByRole('link', { name: 'Детальніше' }).first();
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /\/ua\/universal-prayer\/?$/, { goBack: false });
    });

});

test.describe('Universal Prayer', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, 'universal-prayer/'); });

    test('HFN-UA-PRC-010 | Молитва За Людство page shows Молитва за все людство (Prayer for all humanity) and Всесвітня Молитва (Universal Prayer)', async ({ page }) => {
        await expect(H.visible(page.getByRole('heading', { name: 'Молитва за все людство', exact: true }))).toBeVisible();
        await expect(H.visible(page.getByRole('heading', { name: 'Всесвітня Молитва', exact: true }))).toBeVisible();
    });

    test(`HFN-UA-PRC-011 | "${LISTEN}" loads and PLAYS the prayer`, async ({ page }) => {
        test.setTimeout(180000);
        await listenAudio(page, page.getByRole('button', { name: LISTEN }).first());
        await expectAudioReady(page);
        await H.expectAudioPlays(page);
        const src = await currentTrack(page);
        expect(src).toMatch(/UA_Universal_Prayer/i);
        test.info().annotations.push({ type: 'audio', description: `Universal Prayer: ${src.split('/').pop()}` });
    });

});

// Personal Trainer (/ua/meditate-online/, logged in) is intentionally NOT covered: no sign-in scenarios for ua.

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
