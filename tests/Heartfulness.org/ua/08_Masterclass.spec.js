// HFN ua | Майстер Класи (masterclasses_ua/): the Ukrainian masterclass page - intro, 3-day schedule, the 3 video links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
//
// ua specifics (verified on the live page, 01-Dec-2026): ua has its OWN masterclass page /ua/masterclasses_ua/
// (/ua/masterclass/ is 404). It has NO registration / question forms and NO language picker: each of the 3 days
// ("День 1/2/3") has one "Переглянути Nй майстер-клас" link (hfn.li/ukr_mcN -> the Ukrainian YouTube video, new tab).
// So the in-en Masterclass form scenarios (HFN-MC-010..045) and language-list scenarios are not mirrored.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ua | 08 Masterclass - intro, schedule, video links');

const PATH = 'masterclasses_ua/';
const DAYS = [
    // [day, title shown, video link text]
    [1, 'Розслабтеся. Медитуйте', 'Переглянути 1й майстер-клас'],
    [2, 'Відновлюйтесь', 'Переглянути 2й майстер-клас'],
    [3, "З'єднуйтесь", 'Переглянути 3й майстер-клас'],
];

/** Is a YouTube video available? (YouTube oEmbed answers 200 for available videos, 401/404 otherwise.) */
async function youtubeAvailable(request, href) {
    const r = await request.get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(href)}`, { failOnStatusCode: false, timeout: 30000 }).catch(() => null);
    return r ? r.status() : 0;
}

test.describe('Masterclass - page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-UA-MC-001 | Page loads with the intro (free online series of 3 masterclasses with Daaji) and the schedule', async ({ page }) => {
        const main = page.locator('main');
        await expect(main).toContainText('Онлайн-серія з 3 безкоштовних медитацій');
        await expect(main).toContainText('майстер-класи з Дааджі');
        await expect(main).toContainText('розклад');
        for (const [, title] of DAYS) await expect(main, `day title ${title}`).toContainText(title);
    });

    test('HFN-UA-MC-002 | Header Практика > Майстер Класи opens this page', async ({ page }) => {
        await H.openPage(page);
        await H.openHeaderMenu(page, H.L.explore);
        await H.verifySameTab(page, H.visible(page.getByRole('link', { name: /Майстер Класи/i })), /\/ua\/masterclasses_ua\/?$/, { goBack: false });
    });

    for (const [n, title, linkText] of DAYS) {
        test(`HFN-UA-MC-00${2 + n} | Day ${n} (${title}): "${linkText}" opens the Ukrainian masterclass video (new tab, available, closed)`, async ({ page, request }) => {
            const link = page.getByRole('link', { name: new RegExp(H.esc(linkText)) }).first();
            await H.scrollTo(link);
            await expect(link).toHaveAttribute('target', '_blank');
            const url = await H.verifyNewTab(page, link, /youtube\.com\/watch|youtu\.be\/|hfn\.li\/ukr_mc/, { force: true });
            test.info().annotations.push({ type: 'video', description: `Day ${n}: ${url}` });
            const video = /youtube|youtu\.be/.test(url) ? url : (await request.get(url, { maxRedirects: 5 })).url();
            expect(await youtubeAvailable(request, video), `Day ${n} video should be available on YouTube`).toBe(200);
        });
    }
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
