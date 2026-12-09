// Screenshots for the HFN HeartSpots Issue Log: docs/HFN_Heartspot/Defect_Evidence/<DEF-id>.png
// QA centre cards show REAL staff e-mail addresses and phone numbers: every e-mail / phone on the page is masked before
// a screenshot. No browser location is used (blocked on the test PCs); no message is sent (contact-us stub).
// Run: node scripts/Heartfulness.org/capture_hs_defect_evidence.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('@playwright/test');
const S = require('../../tests/HFN_Heartspot/hs');
const { C } = S;

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs', 'HFN_Heartspot', 'Defect_Evidence');
fs.mkdirSync(OUT, { recursive: true });

/** Replace every e-mail address and phone number shown in the page (text and links). */
async function mask(page) {
    await page.evaluate(() => {
        const mail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
        const phone = /\+?\d[\d\s-]{8,}\d/g;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            n.nodeValue = n.nodeValue.replace(mail, 'name@masked.example').replace(phone, '98XXXXXX00');
        }
        for (const a of document.querySelectorAll('a[href^="mailto:"], a[href^="tel:"]')) a.setAttribute('href', a.getAttribute('href').startsWith('tel:') ? 'tel:masked' : 'mailto:masked');
        for (const i of document.querySelectorAll('input')) if (mail.test(i.value)) i.value = 'qa-tester@masked.example';
    });
}
async function shot(page, id, text, target) {
    if (target) await target.scrollIntoViewIfNeeded().catch(() => {});
    await mask(page);
    await page.evaluate(([id, text]) => {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 15px Arial;padding:8px 12px;';
        d.textContent = `${id}: ${text}`;
        document.body.appendChild(d);
    }, [id, text]);
    await page.screenshot({ path: path.join(OUT, `${id}.png`) });
    console.log('saved', id);
}
const title = (id) => C.defects.find((d) => d.id === id).title;

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const bodies = await S.blockContact(page);

    // DIST-1: distance 0 searched and lists centres
    const searches = S.trackSearches(page);
    await S.openHome(page, { results: false });
    await S.choosePlace(page, 'Chennai', 'Chennai, Tamil Nadu, India');
    await S.distanceBox(page).fill('0');
    await S.search(page, searches);
    const found = JSON.stringify(await S.counts(page));
    await page.waitForTimeout(1500); // the site scrolls down to the results - go back to the search box with its 0
    await page.evaluate(() => window.scrollTo(0, 250));
    await S.distanceBox(page).evaluate((i) => { i.style.outline = '3px solid #f5c400'; i.style.background = '#fff3a0'; });
    await shot(page, 'DEF-HS-DIST-1', `Distance 0 KM accepted and searched (distance=0) -> ${found} - ${title('DEF-HS-DIST-1')}`);

    // RES-1: the centre whose first phone is missing -> empty "tel:undefined" link (marked in yellow)
    await S.openHome(page);
    await S.centersTab(page).click();
    await page.waitForTimeout(1500);
    const card = page.locator('a[href="tel:undefined"]').first();
    await card.evaluate((a) => { a.style.cssText += ';display:inline-block;min-width:60px;min-height:18px;outline:3px solid #f5c400;background:#fff3a0;'; a.title = 'tel:undefined'; });
    await card.evaluate((a) => { const s = document.createElement('span'); s.textContent = ' <- empty link: tel:undefined'; s.style.cssText = 'color:#b00020;font-weight:700;'; a.after(s); });
    await card.evaluate((a) => a.setAttribute('data-keep', 'tel:undefined'));
    await shot(page, 'DEF-HS-RES-1', title('DEF-HS-RES-1'), card);

    // TXT-1: "Hearspots" in the Send a message pop-up
    await S.trainersTab(page).click();
    const dlg = await S.openMessage(page);
    await shot(page, 'DEF-HS-TXT-1', title('DEF-HS-TXT-1'), dlg.getByText(/Hearspots/));

    // MSG-1: typed Location "Hyderabad" vs what the request carried (stub - nothing sent)
    await S.fillMessage(dlg, { name: 'Qa Tester', email: S.testEmail('evidence'), location: 'Hyderabad', message: 'Automation evidence - please ignore', terms: true });
    const r = await S.submitValid(page, dlg, bodies);
    const sent = r.body ? `formattedAddress "${r.body.formattedAddress}" / placeId "${r.body.placeId}"` : 'reCAPTCHA refused - not captured';
    await S.closePopups(page);
    await S.openMessage(page);
    await S.fillMessage(S.dialog(page), { name: 'Qa Tester', email: S.testEmail('evidence'), location: 'Hyderabad' });
    await shot(page, 'DEF-HS-MSG-1', `Location typed: "Hyderabad" -> request carried ${sent} (the place searched in the finder)`, S.dialog(page).locator('input[name=location]'));
    await S.closePopups(page);

    // LINK-2: footer Terms -> 404
    await page.goto(C.u('/global/terms'), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    await shot(page, 'DEF-HS-LINK-2', `Footer "Terms" opens ${page.url()} -> ${title('DEF-HS-LINK-2').replace(/^.*open /, '')}`);

    // LINK-3: the logo / menus point to new.staging.heartfulness.org, which does not resolve
    // (a DNS failure shows a blank page in a screenshot: list the links and the browser's error on the HeartSpots page instead)
    const p2 = await ctx.newPage();
    const dnsError = await p2.goto('https://new.staging.heartfulness.org/en', { timeout: 30000 }).then(() => 'opened?!', (e) => e.message.split('\n')[0]);
    await p2.close();
    await S.openHome(page, { results: false });
    const links = await page.locator('a[href*="new.staging.heartfulness.org"]').evaluateAll((as) => [...new Set(as.map((a) => `${(a.textContent || a.querySelector('img')?.alt || 'logo').trim().slice(0, 40) || 'logo'}  ->  ${a.href}`))]);
    await page.evaluate(([links, err]) => {
        const d = document.createElement('pre');
        d.style.cssText = 'position:fixed;top:110px;left:40px;right:40px;z-index:2147483646;background:#111;color:#7CFC00;font:13px Consolas,monospace;padding:14px;border:3px solid #b00020;white-space:pre-wrap;';
        d.textContent = `Links on this page to new.staging.heartfulness.org (${links.length}):\n` + links.slice(0, 18).map((x) => '  ' + x).join('\n')
            + (links.length > 18 ? `\n  ... and ${links.length - 18} more` : '') + `\n\nOpening https://new.staging.heartfulness.org/en in the browser:\n  ${err}`;
        document.body.appendChild(d);
    }, [links, dnsError]);
    await shot(page, 'DEF-HS-LINK-3', title('DEF-HS-LINK-3'));

    // CFG-1: DevTools-like proof - the request and its status listed on the page
    const errs = S.trackOwnErrors(page);
    await S.openHome(page, { results: false });
    await page.waitForTimeout(3000);
    await page.evaluate((list) => {
        const d = document.createElement('pre');
        d.style.cssText = 'position:fixed;top:120px;left:40px;right:40px;z-index:2147483646;background:#111;color:#7CFC00;font:14px Consolas,monospace;padding:14px;border:3px solid #b00020;';
        d.textContent = 'Network (requests to heartspots.staging.heartfulness.org that failed):\n' + list.map((x) => '  ' + x).join('\n');
        document.body.appendChild(d);
    }, [...new Set(errs)]);
    await shot(page, 'DEF-HS-CFG-1', title('DEF-HS-CFG-1'));

    // SEO-1: the page title / description as a search result would show them
    const meta = await page.evaluate(() => ({ title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content }));
    await page.evaluate((m) => {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:120px;left:40px;right:40px;z-index:2147483646;background:#fff;font:16px Arial;padding:16px;border:3px solid #b00020;';
        d.innerHTML = `<div style="color:#555">document.title / meta description of ${location.href}</div><div style="color:#1a0dab;font-size:22px;margin:6px 0">${m.title}</div><div style="color:#4d5156">${m.desc}</div>`;
        document.body.appendChild(d);
    }, meta);
    await shot(page, 'DEF-HS-SEO-1', title('DEF-HS-SEO-1'));

    await browser.close();
})();
