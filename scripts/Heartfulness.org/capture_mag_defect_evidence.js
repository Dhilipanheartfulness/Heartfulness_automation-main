// Screenshots for the HFN Magazine Issue Log: docs/HFN_Magazine/Defect_Evidence/<DEF-id>.png
// Nothing is paid or created here: the subscription request is intercepted. Defects that need a payment / login
// (AR-2/3, US-1, MAIL-1, SEC-2) are saved by the suite itself (mag.js evidence()) when it observes the defect.
// Run: node scripts/Heartfulness.org/capture_mag_defect_evidence.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('@playwright/test');
const M = require('../../tests/HFN_Magazine/mag');
const { C } = M;

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs', 'HFN_Magazine', 'Defect_Evidence');
fs.mkdirSync(OUT, { recursive: true });

async function banner(page, id, text) {
    await page.evaluate(([id, text]) => {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 15px Arial;padding:8px 12px;';
        d.textContent = `${id}: ${text}`;
        document.body.appendChild(d);
    }, [id, text]);
}
async function shot(page, id, text, target, fullPage = false) {
    if (target) await target.scrollIntoViewIfNeeded().catch(() => {});
    await banner(page, id, text);
    await page.screenshot({ path: path.join(OUT, `${id}.png`), fullPage });
    console.log('saved', id);
}
/** Newest suite screenshot of a scenario (the flow saves one when an assertion - also a known defect - fails). */
function fromRun(id, scenario) {
    const dir = path.join(ROOT, 'Screenshots');
    if (!fs.existsSync(dir)) return console.log('no Screenshots folder for', id);
    const files = fs.readdirSync(dir).sort().reverse().flatMap((run) => {
        const d = path.join(dir, run);
        return fs.statSync(d).isDirectory() ? fs.readdirSync(d).filter((f) => f.startsWith(scenario + '_')).sort().reverse().map((f) => path.join(d, f)) : [];
    });
    if (!files.length) return console.log('no suite screenshot for', id, scenario);
    fs.copyFileSync(files[0], path.join(OUT, `${id}.png`));
    console.log('copied', id, 'from', path.relative(ROOT, files[0]));
}

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    // SMQ-1: e-mail "abc@" -> PHP ValueError with stack trace
    await M.openSmq(page); await M.fillSmq(page); await page.fill('#email-Primary', 'abc@');
    await M.smqSubmit(page).click(); await page.waitForLoadState('load').catch(() => {}); await page.waitForTimeout(2000);
    await shot(page, 'DEF-MAG-SMQ-1', 'Sahaj Marg form, e-mail "abc@" + SUBMIT -> PHP ValueError page with stack trace and server paths');

    // SMQ-2: negative quantity -> negative total
    await M.openSmq(page); await M.smqQty(page, 'price_12', '-1');
    await shot(page, 'DEF-MAG-SMQ-2', `Quantity -1 accepted -> Total Amount ${await M.smqTotal(page)}`, page.getByText('Total Amount', { exact: true }).first());

    // SEC-1: US card number / CVV / api_key in the request URL (intercepted - nothing sent)
    await M.openPrint(page); const sent = await M.blockSubscription(page);
    await M.fillPrint(page, { country: 'United States', email: M.testEmail('evidence') }); await M.submitBtn(page).click();
    await page.waitForTimeout(4000);
    const url = decodeURIComponent((sent[0] || {}).url || '');
    const hits = [['card number', M.US_CARD], ['CVV', '"cvv2":"123"'], ['api_key', 'api_key=']].filter(([, s]) => url.includes(s)).map(([n]) => n);
    await shot(page, 'DEF-MAG-SEC-1', `US SUBMIT request URL contains: ${hits.join(', ') || '?'} (sandbox test card; request intercepted by the test)`, M.submitBtn(page));
    await page.unrouteAll({ behavior: 'ignoreErrors' });

    // AUTH-1: My Subscription by URL without login
    const p2 = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    await p2.goto(C.PROFILE, { waitUntil: 'load', timeout: 90000 }); await p2.waitForTimeout(6000);
    await shot(p2, 'DEF-MAG-AUTH-1', 'user-profile opened by URL in a new browser (not logged in): LOGOUT + "No active Subscriptions" instead of the login page');

    // AUTH-2: confirmation page button -> print form
    await p2.goto(C.CONFIRM + '?client_reference_id=HFNMAG35&status=successful', { waitUntil: 'load', timeout: 90000 }); await p2.waitForTimeout(5000);
    await p2.getByText(/^Create Subscription$/).first().click(); await p2.waitForTimeout(6000);
    await shot(p2, 'DEF-MAG-AUTH-2', `After clicking "Create Subscription" on the payment confirmation page (not logged in): ${new URL(p2.url()).pathname} - not the login page`);

    // TXT-1: failed payment text
    await p2.goto(C.CONFIRM + '?client_reference_id=HFNMAG36&status=failed', { waitUntil: 'load', timeout: 90000 }); await p2.waitForTimeout(5000);
    await shot(p2, 'DEF-MAG-TXT-1', 'Payment failed page: "could not be proceesed" (spelling)', p2.getByText(/could not be/).first());

    // CAT-1: empty category page
    await page.goto(C.m('/category/practice'), { waitUntil: 'load', timeout: 90000 }); await page.waitForTimeout(6000);
    await shot(page, 'DEF-MAG-CAT-1', 'PRACTICE category page: "Latest Post" / "All Articles" with no article (same for every category)', null, true);

    // LINK-1: /magazine/undefined
    await page.goto(C.m('/undefined'), { waitUntil: 'load', timeout: 90000 }).catch(() => {}); await page.waitForTimeout(5000);
    await shot(page, 'DEF-MAG-LINK-1', 'Home page story link /magazine/undefined -> "This page has been permanently removed" (HTTP 410)');

    // MAIL-1: the US receipt e-mail (from the suite's last US payment) shown in full with both contradicting phrases highlighted
    const us = await M.readPaid('MAG-PAY-US-S', { maxAgeMin: 24 * 60 });
    if (us) {
        const m = (await M.mails(ctx, us.email, { min: 1, wait: 60000, open: /Receipt/ })).find((x) => /Print Subscription Receipt/.test(x.row));
        // mask the QA mailbox (a real person's address) - the issue log is shared
        const masked = (us.email.match(/\+([^@]+)@/) || [])[1] || 'test';
        const html = (m ? (m.html || m.text) : '').replace(/[A-Za-z0-9._%-]+(?:\+|&#43;|<wbr>)*[A-Za-z0-9._%+-]*@(?:<wbr>)?[A-Za-z0-9.-]*heartfulness\.org/gi, `qa+${masked}@test-mailbox`);
        const view = await ctx.newPage();
        await view.setContent(`<div style="padding:50px 20px 20px">${html}</div>`);
        await view.evaluate(() => {
            const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            const hits = []; while (walk.nextNode()) if (/enabling auto-renewal|Auto renewal Disabled/i.test(walk.currentNode.nodeValue)) hits.push(walk.currentNode);
            for (const n of hits) { const m = document.createElement('mark'); m.style.cssText = 'background:#ffeb3b;outline:3px solid #b00020'; n.parentNode.insertBefore(m, n); m.appendChild(n); }
        });
        await banner(view, 'DEF-MAG-MAIL-1', `US receipt (test subscriber, auto-renewal OFF): highlighted "enabling auto-renewal" vs "Auto renewal Disabled"`);
        await view.evaluate(() => { document.body.lastChild.style.position = 'absolute'; });
        await view.screenshot({ path: path.join(OUT, 'DEF-MAG-MAIL-1.png'), fullPage: true });
        console.log('saved DEF-MAG-MAIL-1');
    } else console.log('no US payment record - DEF-MAG-MAIL-1 evidence comes from the suite');

    await browser.close();

    // AR-2/3, US-1, MAIL-1, SEC-2 need a payment / login: the suite saves them itself (M.evidence) when it sees the defect
})();
