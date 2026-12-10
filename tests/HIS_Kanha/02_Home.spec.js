// HIS Kanha | 02 Home page: hero video and sections. Photos are real school photos: checked for loading only.
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { T } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 02 Home');
test.use({ actionTimeout: 15000 });

test.describe('Home', () => {
    test(T('HISK-HOME-001'), async ({ page }) => {
        await X.open(page, C.BASE, '/');
        const video = page.locator('video').first();
        await expect(video).toBeVisible();
        const v = await video.evaluate((el) => ({ autoplay: el.autoplay, muted: el.muted, loop: el.loop, src: el.currentSrc }));
        expect(v.src, 'video source').toMatch(/\.mp4/);
        expect(v.autoplay && v.muted && v.loop, `autoplay ${v.autoplay}, muted ${v.muted}, loop ${v.loop}`).toBe(true);
        await page.bringToFront(); // a visible (headed) window behind others may hold the video back
        const t1 = await video.evaluate((el) => el.currentTime);
        await expect.poll(() => video.evaluate((el) => el.currentTime), { message: 'video is playing (time advances)', timeout: 30000 }).toBeGreaterThan(t1);
        expect(await video.evaluate((el) => el.paused)).toBe(false);
    });

    test(T('HISK-HOME-002'), async ({ page }) => {
        await X.open(page, C.BASE, '/');
        await X.scrollAll(page);
        for (const h of ['Our Motto', 'Our Vision', 'Learning at HIS', 'The HIS Campus']) await expect(page.getByRole('heading', { name: h, exact: true }), h).toBeVisible();
        await expect(page.getByText('“All knowledge stems from the heart.”', { exact: true })).toBeVisible();
        await expect(page.getByText(/Heartfulness International School aspires for excellence/)).toBeVisible();
        await expect(page.getByText(/We use the rigorous Cambridge International Assessment Curriculum/)).toBeVisible();
        await expect(page.getByText(/Created as an educational sanctuary/)).toBeVisible();
        const img = await X.imageReport(page, 'main, body');
        console.log(`   i home images: ${img.total}, broken ${img.broken.length}`);
        expect(img.broken, 'broken images').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
