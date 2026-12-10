// Screenshots for the Issue Log of an HIS campus site (Tiruppur / Thumkunta): docs/<site>/Defect_Evidence/<DEF-id>.png
// Forms are never sent: the form requests are stubbed in the page and the captcha is never ticked.
// Staff names (team section, social icon alt texts) are never shown: they are blanked / replaced before each screenshot.
// Run: node scripts/Heartfulness.org/capture_his_campus_defect_evidence.js HIS_Tiruppur   (or HIS_Thumkunta) [checkKey]
const { chromium } = require('@playwright/test');
const X = require('../../tests/Heartfulness.org/_shared/his_common');

const site = process.argv[2];
if (!/^HIS_(Tiruppur|Thumkunta)$/.test(site || '')) { console.error('usage: node capture_his_campus_defect_evidence.js HIS_Tiruppur|HIS_Thumkunta'); process.exit(1); }
const C = require(`../../tests/${site}/catalogue`);
const S = C.S;
const E = require('./his_evidence').evidence(site, C, [S.contact.email, S.contact.phone, S.contact.phone.replace(/\s/g, '')]);
const NAME = '<a staff member\'s name>';
const linkName = (a) => (a.innerText || a.getAttribute('aria-label') || [...a.querySelectorAll('img')].map((i) => i.alt).join(' ') || '').trim();

/** Blank team member names (About page) so no staff name appears in a screenshot. */
const hideNames = (page) => page.evaluate(() => {
    const team = [...document.querySelectorAll('h2')].find((h) => /Meet The Team/.test(h.innerText));
    if (!team) return;
    let box = team.parentElement;
    box.querySelectorAll('h3').forEach((h) => { h.textContent = '•••••'; });
    box.querySelectorAll('img').forEach((i) => { i.style.filter = 'blur(14px)'; });
});

async function enquiry(page) {
    await X.blockForm(page, /\/api\/|sheet|enquir|contact|submit|sendmail|lead/i);
    await X.open(page, C.BASE, '/');
    const form = page.locator('form').filter({ has: page.locator('[name=childName]') });
    await form.scrollIntoViewIfNeeded();
    return form;
}
const VALID = { firstName: 'Qa', lastName: 'Tester', phone: '9876543210', email: X.testEmail('evidence'), childName: 'Kid', grade: 'UKG', message: 'Automation test - please ignore' };
async function fill(form, o) { for (const [k, v] of Object.entries({ ...VALID, ...o })) await form.locator(`[name=${k}]`).fill(v); }
async function send(page, form) { await X.assertBlocked(page); await form.getByRole('button', { name: 'Send' }).click(); await page.waitForTimeout(1000); }

const capture = {
    async emailSpace(page, id) {
        const form = await enquiry(page);
        await fill(form, { email: 'a b@x.com' });
        await send(page, form);
        await E.center(form.locator('[name=email]'));
        await E.mark(form.locator('[name=email]'));
        await E.box(page, ['E-mail "a b@x.com" and "abc@@mail.com": no e-mail message - only the captcha message is shown.'], 20);
        await E.shot(page, id);
    },
    async length(page, id) {
        const form = await enquiry(page);
        await fill(form, { firstName: 'a'.repeat(300), message: 'm'.repeat(5000) });
        const n = await form.evaluate((f) => [f.querySelector('[name=firstName]').value.length, f.querySelector('[name=message]').value.length]);
        await E.center(form.locator('[name=firstName]'));
        await E.mark(form.locator('[name=firstName]'));
        await E.box(page, [`First Name kept ${n[0]} characters, Message kept ${n[1]} - no limit, no message`], 20);
        await E.shot(page, id);
    },
    async phonePlus(page, id) {
        const form = await enquiry(page);
        await fill(form, { phone: '+91 98765 43210' });
        await send(page, form);
        await E.center(form.locator('[name=phone]'));
        await E.mark(form.locator('[name=phone]'));
        await E.shot(page, id);
    },
    async childName(page, id) {
        const form = await enquiry(page);
        await fill(form, { firstName: '123', lastName: '@#', childName: '99' });
        await send(page, form);
        await E.center(form.locator('[name=childName]'));
        await E.mark(form.locator('[name=childName]'));
        await E.box(page, ['First "123", Last "@#": "Only alphabets allowed".  Child name "99": no message.'], 20);
        await E.shot(page, id);
    },
    async captchaTypo(page, id) {
        const form = await enquiry(page);
        await send(page, form);
        const msg = form.getByText(/verify that you are not a robot/);
        await E.center(msg);
        await E.mark(msg);
        await E.shot(page, id);
    },
    async notFound(page, id) {
        const res = await X.open(page, C.BASE, '/no-such-page-qa');
        await E.box(page, [`GET ${C.u('/no-such-page-qa')} -> HTTP ${res && res.status()}`, 'The home page content is shown instead of a "page not found" message.'], 60);
        await E.shot(page, id);
    },
    async titleGrades(page, id) {
        await X.open(page, C.BASE, '/');
        const t = page.getByText(S.admissions, { exact: true });
        await E.mark(t);
        await E.box(page, ['<title> of the home page:', `  ${await page.title()}`, 'Text on the page:', `  ${S.admissions}`], 60);
        await E.shot(page, id);
    },
    async mobile(page, id) {
        const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
        const p = await ctx.newPage();
        await X.open(p, C.BASE, '/');
        const btn = p.locator('h3').filter({ hasText: S.carousels[0] }).first().locator('xpath=following-sibling::*[1]').getByRole('button').last();
        await E.center(btn);
        await btn.evaluate((e) => { e.style.outline = '4px solid #f5c400'; e.style.color = '#f5c400'; });
        const w = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        await p.evaluate(() => window.scrollBy(40, 0));
        await E.box(p, [`Phone 390 px: page ${w[0]} px wide, screen ${w[1]} px`, 'Swiped left: the page moves sideways (▶ arrow outlined).'], 20);
        await E.shot(p, id);
        await ctx.close();
    },
    async socialAlt(page, id) {
        await X.open(page, C.BASE, '/contact');
        const staff = await page.locator('a[href*="youtube"]').first().evaluate((a) => [...a.querySelectorAll('img')].map((i) => i.alt).join(' '));
        const links = await page.locator('a').evaluateAll((as, src) => {
            const name = new Function(`return (${src})`)();
            return as.filter((a) => /instagram|facebook|x\.com|youtube|linkedin|maps/.test(a.href)).map((a) => `${a.closest('footer') ? 'footer' : 'page  '}  ${a.href.replace(/^https?:\/\/(www\.)?/, '').slice(0, 38).padEnd(40)} name: "${name(a)}"`);
        }, linkName.toString());
        const yt = page.locator('a[href*="youtube"]').first();
        await E.center(yt);
        await E.mark(yt);
        await E.box(page, ['Link names read by screen readers (text / alt):', ...links.map((l) => '  ' + (staff ? l.split(staff).join(NAME) : l))], 20);
        await E.shot(page, id);
    },
    async mapTab(page, id) {
        await X.open(page, C.BASE, '/contact');
        const map = page.getByRole('link', { name: 'Google map' });
        await E.center(map);
        await E.mark(map);
        await E.box(page, [`"Google map" -> ${(await map.getAttribute('href')).slice(0, 80)}`, `  target = "${(await map.getAttribute('target')) || ''}"  (opens in the same tab - visitor leaves the site)`], 20);
        await E.shot(page, id);
    },
    async mailto(page, id) {
        await X.open(page, C.BASE, '/contact');
        const m = page.locator('a[href^="mailto"]').first();
        await E.center(m);
        await E.mark(m);
        await E.box(page, [`E-mail link: href="${await m.getAttribute('href')}"   <- space after "mailto:"`], 20);
        await E.shot(page, id);
    },
    async faqAria(page, id) {
        await X.open(page, C.BASE, '/faqs');
        const q = page.getByRole('button', { name: S.faqs[1], exact: true });
        await q.click();
        await page.waitForTimeout(600);
        await E.mark(q);
        await E.box(page, [`"${S.faqs[1].slice(0, 70)}..." (opened)`, `  aria-expanded = ${await q.getAttribute('aria-expanded')}   aria-controls = ${await q.getAttribute('aria-controls')}`], 20);
        await E.shot(page, id);
    },
    async faqContent(page, id) {
        await X.open(page, C.BASE, '/faqs');
        const box = page.getByRole('button', { name: S.faqs[0], exact: true }).locator('xpath=..');
        await E.mark(box);
        await E.mark(page.getByText(/Admissions open for academic year/).first());
        await E.shot(page, id);
    },
    async h1(page, id) {
        const rows = [];
        for (const p of S.pages) { await X.open(page, C.BASE, p.path); const h = (await X.seo(page)).h1; rows.push(`  ${p.path.padEnd(12)} h1 = ${h.length}  ${h.map((x) => `"${x.replace(/\s+/g, ' ')}"`).join(', ')}`); }
        await X.open(page, C.BASE, '/');
        await E.box(page, ['Pages and their <h1> headings:', ...rows], 60);
        await E.shot(page, id);
    },
    async robots(page, id) {
        await X.open(page, C.BASE, '/');
        await E.box(page, [`GET ${C.u('/robots.txt')}  -> ${await X.status(page, C.u('/robots.txt'))}`, `GET ${C.u('/sitemap.xml')} -> ${await X.status(page, C.u('/sitemap.xml'))}`, `<link rel="canonical">: ${(await X.seo(page)).canonical || 'none'}`], 60);
        await E.shot(page, id);
    },
    async js(page, id) {
        const js = [];
        page.on('pageerror', (e) => js.push(`${new URL(page.url()).pathname}: ${e.message.split('\n')[0].slice(0, 110)}`));
        for (const p of S.pages) { await X.open(page, C.BASE, p.path); await page.waitForTimeout(800); }
        await X.open(page, C.BASE, '/');
        await E.box(page, ['Console - uncaught errors while opening every page:', ...[...new Set(js)]], 60);
        await E.shot(page, id);
    },
    async aboutTypo(page, id) {
        await X.open(page, C.BASE, '/about');
        await hideNames(page);
        const li = page.locator('li').filter({ hasText: 'were about more than academics' }).first();
        await E.center(li);
        await E.mark(li);
        await E.mark(page.locator('li').filter({ hasText: 'They feel question' }).first());
        await E.shot(page, id);
    },
    async logo(page, id) {
        await X.open(page, C.BASE, '/faqs');
        const logo = page.locator('header').getByRole('img', { name: 'Heartfulness International School' }).first();
        await E.mark(logo.locator('xpath=../..'));
        await logo.click();
        await page.waitForTimeout(1000);
        await E.box(page, [`Clicked the logo on /faqs - still on ${new URL(page.url()).pathname}`, 'The logo is not inside a link (<a href="/">).'], 120);
        await E.shot(page, id);
    },
    async footerMenu(page, id) {
        await X.open(page, C.BASE, '/');
        const header = await page.locator('header nav a').allInnerTexts();
        const footer = await page.locator('footer a[href^="/"]').allInnerTexts();
        const menu = page.locator('footer h3').filter({ hasText: 'Menu' }).locator('xpath=..');
        await E.center(menu);
        await E.mark(menu);
        await E.box(page, [`Header menu: ${header.join(', ')}`, `Footer menu: ${footer.join(', ')}`], 20);
        await E.shot(page, id);
    },
    async tel(page, id) {
        await X.open(page, C.BASE, '/');
        const t = page.locator('footer a[href^="tel:"]');
        await E.center(t);
        await E.mark(t);
        await E.box(page, [`Footer phone link: href="${await t.getAttribute('href')}"   <- spaces inside the tel: link`], 20);
        await E.shot(page, id);
    },
    async socialLink(page, id) {
        await X.open(page, C.BASE, '/');
        const hrefs = await page.locator('footer a').evaluateAll((as) => as.filter((a) => /linkedin|facebook/.test(a.href)).map((a) => a.getAttribute('href')));
        const li = page.locator('footer a[href*="linkedin"]').first();
        await E.center(li);
        await E.mark(li);
        await E.box(page, ['Footer social links:', ...hrefs.map((h) => '  ' + h.slice(0, 150))], 20);
        await E.shot(page, id);
    },
    async joinNow(page, id) {
        await X.open(page, C.BASE, '/careers');
        const j = page.getByRole('link', { name: 'Join now' });
        await E.center(j);
        await E.mark(j);
        await E.box(page, [`"Join now" -> href="${await j.getAttribute('href')}" (this same page)`], 20);
        await E.shot(page, id);
    },
    async phoneHome(page, id) {
        await page.setViewportSize({ width: 390, height: 844 });
        await X.open(page, C.BASE, '/faqs');
        await page.getByRole('button', { name: 'Toggle menu' }).click();
        await page.waitForTimeout(500);
        await X.headerLink(page, 'Home').click();
        await page.waitForTimeout(2500);
        await E.box(page, [`Tapped "Home" in the phone menu on /faqs.`, `Now on ${new URL(page.url()).pathname} - the menu is still open over the page.`], 420);
        await E.shot(page, id);
    },
    async curriculumTypo(page, id) {
        await X.open(page, C.BASE, '/curriculum');
        const p = page.getByText(/^In 2026, Heartfulness International School/);
        await E.center(p);
        await E.mark(p);
        await E.shot(page, id);
    },
};

(async () => {
    const browser = await chromium.launch();
    let done = 0;
    const only = process.argv[3]; // optional: capture one check key only, e.g. phoneHome
    for (const [key, ids] of Object.entries(S.kd).filter(([k]) => !only || k === only)) {
        for (const id of [].concat(ids)) {
            if (!capture[key]) { console.log('no capture for', key); continue; }
            const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const page = await ctx.newPage();
            try { await capture[key](page, id); done++; } catch (e) { console.log(`FAILED ${id} (${key}): ${e.message.split('\n')[0]}`); }
            await ctx.close();
        }
    }
    console.log(`${done} screenshots for ${C.defects.length} defects`);
    await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
