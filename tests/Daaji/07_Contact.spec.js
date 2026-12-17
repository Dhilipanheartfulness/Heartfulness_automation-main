// Daaji.org | 07 Contact: page parts, mailto, social (new tab: URL + close), every field validation, mandatory fields,
// terms links, topic, reCAPTCHA, FAQ. The form is NEVER sent: Send needs the reCAPTCHA (manual case DJ-CON-M01) and every
// non-GET request to the site is blocked as a safety net.
const DJ = require('./daaji');
const { H, C, T, KD, expect } = DJ;
const test = require('../Heartfulness.org/_shared/flow').createFlow('Daaji | 07 Contact');

const form = (page) => page.locator('form').filter({ has: page.locator('[name="email"]') }).first();
const f = (page, name) => form(page).locator(`[name="${name}"]`);
const send = (page) => form(page).getByRole('button', { name: 'Send' });
const terms = (page) => form(page).getByRole('checkbox').first();
const EMAIL_MSG = 'Please enter a valid email address.';

/** Never send: abort every POST / PUT from the contact page. */
async function blockWrites(page) {
    await page.route('**/*', (route) => (['POST', 'PUT', 'PATCH', 'DELETE'].includes(route.request().method()) && !/google\.com\/recaptcha|gstatic/.test(route.request().url()) ? route.abort() : route.continue()));
}
async function fill(page, name, value) {
    const el = f(page, name);
    await el.click();
    await el.fill(value);
    await el.blur();
}

test.describe('Contact', () => {
    test.beforeEach(async ({ page }) => { await blockWrites(page); await DJ.open(page, '/contact'); await expect(form(page)).toBeVisible({ timeout: 30000 }); });

    test(T('DJ-CON-001'), async ({ page }) => {
        await expect(DJ.heading(page, /^Contact$/)).toBeVisible();
        await expect(DJ.heading(page, /^Drop us a line$/)).toBeVisible();
        await expect(form(page)).toContainText('Fields marked with an * are required');
        for (const l of ['Your Full Name', 'Email', 'Your Message', 'I agree to the terms and conditions']) await expect(form(page), l).toContainText(l);
        for (const n of ['name', 'email', 'your_message']) await expect(f(page, n), n).toBeVisible();
        await expect(terms(page)).toBeVisible();
        await expect(send(page)).toBeVisible();
        await expect(DJ.heading(page, /Your Questions, Answered/)).toBeVisible();
        for (const [name] of C.SOCIAL) await expect(page.locator('a[target="_blank"]').filter({ has: page.locator(`img[alt*="${name === 'X' ? 'Twitter' : name}" i], [aria-label*="${name}" i]`) }).or(page.locator('a[target="_blank"]', { hasText: new RegExp(name === 'X' ? 'Twitter' : name) })).first(), name).toBeAttached();
    });

    test(T('DJ-CON-002'), async ({ page }) => {
        await expect(page.locator('a[href="mailto:daaji@heartfulness.org"]').filter({ visible: true }).first()).toBeVisible();
    });

    test(T('DJ-CON-003'), async ({ page }) => {
        const icons = page.locator('a[target="_blank"]').filter({ visible: true }).filter({ hasNot: page.locator('xpath=ancestor::footer') });
        const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !a.closest('footer') && a.offsetWidth).map((a) => a.getAttribute('href')));
        expect(hrefs.length, 'social links on the contact page').toBeGreaterThanOrEqual(4);
        for (const href of hrefs) {
            await DJ.open(page, '/contact');
            const re = C.SOCIAL.find(([, r]) => r.test(href));
            expect(re, `${href} is one of Daaji's social pages`).toBeTruthy();
            await DJ.newTab(page, page.locator(`a[target="_blank"][href="${href}"]`).filter({ visible: true }).filter({ hasNot: page.locator('xpath=ancestor::footer') }).first(), re[1]);
        }
        expect(await icons.count()).toBeGreaterThan(0);
    });

    test(T('DJ-CON-004'), async ({ page }) => {
        await expect(send(page)).toBeDisabled();
    });

    test(T('DJ-CON-005'), async ({ page }) => {
        for (const v of ['abc', 'abc@x', 'a b@c.com', 'abc@.com', '@mail.com']) {
            await fill(page, 'email', v);
            await expect(form(page).getByText(EMAIL_MSG), `"${v}" is rejected`).toBeVisible({ timeout: 5000 });
            await expect(send(page), `"${v}": Send disabled`).toBeDisabled();
        }
        await fill(page, 'email', 'test.user@example.com');
        await expect(form(page).getByText(EMAIL_MSG), 'a valid e-mail clears the message').toHaveCount(0);
    });

    test(T('DJ-CON-006'), async ({ page }) => {
        // the field's info icon states the rule
        await page.getByRole('button', { name: 'More information' }).hover();
        await expect(page.getByRole('tooltip').or(page.getByText('Name should be alphabet')).first()).toContainText('Name should be alphabet', { timeout: 10000 });
        const accepted = [];
        for (const v of ['12@@', 'Test123', '@@@']) {
            await fill(page, 'name', v);
            await page.waitForTimeout(500);
            const err = await form(page).getByText(/alphabet|invalid|only letters|valid name/i).filter({ visible: true }).count();
            if (!err) accepted.push(v);
        }
        if (accepted.length) H.knownDefect(test, ...KD('DEF-DJ-FORM-1'));
        expect(accepted, 'names with digits / symbols accepted without an error').toEqual([]);
    });

    test(T('DJ-CON-007'), async ({ page }) => {
        const valid = { name: 'Test User', email: 'test.user@example.com', your_message: 'Automation check - please ignore.' };
        for (const n of Object.keys(valid)) await fill(page, n, valid[n]);
        await terms(page).click();
        await expect(terms(page)).toHaveAttribute('aria-checked', 'true');
        await expect(send(page), 'all fields valid but reCAPTCHA not solved').toBeDisabled();
        for (const missing of Object.keys(valid)) {
            await fill(page, missing, '');
            await expect(send(page), `${missing} empty -> Send disabled`).toBeDisabled();
            await fill(page, missing, valid[missing]);
        }
        await terms(page).click();
        await expect(terms(page)).toHaveAttribute('aria-checked', 'false');
        await expect(send(page), 'terms unticked -> Send disabled').toBeDisabled();
    });

    test(T('DJ-CON-008'), async ({ page }) => {
        await terms(page).click();
        await expect(terms(page)).toHaveAttribute('aria-checked', 'true');
        await terms(page).click();
        await expect(terms(page)).toHaveAttribute('aria-checked', 'false');
        for (const [name, path] of [['terms', '/terms-of-use'], ['conditions', '/privacy-policy']]) {
            await DJ.open(page, '/contact');
            await DJ.clickTo(page, form(page).getByRole('link', { name, exact: true }), path, { what: `form link "${name}"` });
        }
    });

    test(T('DJ-CON-009'), async ({ page }) => {
        // the topic list sits next to the form fields but outside the <form> element: find it by its options
        const sel = page.locator('select').filter({ has: page.locator('option', { hasText: 'Getting Started' }) }).first();
        await expect(sel).toBeVisible();
        const opts = await sel.evaluate((s) => [...s.options].map((o) => o.text.trim()));
        expect(opts).toEqual(expect.arrayContaining(['Getting Started', 'General Questions']));
        for (const o of ['General Questions', 'Getting Started']) {
            await sel.selectOption({ label: o });
            expect(await sel.evaluate((s) => s.options[s.selectedIndex].text.trim())).toBe(o);
        }
    });

    test(T('DJ-CON-010'), async ({ page }) => {
        const frame = page.locator('iframe[src*="recaptcha/api2/anchor"]').first();
        await frame.scrollIntoViewIfNeeded();
        await expect(frame).toBeVisible({ timeout: 45000 });
        await expect(page.frameLocator('iframe[src*="recaptcha/api2/anchor"]').locator('#recaptcha-anchor')).toBeVisible({ timeout: 45000 });
    });

    test(T('DJ-CON-011'), async ({ page }) => {
        const qs = page.locator('button[aria-expanded]').filter({ visible: true }).filter({ hasNot: page.locator('xpath=ancestor::header') });
        const n = await qs.count();
        expect(n, 'FAQ questions').toBeGreaterThan(0);
        for (let i = 0; i < n; i++) {
            const q = qs.nth(i);
            await q.scrollIntoViewIfNeeded();
            await q.click();
            await expect(q, `FAQ ${i + 1} opens`).toHaveAttribute('aria-expanded', 'true');
            const panel = await q.getAttribute('aria-controls');
            if (panel) await expect(page.locator(`[id="${panel}"]`), `FAQ ${i + 1} answer`).toBeVisible();
            await q.click();
            await expect(q, `FAQ ${i + 1} closes`).toHaveAttribute('aria-expanded', 'false');
        }
    });

    test(T('DJ-CON-012'), async ({ page }) => {
        for (const [name, path] of [['The Speaking Tree', '/publications/speaking-tree'], ['Huffington Post', '/publications/huffington-post']]) {
            await DJ.open(page, '/contact');
            await DJ.clickTo(page, page.locator(`a[href="${path}"]`).filter({ hasText: name }).filter({ visible: true }).filter({ hasNot: page.locator('xpath=ancestor::footer') }).first(), path, { what: name });
        }
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
