// HIS Kanha | 07 End-to-end visitor journeys through the header (desktop and phone) and the browser history.
// The contact form request is answered inside the page - nothing reaches the school.
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { H } = X;
const { T } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 07 Flows');
test.use({ actionTimeout: 15000 });

const P = (name) => C.PAGES.find((p) => p.name === name);
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const step = (n, text) => console.log(`   > step ${n}: ${text}`);
const toggle = (page) => page.getByRole('button', { name: 'Toggle menu' });
/** Phone: open the menu, tap an item, the page opens and the menu closes. */
async function phoneGo(page, name) {
    if (!(await X.headerLink(page, name).isVisible())) await toggle(page).click();
    await X.headerLink(page, name).click();
    await X.expectPage(page, C.BASE, P(name));
    await expect(X.headerLink(page, name), `menu closes after tapping ${name}`).toHaveCount(0);
}
async function pickCurriculum(page, grade, subject) {
    await btn(page, grade).click();
    await btn(page, subject).click();
    const map = new RegExp(`HIS [A-Z ()]*${subject.toUpperCase()}[A-Z ()]* CURRICULUM.*?\\d+ LEARNING OUTCOMES`);
    await expect.poll(async () => map.test((await page.locator('body').innerText()).replace(/\s+/g, ' ')), { message: `${grade} / ${subject} map shown`, timeout: 10000 }).toBe(true);
}
async function sendContact(page, sent) {
    const form = page.locator('form');
    const v = { firstName: 'Qa', lastName: 'Tester', email: X.testEmail('kanha-flow'), message: 'Automation journey test - please ignore' };
    for (const [k, val] of Object.entries(v)) await form.locator(`[name=${k}]`).fill(val);
    await X.assertBlocked(page);
    await form.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => sent.length, { message: 'one request (answered in the page)', timeout: 10000 }).toBe(1);
    expect(sent[0].body.formData || sent[0].body).toMatchObject(v);
    await expect(page.getByText(C.FORM.msg.ok)).toBeVisible();
}

test.describe('Desktop journey', () => {
    test(T('HISK-FLOW-001'), async ({ page }) => {
        test.setTimeout(300000);
        const sent = await X.blockForm(page, C.FORM.api);
        step(1, 'home page and its video');
        await X.open(page, C.BASE, '/');
        await X.expectPage(page, C.BASE, P('Home'));
        await expect.poll(() => page.locator('video').first().evaluate((v) => v.currentTime), { timeout: 15000 }).toBeGreaterThan(0);
        step(2, 'header Curriculum, grade 1ST, Mathematics');
        await X.headerLink(page, 'Curriculum').click();
        await X.expectPage(page, C.BASE, P('Curriculum'));
        await pickCurriculum(page, '1ST', 'Mathematics');
        step(3, 'header Photographs, View More');
        await X.headerLink(page, 'Photographs').click();
        await X.expectPage(page, C.BASE, P('Photographs'));
        const count = () => page.locator('img').evaluateAll((l) => l.filter((i) => !i.closest('header, footer')).length);
        const before = await count();
        await X.scrollAll(page);
        await page.getByText('View More', { exact: true }).filter({ visible: true }).first().click();
        await expect.poll(count, { timeout: 15000 }).toBeGreaterThan(before);
        step(4, 'header FAQs, open "Which classes are currently open?"');
        await X.headerLink(page, 'FAQs').click();
        await X.expectPage(page, C.BASE, P('FAQs'));
        const q = btn(page, C.FAQS[1]);
        const box = q.locator('xpath=..');
        const closed = (await box.innerText()).length;
        await q.click();
        await expect.poll(async () => (await box.innerText()).length).toBeGreaterThan(closed + 20);
        step(5, 'header Contact Us, send an enquiry (answered in the page)');
        await X.headerLink(page, 'Contact Us').click();
        await X.expectPage(page, C.BASE, P('Contact Us'));
        await sendContact(page, sent);
        step(6, 'header Apply now (new tab)');
        await H.verifyNewTab(page, X.headerLink(page, 'Apply now'), C.EXT.apply, { timeout: 60000 });
        await X.expectPage(page, C.BASE, P('Contact Us'));
        step(7, 'logo back home');
        await page.locator('header a').filter({ has: page.getByRole('img', { name: 'Heartfulness International School' }) }).first().click();
        await X.expectPage(page, C.BASE, P('Home'));
    });
});

test.describe('Phone journey', () => {
    test(T('HISK-FLOW-002'), async ({ page }) => {
        test.setTimeout(300000);
        await page.setViewportSize({ width: 390, height: 844 });
        const sent = await X.blockForm(page, C.FORM.api);
        step(1, 'home page on a phone');
        await X.open(page, C.BASE, '/');
        step(2, 'menu > Curriculum, UKG, English');
        await phoneGo(page, 'Curriculum');
        await pickCurriculum(page, 'UKG', 'English');
        step(3, 'menu > FAQs, open a question');
        await phoneGo(page, 'FAQs');
        const q = btn(page, C.FAQS[2]);
        const box = q.locator('xpath=..');
        const closed = (await box.innerText()).length;
        await q.click();
        await expect.poll(async () => (await box.innerText()).length).toBeGreaterThan(closed + 20);
        step(4, 'menu > Contact Us, send');
        await phoneGo(page, 'Contact Us');
        await sendContact(page, sent);
        step(5, 'menu > Apply now (new tab)');
        await toggle(page).click();
        await H.verifyNewTab(page, X.headerLink(page, 'Apply now'), C.EXT.apply, { timeout: 60000 });
        step(6, 'menu > Home');
        await phoneGo(page, 'Home');
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'fits the phone').toBeLessThanOrEqual(1);
    });
});

test.describe('History', () => {
    test(T('HISK-FLOW-003'), async ({ page }) => {
        test.setTimeout(240000);
        const route = C.NAV.map(P);
        await X.open(page, C.BASE, '/');
        for (const p of route.slice(1)) { await X.headerLink(page, p.name).click(); await X.expectPage(page, C.BASE, p); }
        for (let i = route.length - 2; i >= 0; i--) { await page.goBack(); await X.expectPage(page, C.BASE, route[i]); }
        for (let i = 1; i < route.length; i++) { await page.goForward(); await X.expectPage(page, C.BASE, route[i]); }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
