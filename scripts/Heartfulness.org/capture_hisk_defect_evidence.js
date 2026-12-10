// Screenshots for the HIS Kanha Issue Log: docs/HIS_Kanha/Defect_Evidence/<DEF-id>.png
// The contact form request is answered inside the page (nothing reaches the school's sheet).
// Run: node scripts/Heartfulness.org/capture_hisk_defect_evidence.js
const { chromium } = require('@playwright/test');
const X = require('../../tests/Heartfulness.org/_shared/his_common');
const C = require('../../tests/HIS_Kanha/catalogue');
const { shot, box, mark, center } = require('./his_evidence').evidence('HIS_Kanha', C, [C.CONTACT.email, C.CONTACT.phone]);

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const js = [];
    page.on('pageerror', (e) => js.push(e.message.split('\n')[0].slice(0, 160)));

    // SEC-1 + FORM-2 (contact form, stubbed)
    const sent = await X.blockForm(page, C.FORM.api);
    await X.open(page, C.BASE, '/contact');
    const f = page.locator('form');
    await f.locator('[name=firstName]').fill('a'.repeat(300));
    await f.locator('[name=lastName]').fill('Tester');
    await f.locator('[name=email]').fill(X.testEmail('evidence'));
    await f.locator('[name=message]').fill('m'.repeat(5000));
    await center(f);
    const len = await f.evaluate((x) => [x.querySelector('[name=firstName]').value.length, x.querySelector('[name=message]').value.length]);
    await mark(f.locator('[name=firstName]'));
    await box(page, [`First Name kept ${len[0]} characters, Message kept ${len[1]} characters - no maxlength, no message`], 30);
    await shot(page, 'DEF-HISK-FORM-2');
    await f.locator('[name=firstName]').fill('Qa');
    await f.locator('[name=message]').fill('Automation test - please ignore');
    await X.assertBlocked(page);
    await f.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(1500);
    const body = JSON.parse(JSON.stringify(sent[0].body));
    if (body.googleSheetConfig && body.googleSheetConfig.googleSheetId) body.googleSheetConfig.googleSheetId = body.googleSheetConfig.googleSheetId.slice(0, 6) + '…(masked)';
    await box(page, [`POST ${sent[0].url}  (request body sent by the browser)`, JSON.stringify(body, null, 2)], 30);
    await shot(page, 'DEF-HISK-SEC-1');

    // CON-1 + A11Y-2 (contact page links)
    await X.open(page, C.BASE, '/contact');
    const mail = page.locator('a[href^="mailto"]').filter({ hasNot: page.locator('footer') }).first();
    const links = await page.locator('a').evaluateAll((as) => as.filter((a) => !a.closest('header, footer')).map((a) => `${(a.innerText || a.getAttribute('aria-label') || (a.querySelector('img') || {}).alt || '').trim() || '(NO NAME)'}  ->  href="${a.getAttribute('href')}"`));
    await center(mail);
    await mark(mail);
    await box(page, ['E-mail link on the contact page:', `  href="${await mail.getAttribute('href')}"   <- space after "mailto:"`], 30);
    await shot(page, 'DEF-HISK-CON-1');
    const yt = page.locator('a[href*="youtube"]').filter({ hasNot: page.locator('footer') }).first();
    await center(yt);
    await mark(yt);
    await box(page, ['Contact page links (accessible name -> target):', ...links.map((l) => '  ' + l)], 30);
    await shot(page, 'DEF-HISK-A11Y-2');

    // LINK-1 (header vs footer Careers)
    await X.open(page, C.BASE, '/');
    const hdr = await page.locator('header a').filter({ hasText: /^\s*Careers\s*$/ }).first().getAttribute('href');
    const fc = page.locator('footer a').filter({ hasText: /^\s*Careers\s*$/ }).first();
    await center(fc);
    await mark(fc);
    await box(page, [`Header "Careers" -> ${hdr}`, `Footer "Careers" -> ${await fc.getAttribute('href')}`, 'The same label opens two different careers sites.'], 30);
    await shot(page, 'DEF-HISK-LINK-1');

    // A11Y-1 (FAQ buttons)
    await X.open(page, C.BASE, '/faqs');
    const q = page.getByRole('button', { name: C.FAQS[1], exact: true });
    await q.click();
    await page.waitForTimeout(600);
    await mark(q);
    await box(page, [`"${C.FAQS[1]}" (opened)`, `  aria-expanded = ${await q.getAttribute('aria-expanded')}   aria-controls = ${await q.getAttribute('aria-controls')}`, 'Screen readers cannot tell whether an answer is open.'], 30);
    await shot(page, 'DEF-HISK-A11Y-1');

    // SEO-1..4 (titles / H1 on all pages)
    const meta = [];
    for (const p of C.PAGES) { await X.open(page, C.BASE, p.path); meta.push({ path: p.path, ...(await X.seo(page)) }); }
    await X.open(page, C.BASE, '/');
    await box(page, ['Pages and their <h1> count:', ...meta.map((m) => `  ${m.path.padEnd(14)} h1 = ${m.h1.length}${m.h1.length ? '  "' + m.h1[0] + '"' : ''}`)]);
    await shot(page, 'DEF-HISK-SEO-1');
    await X.open(page, C.BASE, '/contact');
    await box(page, ['<title> of /contact:', `  ${meta.find((m) => m.path === '/contact').title}`, '  ^ starts with a stray double quote']);
    await shot(page, 'DEF-HISK-SEO-2');
    await X.open(page, C.BASE, '/photographs');
    await box(page, ['<title> of /photographs:', `  ${meta.find((m) => m.path === '/photographs').title}`, '<title> of / (home):', `  ${meta.find((m) => m.path === '/').title}`, 'Identical titles and descriptions.']);
    await shot(page, 'DEF-HISK-SEO-3');
    await X.open(page, C.BASE, '/curriculum');
    await box(page, ['<title> of /curriculum:', `  ${meta.find((m) => m.path === '/curriculum').title}`, 'The page shows PRE-KG to 5TH only - no IGCSE / A Levels.']);
    await shot(page, 'DEF-HISK-SEO-4');
    await box(page, [`GET ${C.u('/robots.txt')}  -> ${await X.status(page, C.u('/robots.txt'))}`, `GET ${C.u('/sitemap.xml')} -> ${await X.status(page, C.u('/sitemap.xml'))}`, `<link rel="canonical"> on pages: ${meta.filter((m) => m.canonical).length} of ${meta.length}`]);
    await shot(page, 'DEF-HISK-SEO-5');

    // JS-1 (React error on curriculum)
    js.length = 0;
    await X.open(page, C.BASE, '/curriculum');
    await page.waitForTimeout(1500);
    await box(page, ['Console - uncaught errors on /curriculum:', ...(js.length ? js : ['(none this time)'])]);
    await shot(page, 'DEF-HISK-JS-1');

    // 404-1
    const res = await X.open(page, C.BASE, '/no-such-page-qa');
    await box(page, [`GET ${C.u('/no-such-page-qa')} -> HTTP ${res && res.status()}`, 'The page shows the home page content instead of a "page not found" message.'], 30);
    await shot(page, 'DEF-HISK-404-1');

    await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
