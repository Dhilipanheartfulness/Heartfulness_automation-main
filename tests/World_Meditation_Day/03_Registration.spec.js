// World Meditation Day | 03 Registration - REAL registrations on STAGING (fake names, public Mailinator inboxes).
// E-mail only: the WhatsApp OTP is not automated (agreed with the tester). Duplicate rule: Name AND Email.
// The confirmation e-mails are checked together by the last scenario (WMD-REG-010), so no scenario waits for mail.
const { expect } = require('@playwright/test');
const W = require('./wmd');
const { H, C, T, KD } = W;
const test = require('../Heartfulness.org/_shared/flow').createFlow('World Meditation Day | 03 Registration');
test.use({ actionTimeout: 20000 });

/** Mail expectations: inbox -> { names: [registered names], scenario ids } */
const inboxes = new Map();
const expectMail = (id, email, name) => {
    const k = email.toLowerCase();
    if (!inboxes.has(k)) inboxes.set(k, { email: k, names: [], ids: [] });
    inboxes.get(k).names.push(name);
    inboxes.get(k).ids.push(id);
};

/** Register on a freshly loaded page; asserts the outcome. */
async function registerOk(page, id, name, email, form = null, area = undefined) {
    if (!form) { await W.openHome(page); form = W.mainForm(page); }
    const r = await W.register(page, form, { name, email }, area);
    expect(r.status, `${name} / ${email}: HTTP status (${r.body.slice(0, 150)})`).toBe(201);
    expect(r.text, 'thank-you message').toMatch(C.MSG.success);
    expectMail(id, email, name);
    return r;
}
async function registerDuplicate(page, name, email) {
    await W.openHome(page);
    const r = await W.register(page, W.mainForm(page), { name, email });
    expect(r.status, `${name} / ${email}: refused (${r.body.slice(0, 150)})`).toBe(400);
    expect(r.text, 'duplicate message').toMatch(C.MSG.duplicate);
    return r;
}

test.describe('Registration (real, staging)', () => {
    // the scenarios share one page: drop any interception left by a scenario that blocks the backend (WMD-REG-008)
    test.beforeEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.goto('about:blank'); });

    test(T('WMD-REG-001'), async ({ page }) => {
        await registerOk(page, 'WMD-REG-001', W.testName(), W.testEmail('reg1'));
    });

    test(T('WMD-REG-002'), async ({ page }) => {
        const name = W.testName(); const email = W.testEmail('dup');
        await registerOk(page, 'WMD-REG-002', name, email);
        const r = await registerDuplicate(page, name, email);
        expect(r.text, 'message names the e-mail').toContain(email);
    });

    test(T('WMD-REG-003'), async ({ page }) => {
        const email = W.testEmail('samemail');
        await registerOk(page, 'WMD-REG-003', W.testName('Qa Parent'), email);
        await registerOk(page, 'WMD-REG-003', W.testName('Qa Child'), email);
    });

    test(T('WMD-REG-004'), async ({ page }) => {
        const name = W.testName();
        await registerOk(page, 'WMD-REG-004', name, W.testEmail('samename-a'));
        await registerOk(page, 'WMD-REG-004', name, W.testEmail('samename-b'));
    });

    test(T('WMD-REG-005'), async ({ page }) => {
        const name = W.testName(); const email = W.testEmail('case');
        await registerOk(page, 'WMD-REG-005', name, email);
        await registerDuplicate(page, name.toLowerCase(), email);
    });

    test(T('WMD-REG-006'), async ({ page }) => {
        const email = W.testEmail('upper').toUpperCase();
        await W.openHome(page);
        H.knownDefect(test, ...KD('DEF-WMD-EMAIL-1'));
        const r = await W.register(page, W.mainForm(page), { name: W.testName(), email });
        expect(r.text, 'no technical error').not.toMatch(C.MSG.serverError);
        expect(r.status, `HTTP status (${r.body.slice(0, 150)})`).toBe(201);
    });

    test(T('WMD-REG-007'), async ({ page }) => {
        await registerOk(page, 'WMD-REG-007', W.testName(), W.testEmail('share'));
        const area = W.mainForm(page).locator('xpath=..');
        for (const b of ['WhatsApp', 'Instagram', 'LinkedIn', 'X', 'Facebook']) await expect(area.getByText(b, { exact: true }).first(), `share ${b}`).toBeVisible();
        // each share button holds a link (on its icon) to the network's share page with the invitation text
        const shares = { WhatsApp: /^https:\/\/wa\.me\/\?text=.*World%20Meditation%20Day/, Facebook: /facebook\.com\/sharer\/sharer\.php\?u=.*meditationday\.global/,
            LinkedIn: /linkedin\.com\/(sharing|shareArticle|feed)/, X: /(twitter|x)\.com\/intent/ }; // Instagram has no share link (OBS-WMD-8)
        for (const [name, re] of Object.entries(shares)) {
            const a = area.locator('button').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).locator('a').first();
            await expect(a, `${name} share link`).toHaveAttribute('href', re);
            await expect(a, `${name} opens a new tab`).toHaveAttribute('target', '_blank');
        }
        const wa = area.locator('button').filter({ hasText: /^\s*WhatsApp\s*$/ }).locator('a').first();
        // the link wraps only the small icon inside the button: activate the link itself (what a click on the icon does)
        await H.verifyNewTab(page, { click: () => wa.evaluate((e) => e.click()), evaluate: (fn) => wa.evaluate(fn) }, /whatsapp\.com|wa\.me/, { timeout: 45000 });
    });

    test(T('WMD-REG-008'), async ({ page }) => {
        await W.openHome(page);
        const sent = await W.blockBackend(page);
        const area = W.mainForm(page).locator('xpath=..');
        const share = area.getByText('Share Now', { exact: true }).last();
        await share.scrollIntoViewIfNeeded();
        await share.click();
        await expect(area).toContainText(/You have already registered/i);
        for (const b of ['WhatsApp', 'Facebook']) await expect(area.getByText(b, { exact: true }).first(), `share ${b}`).toBeVisible();
        expect(W.registrations(sent), 'no registration sent').toEqual([]);
    });

    test(T('WMD-REG-009'), async ({ page }) => {
        await W.openHome(page);
        await page.getByRole('button', { name: /Register for free/i }).first().click();
        const form = W.popup(page).locator('form');
        await expect(form).toBeVisible();
        await registerOk(page, 'WMD-REG-009', W.testName(), W.testEmail('popup'), form, W.popup(page));
    });

    // LAST: every inbox above, checked together (the mails have arrived by now)
    test(T('WMD-REG-010'), async ({ context }) => {
        test.setTimeout(480000);
        const list = [...inboxes.values()];
        expect(list.length, 'registrations to check').toBeGreaterThan(0);
        const problems = [];
        for (const ib of list) {
            const mails = await W.confirmationMails(context, ib.email, { wait: 180000, expectCount: ib.names.length });
            if (mails.length !== ib.names.length) problems.push(`${ib.ids.join('/')}: ${ib.email} has ${mails.length} confirmation mail(s), expected ${ib.names.length}`);
            // the mail is addressed "Dear Participant" (no name - OBS-WMD-7): check it carries the event details
            for (const m of mails) {
                if (!/December 21, 2026/.test(m.text) || !/8:00 PM \(GMT\+05:30\)/.test(m.text) || !/YouTube/i.test(m.text)) problems.push(`${ib.ids[0]}: mail in ${ib.email} without the event date / time / YouTube details`);
            }
        }
        if (problems.length) console.log('   e-mail problems: ' + problems.join(' | '));
        expect(problems, 'confirmation e-mails').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
