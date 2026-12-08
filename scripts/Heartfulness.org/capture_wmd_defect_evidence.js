// Screenshots for the World Meditation Day Issue Log: docs/World_Meditation_Day/Defect_Evidence/<DEF-id>.png
// Nothing is registered and no WhatsApp is sent: the registration / OTP calls are intercepted (except DEF-WMD-EMAIL-1,
// whose upper-case e-mail is rejected by the server anyway).
// Run: node scripts/Heartfulness.org/capture_wmd_defect_evidence.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('@playwright/test');
const W = require('../../tests/World_Meditation_Day/wmd');
const { C } = W;

const OUT = path.join(__dirname, '..', '..', 'docs', 'World_Meditation_Day', 'Defect_Evidence');
fs.mkdirSync(OUT, { recursive: true });

/** Banner at the top of the screenshot naming the defect and what is shown. */
async function banner(page, id, text) {
    await page.evaluate(([id, text]) => {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 15px Arial;padding:8px 12px;';
        d.textContent = `${id}: ${text}`;
        document.body.appendChild(d);
    }, [id, text]);
}
async function shot(page, id, text, target) {
    if (target) await target.scrollIntoViewIfNeeded().catch(() => {});
    await banner(page, id, text);
    await page.screenshot({ path: path.join(OUT, `${id}.png`) });
    console.log('saved', id);
}

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const fresh = async (p = '/en/') => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await W.openHome(page, p); };

    // OTP-1: registration request sent with an unverified number (intercepted)
    await fresh(); let sent = await W.blockBackend(page); let form = W.mainForm(page);
    await W.fill(form, { name: 'Qa Tester', phone: '9000000001' }); await W.submit(form);
    const mob = W.registrations(sent).map((r) => r.mobile).join(', ');
    await shot(page, 'DEF-WMD-OTP-1', `Get OTP never clicked - Register still SENT the registration with mobile ${mob || '?'} (request intercepted by the test)`, form);

    // EMAIL-1: upper-case e-mail -> "Something went wrong"
    await fresh(); form = W.mainForm(page);
    await W.fill(form, { name: W.testName(), email: W.testEmail('evidence').toUpperCase() }); await W.submit(form); await page.waitForTimeout(4000);
    await shot(page, 'DEF-WMD-EMAIL-1', 'E-mail in capital letters -> server 400 "Enter a valid email address." -> user sees "Something went wrong, please try again."', form);

    // NAME-1: "12345" accepted (intercepted)
    await fresh(); sent = await W.blockBackend(page); form = W.mainForm(page);
    await W.fill(form, { name: '12345', email: W.testEmail('evidence-name') }); await W.submit(form);
    await shot(page, 'DEF-WMD-NAME-1', `Name "12345" accepted - registration request sent: ${W.registrations(sent).length ? 'YES' : 'no'} (intercepted)`, form);

    // MODAL-1: pop-up stays open after Escape and outside click
    await fresh(); await page.getByRole('button', { name: /Register for free/i }).first().click();
    await page.keyboard.press('Escape'); await page.mouse.click(5, 5); await page.waitForTimeout(800);
    await shot(page, 'DEF-WMD-MODAL-1', 'Pop-up after pressing Escape and clicking outside - still open, no close (X) button');

    // LANG-1: Hindi page in English
    await fresh('/hi/');
    await shot(page, 'DEF-WMD-LANG-1', `${C.u('/hi/')} shows the English page (<html lang="${await page.getAttribute('html', 'lang')}">) - same for /ta/ /fr/ /te/`);

    // JS-1: console errors
    const errs = []; const p2 = await ctx.newPage(); p2.on('pageerror', (e) => errs.push(e.message)); p2.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
    await W.openHome(p2); await p2.waitForTimeout(4000);
    await p2.setContent(`<pre style="font:13px Consolas;white-space:pre-wrap;padding:50px 20px">${C.HOME}\n\nBrowser console errors on load:\n\n${errs.map((e) => '• ' + e.replace(/</g, '&lt;')).join('\n')}</pre>`);
    await banner(p2, 'DEF-WMD-JS-1', 'JavaScript error + failing script.google.com calls (URL with spaces)');
    await p2.screenshot({ path: path.join(OUT, 'DEF-WMD-JS-1.png') }); console.log('saved DEF-WMD-JS-1'); await p2.close();

    // OTP-2: empty number + Get OTP -> nothing
    await fresh(); sent = await W.blockBackend(page); form = W.mainForm(page);
    await W.getOtpBtn(form).click(); await page.waitForTimeout(1500);
    await shot(page, 'DEF-WMD-OTP-2', 'Get OTP clicked with an empty WhatsApp number - no message shown', form);

    // FTR-1: footer FAQ is text
    await fresh(); const faq = W.footer(page).getByText('FAQ', { exact: true });
    await faq.evaluate((e) => { e.style.outline = '3px solid #b00020'; });
    await shot(page, 'DEF-WMD-FTR-1', 'Footer "FAQ" is plain text (<li>), not a link - clicking it does nothing', faq);

    // SEO-1: empty title on Achievements
    await page.goto(C.ACH, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
    await shot(page, 'DEF-WMD-SEO-1', `${C.ACH} - <title> is "${await page.title()}" (empty)`);

    // SEO-2: three H1s
    await fresh(); const h1 = await page.locator('h1').allInnerTexts();
    await page.locator('h1').evaluateAll((es) => es.forEach((e) => { e.style.outline = '3px solid #b00020'; }));
    await shot(page, 'DEF-WMD-SEO-2', `${h1.length} <h1> on the home page: ${h1.map((t) => '"' + t.trim() + '"').join(', ')}`, W.mainForm(page));

    await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
