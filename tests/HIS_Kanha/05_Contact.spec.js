// HIS Kanha | 05 Contact page and form - full field validations. The form request is answered INSIDE the page
// (nothing reaches the school's sheet); a scenario refuses to press Send unless that stub is active.
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { H } = X;
const { T, KD } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 05 Contact');
test.use({ actionTimeout: 15000 });

const M = C.FORM.msg;
const VALID = () => ({ firstName: 'Qa', lastName: 'Tester', email: X.testEmail('kanha'), message: 'Automation test - please ignore' });
let sent;
async function openContact(page) {
    sent = await X.blockForm(page, C.FORM.api);
    await X.open(page, C.BASE, '/contact');
    await expect(page.locator('form [name=firstName]')).toBeVisible();
}
const form = (page) => page.locator('form');
async function fill(page, values) { for (const [k, v] of Object.entries(values)) await form(page).locator(`[name=${k}]`).fill(v); }
async function send(page) {
    await X.assertBlocked(page);
    await form(page).getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(1200);
}
/** Error lines shown in the form. */
const errors = async (page) => (await form(page).innerText()).split('\n').map((s) => s.trim()).filter((l) => /required|invalid|valid|must|least|characters|allowed/i.test(l));

test.describe('Contact page', () => {
    test(T('HISK-CON-001'), async ({ page }) => {
        await openContact(page);
        await expect(page.getByRole('heading', { name: 'What’s best for your child?' })).toBeVisible();
        await expect(page.getByText(/Give your child the opportunity to discover/)).toBeVisible();
        for (const h of ['Address', 'Email', 'Social Media']) await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible();
        const body = page.locator('body');
        await expect(body).toContainText(`Pincode - ${C.CONTACT.pincode}`);
        const links = await page.locator('a').evaluateAll((as) => as.filter((a) => !a.closest('header, footer')).map((a) => ({ href: a.getAttribute('href'), name: (a.innerText || a.getAttribute('aria-label') || (a.querySelector('img') || {}).alt || '').trim() })));
        console.log(`   i contact links: ${JSON.stringify(links)}`);
        for (const net of ['instagram', 'linkedin', 'youtube']) expect(links.some((l) => (l.href || '').includes(net)), `${net} link`).toBe(true);
        const mail = links.find((l) => /^mailto:/.test(l.href || ''));
        expect(mail, 'e-mail link').toBeTruthy();
        H.knownDefect(test, ...KD('DEF-HISK-CON-1'));
        expect(mail.href, 'e-mail link').toBe(`mailto:${C.CONTACT.email}`);
        H.knownDefect(test, ...KD('DEF-HISK-A11Y-2'));
        expect(links.filter((l) => !l.name).map((l) => l.href), 'links without a name').toEqual([]);
    });

    test(T('HISK-CON-002'), async ({ page }) => {
        test.setTimeout(180000);
        await openContact(page);
        const failed = [];
        for (const [net, url] of [['instagram', C.EXT.instagram], ['linkedin', C.EXT.linkedin], ['youtube', C.EXT.youtube]]) {
            // the contact block's own icon (not the footer's link to the same profile)
            const all = page.locator(`a[href*="${net}"]`);
            const i = await all.evaluateAll((as) => as.findIndex((x) => !x.closest('footer')));
            expect(i, `${net} icon on the contact page`).toBeGreaterThanOrEqual(0);
            const link = all.nth(i);
            try { await H.verifyNewTab(page, link, url, { timeout: 45000 }); } catch (e) { failed.push(`${net}: ${e.message.split('\n')[0]}`); }
        }
        expect(failed).toEqual([]);
    });
});

test.describe('Contact form validations', () => {
    test(T('HISK-CON-003'), async ({ page }) => {
        await openContact(page);
        await send(page);
        expect(await errors(page)).toEqual([M.first, M.last, M.email, M.message]);
        expect(sent, 'nothing sent').toEqual([]);
    });

    test(T('HISK-CON-004'), async ({ page }) => {
        await openContact(page);
        await fill(page, { firstName: '   ', lastName: '   ', email: VALID().email, message: '   ' });
        await send(page);
        expect(await errors(page)).toEqual([M.first, M.last, M.message]);
        expect(sent, 'nothing sent').toEqual([]);
    });

    test(T('HISK-CON-005'), async ({ page }) => {
        await openContact(page);
        const bad = [];
        for (const email of ['abc', 'abc@', 'abc@mail', '@mail.com', 'abc mail@x.com', 'abc@@mail.com']) {
            await fill(page, { ...VALID(), email });
            await send(page);
            const native = await form(page).locator('[name=email]').evaluate((i) => i.validationMessage);
            const shown = await errors(page);
            console.log(`   i "${email}": browser "${native}" | site ${JSON.stringify(shown)}`);
            if (!native && !shown.includes(M.emailFormat)) bad.push(`${email}: no message`);
            if (sent.length) { bad.push(`${email}: SENT`); sent.length = 0; }
        }
        expect(bad).toEqual([]);
    });

    test(T('HISK-CON-006'), async ({ page }) => {
        await openContact(page);
        await fill(page, { ...VALID(), firstName: '12345', lastName: '@@##' });
        await send(page);
        const shown = await errors(page);
        console.log(`   i digits / symbols as names: messages ${JSON.stringify(shown)}, sent ${sent.length}`);
        expect(shown, 'name messages').toEqual([M.letters, M.letters]);
        expect(sent.length, 'not sent').toBe(0);
        // names with a space are real names and must be accepted
        await fill(page, { ...VALID(), firstName: 'Anne Marie', lastName: 'De Souza' });
        await send(page);
        const spaced = await errors(page);
        console.log(`   i "Anne Marie" / "De Souza": messages ${JSON.stringify(spaced)}, sent ${sent.length}`);
        expect(spaced, 'names with a space accepted').toEqual([]);
        expect(sent.length, 'sent').toBe(1);
    });

    test(T('HISK-CON-007'), async ({ page }) => {
        await openContact(page);
        await fill(page, { ...VALID(), firstName: 'a'.repeat(300), message: 'm'.repeat(5000) });
        const kept = await form(page).evaluate((f) => ({ first: f.querySelector('[name=firstName]').value.length, message: f.querySelector('[name=message]').value.length }));
        console.log(`   i kept: first name ${kept.first} characters, message ${kept.message}`);
        H.knownDefect(test, ...KD('DEF-HISK-FORM-2'));
        expect(kept.first, 'first name limited').toBeLessThanOrEqual(100);
        expect(kept.message, 'message limited').toBeLessThanOrEqual(3000);
    });
});

test.describe('Contact form submit', () => {
    test(T('HISK-CON-008'), async ({ page }) => {
        await openContact(page);
        const v = VALID();
        await fill(page, v);
        await send(page);
        await expect.poll(() => sent.length, { message: 'request sent (answered in the page)', timeout: 10000 }).toBe(1);
        const body = sent[0].body;
        console.log(`   i request to ${sent[0].url}: ${JSON.stringify(body).slice(0, 300)}`);
        expect(sent[0].url).toMatch(C.FORM.api);
        expect(body.formData || body, 'form fields').toMatchObject(v);
        await expect(page.getByText(M.ok)).toBeVisible();
        expect(await form(page).evaluate((f) => [...f.querySelectorAll('input, textarea')].map((i) => i.value).filter(Boolean)), 'form cleared').toEqual([]);
    });

    test(T('HISK-CON-009'), async ({ page }) => {
        await openContact(page);
        await fill(page, VALID());
        await send(page);
        await expect.poll(() => sent.length, { timeout: 10000 }).toBe(1);
        const keys = Object.keys(sent[0].body || {});
        console.log(`   i request keys: ${JSON.stringify(keys)}`);
        H.knownDefect(test, ...KD('DEF-HISK-SEC-1'));
        expect(JSON.stringify(sent[0].body), 'storage configuration in the browser request').not.toMatch(/googleSheetId|sheet/i);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
