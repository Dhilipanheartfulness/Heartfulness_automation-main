// Scenarios shared by the HIS campus websites built on one template: Tiruppur and Thumkunta.
// Each site's spec file calls one of these with its own catalogue (tests/<site>/catalogue.js, built by his_campus_catalogue.js).
// Forms: both are protected by Google reCAPTCHA, which is never solved - every request a form could send is also stubbed
// in the page and every POST leaving the page is recorded, so a scenario can prove that nothing was sent.
const { expect } = require('@playwright/test');
const X = require('./his_common');
const { H } = X;

const navLink = (page, name) => page.locator('header a').filter({ visible: true }).filter({ hasText: new RegExp(`^\\s*${X.esc(name)}\\s*$`) }).first();
const footerLink = (page, name) => page.locator('footer a').filter({ hasText: new RegExp(`^\\s*${X.esc(name)}\\s*$`) }).first();
const pathRe = (C, p) => new RegExp(`^${X.esc(C.BASE)}${p === '/' ? '/?' : X.esc(p)}$`);
/** Accessible-ish name of a link: text, aria-label or image alt. */
const LINK_NAME = (a) => (a.innerText || a.getAttribute('aria-label') || [...a.querySelectorAll('img')].map((i) => i.alt).join(' ') || '').trim();

// ---------------------------------------------------------------- 01 Header and footer
function headerFooter(test, C) {
    const S = C.S;
    test.describe('Header', () => {
        test(C.T('HDR-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/faqs');
            const wrong = [];
            for (const p of C.S.pages.filter((x) => S.nav.includes(x.name))) {
                await navLink(page, p.name).click();
                await X.expectPage(page, C.BASE, p);
                const read = () => page.locator('header a').filter({ visible: true }).evaluateAll((as, names) => as.filter((a) => names.includes(a.innerText.trim()) && Number(getComputedStyle(a).fontWeight) >= 600).map((a) => a.innerText.trim()), S.nav);
                let active = await read();
                // the site moves the highlight after the page renders - give it time (slow in a visible window)
                for (let i = 0; i < 20 && active.join() !== p.name; i++) { await page.waitForTimeout(500); active = await read(); }
                if (active.join() !== p.name) wrong.push(`${p.name}: highlighted ${JSON.stringify(active)}`);
            }
            console.log(`   i highlight problems: ${JSON.stringify(wrong)}`);
            expect(wrong, 'active menu item').toEqual([]);
        });

        test(C.T('HDR-002'), async ({ page }) => {
            await X.open(page, C.BASE, '/faqs');
            const banner = page.getByText(/Admissions open for academic year \d{4} - \d{2}/).first();
            await expect(banner).toBeVisible();
            console.log(`   i banner: "${await banner.innerText()}"`);
            const logo = page.locator('header').getByRole('img', { name: 'Heartfulness International School' }).first();
            await expect(logo).toBeVisible();
            const linked = await logo.evaluate((i) => !!i.closest('a[href]'));
            await logo.click();
            await page.waitForTimeout(1500);
            console.log(`   i logo inside a link: ${linked}; after clicking the logo on /faqs: ${page.url()}`);
            C.kd(test, 'logo');
            await expect(page, 'clicking the logo opens the home page').toHaveURL(pathRe(C, '/'), { timeout: 3000 });
        });

        test(C.T('HDR-003'), async ({ page }) => {
            await X.open(page, C.BASE, '/');
            const apply = navLink(page, 'Apply now');
            await expect(apply).toHaveAttribute('target', '_blank');
            await expect(apply).toHaveAttribute('href', S.apply);
            console.log(`   i Apply now new tab -> ${await X.newTabUrl(page, apply, S.apply)}`);
            await expect(page).toHaveURL(pathRe(C, '/'));
        });

        test(C.T('HDR-004'), async ({ page }) => {
            test.setTimeout(300000);
            await page.setViewportSize({ width: 390, height: 844 });
            const pages = S.nav.map((n) => S.pages.find((p) => p.name === n));
            const bad = await X.walkPhoneMenu(page, C.BASE, pages, [['Apply now', S.apply]], '/faqs');
            console.log(`   i phone menu problems: ${JSON.stringify(bad)}`);
            expect(bad.filter((b) => !/after tapping Home$/.test(b)), 'phone menu').toEqual([]);
            C.kd(test, 'phoneHome');
            expect(bad, 'menu closes after tapping Home').toEqual([]);
        });
    });

    test.describe('Header from every page', () => {
        test(C.T('HDR-005'), async ({ page }) => {
            test.setTimeout(480000);
            const r = await X.headerFromEveryPage(page, C.BASE, S.pages, S.nav.map((n) => S.pages.find((p) => p.name === n)));
            console.log(`   i ${r.clicks} header clicks, problems: ${JSON.stringify(r.bad)}`);
            expect(r.bad).toEqual([]);
        });
    });

    test.describe('Footer', () => {
        test(C.T('FTR-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/faqs');
            const menu = await page.locator('footer a[href^="/"]').evaluateAll((as) => as.map((a) => a.innerText.trim()).filter(Boolean));
            console.log(`   i footer menu: ${JSON.stringify(menu)}`);
            expect(menu, 'footer menu').toEqual(S.footerMenu);
            for (const name of S.footerMenu) {
                const p = S.pages.find((x) => x.name === name);
                await footerLink(page, name).scrollIntoViewIfNeeded();
                await footerLink(page, name).click();
                await X.expectPage(page, C.BASE, p);
            }
            C.kd(test, 'footerMenu');
            expect(S.nav.filter((n) => !menu.includes(n)), 'header pages missing in the footer menu').toEqual([]);
        });

        test(C.T('FTR-002'), async ({ page }) => {
            await X.open(page, C.BASE, '/');
            const f = page.locator('footer');
            await expect(f.locator(`a[href="mailto:${S.contact.email}"]`)).toHaveText(S.contact.email);
            await expect(f).toContainText(S.contact.pin);
            const tel = f.locator('a[href^="tel:"]');
            await expect(tel).toHaveText(S.contact.phone);
            const map = f.locator('a[href*="maps"]').first();
            const href = await map.getAttribute('href');
            expect(href).toMatch(/maps\.app\.goo\.gl|google\.[a-z.]+\/maps/);
            const facts = { tel: await tel.getAttribute('href'), mapTarget: await map.getAttribute('target') };
            console.log(`   i ${JSON.stringify(facts)}`);
            const bad = [];
            if (facts.tel !== S.contact.tel) bad.push(`tel link "${facts.tel}"`);
            if (facts.mapTarget !== '_blank') bad.push('map opens in the same tab (visitor leaves the school site)');
            if (C.S.kd.tel && /tel/.test(bad.join())) C.kd(test, 'tel');
            if (C.S.kd.mapTab && /map/.test(bad.join())) C.kd(test, 'mapTab');
            expect(bad, 'footer contact links').toEqual([]);
        });

        test(C.T('FTR-003'), async ({ page }) => {
            test.setTimeout(240000);
            await X.open(page, C.BASE, '/');
            const hrefBad = [];
            const failed = [];
            for (const [name, s] of Object.entries(S.socials)) {
                const a = page.locator(`footer a[href*="${s.host}"]`).first();
                await expect(a, `${name} icon`).toHaveCount(1);
                const href = await a.getAttribute('href');
                if (!s.href.test(href)) hrefBad.push(`${name}: ${href.slice(0, 90)}`);
                await expect(a).toHaveAttribute('target', '_blank');
                try { await H.verifyNewTab(page, a, s.tab, { timeout: 60000 }); } catch (e) { failed.push(`${name}: ${e.message.split('\n')[0]}`); }
            }
            expect(failed, 'social links opening a new tab').toEqual([]);
            console.log(`   i link problems: ${JSON.stringify(hrefBad)}`);
            C.kd(test, 'socialLink');
            expect(hrefBad, 'social links straight to the school profile').toEqual([]);
        });

        test(C.T('FTR-004'), async ({ page }) => {
            await X.open(page, C.BASE, '/');
            const f = page.locator('footer');
            await expect(f).toContainText('All knowledge stems from the heart.');
            await expect(f).toContainText(`© Copyright ${new Date().getFullYear()} Heartfulness International School, ${S.campus} Campus, all rights reserved.`);
        });
    });
}

// ---------------------------------------------------------------- 02 Home
/** The photo strips: an h3 followed by a block holding the ◀ ▶ buttons. */
const strips = (page) => page.locator('h3').evaluateAll((l) => l.filter((h) => h.nextElementSibling && h.nextElementSibling.querySelector('button svg polyline')).map((h) => h.innerText.trim()));
async function socialsInBlock(page, C, socials) {
    const failed = [];
    for (const [name, s] of Object.entries(socials)) {
        const all = page.locator(`a[href*="${s.host}"]`);
        const i = await all.evaluateAll((as) => as.findIndex((x) => !x.closest('footer, header')));
        if (i < 0) { failed.push(`${name}: no icon`); continue; }
        const a = all.nth(i);
        await a.scrollIntoViewIfNeeded();
        if (await a.getAttribute('target') !== '_blank') failed.push(`${name}: not a new tab`);
        try { await H.verifyNewTab(page, a, s.tab, { timeout: 60000 }); } catch (e) { failed.push(`${name}: ${e.message.split('\n')[0]}`); }
    }
    return failed;
}

function home(test, C) {
    const S = C.S;
    test.describe('Home', () => {
        test(C.T('HOME-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/');
            const video = page.locator('video').first();
            await expect(video).toBeVisible();
            const v = await video.evaluate((el) => ({ autoplay: el.autoplay, muted: el.muted, loop: el.loop, src: el.currentSrc }));
            expect(v.src, 'video source').toMatch(/\.mp4/);
            expect(v.autoplay && v.muted && v.loop, `autoplay ${v.autoplay}, muted ${v.muted}, loop ${v.loop}`).toBe(true);
            await page.bringToFront(); // a visible (headed) window behind others may hold the video back
            await video.scrollIntoViewIfNeeded();
            const t1 = await video.evaluate((el) => el.currentTime);
            await expect.poll(() => video.evaluate((el) => el.currentTime), { message: 'video is playing (time advances)', timeout: 30000 }).toBeGreaterThan(t1);
            await expect(page.getByText(S.admissions, { exact: true })).toBeVisible();
            for (const t of S.heroExtra || []) await expect(page.getByText(t, { exact: true })).toBeVisible();
        });

        test(C.T('HOME-002'), async ({ page }) => {
            await X.open(page, C.BASE, '/');
            await X.scrollAll(page);
            for (const h of ['Our Motto', 'Our Vision', 'Four Tenets of Learning at HIS', 'Learning at HIS', 'Early Childhood Education approach']) await expect(page.getByRole('heading', { name: h, exact: true }), h).toBeVisible();
            await expect(page.getByRole('heading', { name: `Why choose HIS ${S.campus}?` })).toBeVisible();
            await expect(page.getByText('All Knowledge stems from the heart', { exact: true })).toBeVisible();
            await expect(page.getByText(/Heartfulness International School aspires for excellence/)).toBeVisible();
            const tenets = ['Grounding in the Ancient Wisdom of India', 'Enlivening the Spark', 'Preparing for the Future', 'Nurturing Excellence'];
            const bad = [];
            for (const t of tenets) {
                const h = page.locator('h3').filter({ hasText: new RegExp(`^${t.split(' ').map(X.esc).join('\\s+')}$`) });
                if (await h.count() !== 1) { bad.push(`${t}: heading`); continue; }
                const points = await h.locator('xpath=..').locator('li').count();
                if (points < 2) bad.push(`${t}: ${points} points`);
            }
            expect(bad, 'four tenets with their points').toEqual([]);
            expect(await page.locator('li').filter({ hasText: /^At HIS, learning begins the moment/ }).count()).toBe(1);
            await page.getByRole('link', { name: 'Know more' }).click();
            await expect(page).toHaveURL(/\/about$/);
            await expect(page.locator('h1')).toHaveText('Our Story');
        });

        test(C.T('HOME-003'), async ({ page }) => {
            test.setTimeout(400000);
            await X.open(page, C.BASE, '/');
            const names = await strips(page);
            expect(names, 'photo strips').toEqual(S.carousels);
            const bad = [];
            for (const name of S.carousels) {
                // fresh page per strip: once one strip is used, the others start moving on their own
                if (name !== S.carousels[0]) await X.open(page, C.BASE, '/');
                const box = page.locator('h3').filter({ hasText: name }).first().locator('xpath=following-sibling::*[1]');
                const track = box.locator('.overflow-hidden > div').first();
                const x = () => track.evaluate((t) => Number(((t.style.transform || '').match(/-?[\d.]+/) || [0])[0]));
                await box.evaluate((e) => e.scrollIntoView({ block: 'center' }));
                await page.waitForTimeout(400);
                // every photo of the strip loads (checked in the page - the strip's off-screen photos are lazy)
                const srcs = [...new Set(await box.locator('img').evaluateAll((l) => l.map((i) => i.src)))];
                const broken = await page.evaluate((srcs) => Promise.all(srcs.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth ? null : s); i.onerror = () => r(s); i.src = s; }))), srcs);
                broken.filter(Boolean).forEach((s) => bad.push(`${name}: photo not loading ${s.split('/').pop().slice(0, 50)}`));
                const [prev, next] = [box.getByRole('button').first(), box.getByRole('button').last()];
                const start = await x();
                for (let i = 0; i < 3; i++) {
                    const before = await x();
                    await next.click();
                    const ok = await expect.poll(x, { timeout: 4000 }).toBeLessThan(before - 20).then(() => true, () => false);
                    if (!ok) { bad.push(`${name}: ▶ did not move the strip (${before} -> ${await x()})`); break; }
                }
                const before = await x();
                await prev.click();
                if (!(await expect.poll(x, { timeout: 4000 }).toBeGreaterThan(before + 20).then(() => true, () => false))) bad.push(`${name}: ◀ did not move back (${before} -> ${await x()})`);
                // keep going back past the start: the strip wraps round to its end (large negative offset)
                let wrapped = false;
                for (let i = 0; i < 8 && !wrapped; i++) {
                    await prev.click();
                    for (let j = 0; j < 10 && !wrapped; j++) { await page.waitForTimeout(150); wrapped = (await x()) < start - 500; }
                }
                if (!wrapped) bad.push(`${name}: ◀ at the start did not continue from the end`);
                console.log(`   i ${name}: ${srcs.length} photos, offset ${start} -> wrapped ${wrapped}`);
            }
            console.log(`   i strip problems: ${JSON.stringify(bad)}`);
            expect(bad).toEqual([]);
        });

        test(C.T('HOME-004'), async ({ page }) => {
            test.setTimeout(240000);
            await X.open(page, C.BASE, '/');
            const block = page.getByRole('heading', { name: /What’s best for\s*your child\?/ });
            await block.scrollIntoViewIfNeeded();
            await expect(page.locator(`a[href="mailto:${S.contact.email}"]`).filter({ visible: true }).first()).toBeVisible();
            expect(await socialsInBlock(page, C, S.homeSocials), 'social icons').toEqual([]);
        });
    });
}

// ---------------------------------------------------------------- 03 Pages
function pages(test, C) {
    const S = C.S;
    test.describe('About, curriculum, campus' + (S.careers ? ', careers' : ''), () => {
        test(C.T('ABT-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/about');
            await X.scrollAll(page);
            await expect(page.locator('h1')).toHaveText('Our Story');
            await expect(page.getByText(/^At Heartfulness International School, we believe that excellence stems from a love of learning/)).toBeVisible();
            await expect(page.getByRole('heading', { name: 'Meet The Team' })).toBeVisible();
            const member = page.locator('h3').filter({ visible: true }).filter({ hasNot: page.locator('footer') });
            const m = await page.locator('h3').evaluateAll((l) => l.filter((h) => !h.closest('footer') && h.offsetParent).map((h) => {
                let box = h.parentElement;
                for (let i = 0; i < 5 && box && !box.querySelector('li'); i++) box = box.parentElement;
                return { name: h.innerText.trim().length, points: box ? box.querySelectorAll('li').length : 0, role: !!(box && [...box.querySelectorAll('p')].some((p) => p.innerText.trim().length > 3)) };
            }));
            console.log(`   i team member shown: ${JSON.stringify(m)} (name length, points)`);
            expect(m.length, 'a team member').toBeGreaterThan(0);
            expect(m[0].points, 'profile points').toBeGreaterThan(0);
            expect(m[0].role, 'role line').toBe(true);
            expect(member).toBeTruthy();
            const img = await X.imageReport(page);
            expect(img.broken, 'broken images').toEqual([]);
            C.kd(test, 'aboutTypo');
            await expect(page.locator('body')).not.toContainText('were about more than academics');
        });

        if (S.teamSlider) {
            test(C.T('ABT-002'), async ({ page }) => {
                await X.open(page, C.BASE, '/about');
                const team = page.getByRole('heading', { name: 'Meet The Team' }).locator('xpath=..');
                const shown = () => page.locator('h3').evaluateAll((l) => l.filter((h) => !h.closest('footer') && h.offsetParent).map((h) => h.innerText.trim()).join('|'));
                const arrows = page.getByRole('button').filter({ has: page.locator('svg') }).filter({ visible: true });
                const dots = page.locator('button.rounded-full').filter({ visible: true });
                await expect(arrows).toHaveCount(2);
                const n = await dots.count();
                expect(n, 'one dot per member').toBeGreaterThan(1);
                const activeDot = () => dots.evaluateAll((l) => { const w = l.map((d) => d.getBoundingClientRect().width); return w.indexOf(Math.max(...w)); });
                // the slider may already show another member when the checks start: all checks are relative
                const first = await shown();
                const a0 = await activeDot();
                await arrows.last().click();
                await expect.poll(shown, { message: '▶ shows another member' }).not.toBe(first);
                await expect.poll(activeDot, { message: 'next dot active' }).toBe((a0 + 1) % n);
                await arrows.first().click();
                await expect.poll(shown, { message: '◀ returns to the member shown before' }).toBe(first);
                await expect.poll(activeDot).toBe(a0);
                const seen = new Set();
                for (let i = 0; i < n; i++) {
                    await dots.nth(i).click();
                    await expect.poll(activeDot, { message: `dot ${i + 1} active` }).toBe(i);
                    seen.add(await shown());
                }
                expect(seen.size, 'each dot shows a different member').toBe(n);
                await expect(team).toBeVisible();
            });
        }

        test(C.T('CUR-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/curriculum');
            await X.scrollAll(page);
            await expect(page.locator('h1')).toHaveText('A snapshot of the CBSE curriculum');
            await expect(page.getByRole('heading', { name: /^Early Years at HIS:/ })).toBeVisible();
            const areas = await page.locator('li').evaluateAll((l) => l.filter((x) => !x.closest('header, footer')).map((x) => x.innerText.trim()));
            expect(areas, 'Early Years areas').toEqual(['Communication, Language, and Literacy', 'Creative Expression', 'Mathematics', 'Personal, Social, and Emotional Development', 'Physical Development',
                'Understanding the World', 'Science and Environmental Education', 'Ethical and Cultural Education', 'Socio-Emotional Competence', 'Verbal and Physical Expression']);
            await expect(page.getByRole('heading', { name: 'Learner Profile' })).toBeVisible();
            for (const p of ['1. Curiosity and Lifelong Learning', '2. Emotional Intelligence and Empathy', '3. Critical Thinking and Problem-Solving', '4. Cultural Awareness and Global Citizenship',
                '5. Physical and Mental Well-Being', '6. Ethical Values and Responsibility']) await expect(page.getByText(p, { exact: true }), p).toBeVisible();
            expect((await X.imageReport(page)).broken, 'broken images').toEqual([]);
            C.kd(test, 'curriculumTypo');
            await expect(page.getByText(/^In 2026, Heartfulness International School/)).toContainText(`${S.campus} Campus`);
        });

        test(C.T('CMP-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/campus');
            await X.scrollAll(page);
            await expect(page.locator('h1')).toHaveText('Our Campus');
            for (const t of ['Where Excellence Comes to Play', 'Our Location:', 'True growth happens in all directions.']) await expect(page.getByText(t, { exact: true }), t).toBeVisible();
            await expect(page.getByRole('heading', { name: S.location })).toBeVisible();
            await expect(page.getByText(/^Our classrooms are vibrant spaces/)).toBeVisible();
            const img = await X.imageReport(page);
            expect(img.total, 'campus photos').toBeGreaterThan(2);
            expect(img.broken, 'broken images').toEqual([]);
        });

        if (S.careers) {
            test(C.T('CAR-001'), async ({ page }) => {
                await X.open(page, C.BASE, '/careers');
                await expect(page.getByRole('heading', { name: 'Join the team!' })).toBeVisible();
                await expect(page.getByRole('heading', { name: 'How to apply' })).toBeVisible();
                await expect(page.locator(`a[href="mailto:${S.contact.email}"]`).filter({ hasNot: page.locator('footer') }).first()).toBeVisible();
                const join = page.getByRole('link', { name: 'Join now' });
                await expect(join).toBeVisible();
                const href = await join.getAttribute('href');
                console.log(`   i Join now -> ${href}`);
                C.kd(test, 'joinNow');
                expect(href, 'Join now leads somewhere other than this page').not.toMatch(/^(\/careers\/?|#?)$/);
            });
        }
    });
}

// ---------------------------------------------------------------- 04 FAQs
function faqs(test, C) {
    const S = C.S;
    const q = (page, text) => page.getByRole('button', { name: text, exact: true });
    test.describe('FAQs', () => {
        test(C.T('FAQ-001'), async ({ page }) => {
            await X.open(page, C.BASE, '/faqs');
            await expect(page.locator('h1')).toHaveText('FAQs');
            const got = (await page.getByRole('button').filter({ hasText: /\?$/ }).allInnerTexts()).map((x) => x.trim().replace(/[‘’]/g, "'"));
            expect({ missing: S.faqs.filter((f) => !got.includes(f)), extra: got.filter((f) => !S.faqs.includes(f)) }, 'FAQ questions').toEqual({ missing: [], extra: [] });
            const bad = [];
            for (const text of S.faqs) {
                const box = q(page, text).locator('xpath=..');
                const len = () => box.evaluate((e) => e.innerText.trim().length);
                const start = await len();
                const wasOpen = start > text.length + 30;
                await q(page, text).click();
                await expect.poll(len, { timeout: 5000 })[wasOpen ? 'toBeLessThanOrEqual' : 'toBeGreaterThan'](text.length + 30).catch(() => bad.push(`${text}: click does not ${wasOpen ? 'close' : 'open'} it`));
                if (!wasOpen) { const a = (await box.innerText()).replace(text, '').trim(); if (a.length < 30) bad.push(`${text}: answer "${a}"`); }
                await q(page, text).click();
                await expect.poll(len, { timeout: 5000 }).toBe(start).catch(() => bad.push(`${text}: second click does not restore it`));
            }
            console.log(`   i FAQ problems: ${JSON.stringify(bad)}`);
            expect(bad).toEqual([]);
        });

        test(C.T('FAQ-002'), async ({ page }) => {
            await X.open(page, C.BASE, '/faqs');
            const banner = await page.getByText(/Admissions open for academic year \d{4} - \d{2}/).first().innerText();
            const [, y1, y2] = banner.match(/(\d{4}) - (\d{2})/);
            const box = q(page, 'Which classes are open for admission?').locator('xpath=..');
            const answer = (await box.innerText()).replace('Which classes are open for admission?', '').trim();
            console.log(`   i banner "${banner}" | answer "${answer}"`);
            expect(answer.length).toBeGreaterThan(10);
            C.kd(test, 'faqContent');
            expect(answer, 'same academic year as the banner').toContain(`${y1}-${y2}`);
        });

        test(C.T('FAQ-003'), async ({ page }) => {
            await X.open(page, C.BASE, '/faqs');
            const b = q(page, S.faqs[1]);
            const before = await b.getAttribute('aria-expanded');
            await b.click();
            const after = await b.getAttribute('aria-expanded');
            console.log(`   i aria-expanded: before ${before}, after ${after}`);
            C.kd(test, 'faqAria');
            expect([before, after]).toEqual(['false', 'true']);
        });
    });
}

// ---------------------------------------------------------------- 05 Forms
const FORM_API = /\/api\/|sheet|enquir|contact|submit|sendmail|lead/i;
/** Block / record everything a form could send; returns { sent (stubbed requests), posts (any POST leaving the page except Google / analytics) }. */
async function guard(page) {
    const sent = await X.blockForm(page, FORM_API);
    const posts = [];
    page.on('request', (r) => { if (r.method() === 'POST' && !/google|gstatic|recaptcha|analytics|clarity|doubleclick|facebook|hotjar/.test(r.url())) posts.push(r.url()); });
    return { sent, posts };
}
const msgs = async (form) => (await form.innerText()).split('\n').map((s) => s.trim()).filter((l) => /required|invalid|valid|allowed|robot|digit|characters|must/i.test(l));
async function fillForm(form, values) { for (const [k, v] of Object.entries(values)) await form.locator(`[name=${k}]`).fill(v); }
async function send(page, form) {
    await X.assertBlocked(page);
    await form.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(900);
}

function forms(test, C) {
    const S = C.S;
    const M = C.MSG;
    const ENQ = () => ({ firstName: 'Qa', lastName: 'Tester', phone: '9876543210', email: X.testEmail(C.S.npm), childName: 'Kid', grade: 'UKG', message: 'Automation test - please ignore' });
    const CON = () => ({ firstName: 'Qa', lastName: 'Tester', email: X.testEmail(C.S.npm), message: 'Automation test - please ignore' });
    let g;
    async function openEnquiry(page) {
        g = await guard(page);
        await X.open(page, C.BASE, '/');
        const form = page.locator('form').filter({ has: page.locator('[name=childName]') });
        await form.scrollIntoViewIfNeeded();
        await expect(form.locator('[name=firstName]')).toBeVisible();
        return form;
    }
    async function openContact(page) {
        g = await guard(page);
        await X.open(page, C.BASE, '/contact');
        const form = page.locator('form').first();
        await expect(form.locator('[name=firstName]')).toBeVisible();
        return form;
    }
    const nothingSent = () => { expect(g.sent, 'requests answered by the stub').toEqual([]); expect(g.posts, 'POST requests leaving the page').toEqual([]); };
    /** Split shown messages into field messages and the captcha message. */
    const split = (list) => ({ fields: list.filter((m) => !/robot/.test(m)), captcha: list.filter((m) => /robot/.test(m)) });

    test.describe('Home enquiry form', () => {
        test(C.T('ENQ-001'), async ({ page }) => {
            const form = await openEnquiry(page);
            await send(page, form);
            const m = split(await msgs(form));
            console.log(`   i ${JSON.stringify(m)}`);
            expect(m.fields).toEqual(C.ENQ_FIELDS.map((f) => f[2]));
            nothingSent();
            C.kd(test, 'captchaTypo');
            expect(m.captcha).toEqual([M.captcha]);
        });

        test(C.T('ENQ-002'), async ({ page }) => {
            const form = await openEnquiry(page);
            await fillForm(form, { ...ENQ(), firstName: '   ', lastName: '   ', phone: '   ', childName: '   ', grade: '   ', message: '   ' });
            await send(page, form);
            expect(split(await msgs(form)).fields).toEqual(C.ENQ_FIELDS.filter((f) => f[0] !== 'email').map((f) => f[2]));
            nothingSent();
        });

        test(C.T('ENQ-003'), async ({ page }) => {
            const form = await openEnquiry(page);
            await fillForm(form, { ...ENQ(), firstName: '123', lastName: '@#', childName: '99' });
            await send(page, form);
            const shown = split(await msgs(form)).fields;
            console.log(`   i digits / symbols: ${JSON.stringify(shown)}`);
            nothingSent();
            await fillForm(form, { ...ENQ(), firstName: 'Anne Marie', lastName: 'De Souza', childName: 'Ria Das' });
            await send(page, form);
            expect(split(await msgs(form)).fields, 'names with a space accepted').toEqual([]);
            expect(shown.slice(0, 2), 'first / last name').toEqual([M.letters, M.letters]);
            C.kd(test, 'childName');
            expect(shown, 'first, last and child name').toEqual([M.letters, M.letters, M.letters]);
        });

        test(C.T('ENQ-004'), async ({ page }) => {
            const form = await openEnquiry(page);
            const bad = [];
            for (const phone of ['abcdefghij', '12345', '98765432101234', '98765-4321']) {
                await fillForm(form, { ...ENQ(), phone });
                await send(page, form);
                if (!split(await msgs(form)).fields.includes(M.phoneFormat)) bad.push(`${phone}: no message`);
            }
            for (const phone of ['9876543210', '919876543210']) {
                await fillForm(form, { ...ENQ(), phone });
                await send(page, form);
                const f = split(await msgs(form)).fields;
                if (f.length) bad.push(`${phone}: ${f.join()}`);
            }
            nothingSent();
            expect(bad, 'phone rules').toEqual([]);
            await fillForm(form, { ...ENQ(), phone: '+91 98765 43210' });
            await send(page, form);
            const plus = split(await msgs(form)).fields;
            console.log(`   i "+91 98765 43210": ${JSON.stringify(plus)}`);
            C.kd(test, 'phonePlus');
            expect(plus, 'a 12-digit number written with +91 and spaces').toEqual([]);
        });

        test(C.T('ENQ-005'), async ({ page }) => {
            const form = await openEnquiry(page);
            const bad = [];
            for (const email of ['abc', 'abc@', 'abc@mail', '@mail.com']) {
                await fillForm(form, { ...ENQ(), email });
                await send(page, form);
                const f = split(await msgs(form)).fields;
                if (!f.includes(M.emailFormat)) bad.push(`${email}: ${JSON.stringify(f)}`);
            }
            console.log(`   i e-mail problems: ${JSON.stringify(bad)}`);
            nothingSent();
            expect(bad, 'invalid e-mails').toEqual([]);
            const loose = {};
            for (const email of ['a b@x.com', 'abc@@mail.com']) {
                await fillForm(form, { ...ENQ(), email });
                await send(page, form);
                loose[email] = split(await msgs(form)).fields;
            }
            console.log(`   i ${JSON.stringify(loose)}`);
            nothingSent();
            C.kd(test, 'emailSpace');
            expect(loose, 'e-mail with a space / two @').toEqual({ 'a b@x.com': [M.emailFormat], 'abc@@mail.com': [M.emailFormat] });
        });

        test(C.T('ENQ-006'), async ({ page }) => {
            const form = await openEnquiry(page);
            await fillForm(form, { ...ENQ(), firstName: 'a'.repeat(300), message: 'm'.repeat(5000) });
            const kept = await form.evaluate((f) => ({ first: f.querySelector('[name=firstName]').value.length, message: f.querySelector('[name=message]').value.length }));
            console.log(`   i kept: first name ${kept.first}, message ${kept.message}`);
            C.kd(test, 'length');
            expect(kept.first, 'first name limited').toBeLessThanOrEqual(100);
            expect(kept.message, 'message limited').toBeLessThanOrEqual(3000);
        });

        test(C.T('ENQ-007'), async ({ page }) => {
            const form = await openEnquiry(page);
            await expect(form.frameLocator('iframe[title="reCAPTCHA"]').getByText("I'm not a robot")).toBeVisible({ timeout: 20000 });
            await fillForm(form, ENQ());
            await send(page, form);
            const m = split(await msgs(form));
            expect(m.fields, 'no field message').toEqual([]);
            expect(m.captcha.length, 'captcha message').toBe(1);
            await page.waitForTimeout(1500);
            nothingSent();
        });
    });

    test.describe('Contact page and form', () => {
        test(C.T('CON-001'), async ({ page }) => {
            await openContact(page);
            await expect(page.locator('h1')).toHaveText('What’s best for your child?');
            await expect(page.getByText(/^Give your child the opportunity to discover/)).toBeVisible();
            for (const h of ['Address', 'Email', 'Phone', 'Social Media']) await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible();
            const main = page.locator('a').filter({ hasNot: page.locator('footer') });
            await expect(page.locator('body')).toContainText(S.contact.pin);
            const mailHref = await page.locator('a[href^="mailto:"]').first().getAttribute('href');
            const map = page.getByRole('link', { name: 'Google map' });
            expect(await map.getAttribute('href')).toMatch(/maps/);
            const links = await page.locator('a').evaluateAll((as, F) => as.filter((a) => !a.closest('header, footer')).map((a) => ({ href: a.getAttribute('href'), name: (a.innerText || a.getAttribute('aria-label') || [...a.querySelectorAll('img')].map((i) => i.alt).join(' ') || '').trim(), target: a.target })), LINK_NAME.toString());
            console.log(`   i contact links: ${JSON.stringify(links.map((l) => ({ ...l, name: l.name && !/[a-z]+book|insta|you|linked|x\b|google|map|@|\+/i.test(l.name) ? '<a person\'s name>' : l.name })))}`);
            const tel = links.find((l) => /^tel:/.test(l.href || ''));
            expect(tel && tel.name, 'phone link').toBe(S.contact.phone);
            expect(main).toBeTruthy();
            const problems = [];
            if (mailHref !== `mailto:${S.contact.email}`) problems.push(`e-mail link "${mailHref}"`);
            if ((await map.getAttribute('target')) !== '_blank') problems.push('Google map opens in the same tab');
            for (const [net, s] of Object.entries(S.homeSocials)) {
                const l = links.find((x) => (x.href || '').includes(s.host));
                if (!l) problems.push(`${net}: missing`);
                else if (!l.name.toLowerCase().includes(net.toLowerCase())) problems.push(`${net}: link named "${l.name ? 'a person\'s name / other' : ''}"`);
            }
            console.log(`   i problems: ${JSON.stringify(problems)}`);
            if (problems.some((p) => /e-mail link/.test(p))) C.kd(test, 'mailto');
            if (problems.some((p) => /map/.test(p))) C.kd(test, 'mapTab');
            if (problems.some((p) => /named/.test(p))) C.kd(test, 'socialAlt');
            expect(problems).toEqual([]);
        });

        test(C.T('CON-002'), async ({ page }) => {
            test.setTimeout(240000);
            await openContact(page);
            expect(await socialsInBlock(page, C, S.homeSocials), 'social icons').toEqual([]);
        });

        test(C.T('CON-003'), async ({ page }) => {
            const form = await openContact(page);
            await send(page, form);
            const m = split(await msgs(form));
            expect(m.fields).toEqual(C.CON_FIELDS.map((f) => f[2]));
            expect(m.captcha).toEqual([M.captcha]);
            await fillForm(form, { ...CON(), firstName: '   ', lastName: '   ', message: '   ' });
            await send(page, form);
            expect(split(await msgs(form)).fields).toEqual([M.first, M.last, M.message]);
            nothingSent();
        });

        test(C.T('CON-004'), async ({ page }) => {
            const form = await openContact(page);
            const bad = [];
            for (const email of ['abc', 'abc@', 'abc@mail', '@mail.com', 'a b@x.com', 'abc@@mail.com']) {
                await fillForm(form, { ...CON(), email });
                await send(page, form);
                const native = await form.locator('[name=email]').evaluate((i) => i.validationMessage);
                if (!native && !split(await msgs(form)).fields.includes(M.emailFormat)) bad.push(`${email}: no message`);
            }
            await fillForm(form, { ...CON(), firstName: '123', lastName: '@#' });
            await send(page, form);
            const names = split(await msgs(form)).fields;
            if (names.join() !== [M.letters, M.letters].join()) bad.push(`names: ${JSON.stringify(names)}`);
            nothingSent();
            expect(bad).toEqual([]);
        });

        test(C.T('CON-005'), async ({ page }) => {
            const form = await openContact(page);
            await fillForm(form, CON());
            await send(page, form);
            const m = split(await msgs(form));
            expect(m.fields, 'no field message').toEqual([]);
            expect(m.captcha).toEqual([M.captcha]);
            await page.waitForTimeout(1500);
            nothingSent();
        });
    });
}

// ---------------------------------------------------------------- 06 SEO, accessibility, health, phone
function seoHealth(test, C) {
    const S = C.S;
    test.describe('SEO and accessibility', () => {
        test(C.T('SEO-001'), async ({ page }) => {
            const meta = [];
            for (const p of S.pages) { await X.open(page, C.BASE, p.path); meta.push({ path: p.path, ...(await X.seo(page)) }); }
            meta.forEach((m) => console.log(`   i ${m.path}: "${m.title}"`));
            expect(meta.filter((m) => !m.title || !m.desc).map((m) => m.path), 'pages without title / description').toEqual([]);
            const dup = meta.filter((m, i) => meta.findIndex((x) => x.title === m.title) !== i).map((m) => m.path);
            expect(dup, 'pages repeating another page\'s title').toEqual([]);
            C.kd(test, 'titleGrades');
            expect(meta[0].title, 'home title vs the classes open for admission').not.toMatch(S.titleWrong);
        });

        test(C.T('SEO-002'), async ({ page }) => {
            const counts = [];
            for (const p of S.pages) { await X.open(page, C.BASE, p.path); counts.push(`${p.path}=${(await X.seo(page)).h1.length}`); }
            console.log(`   i H1 per page: ${counts.join(', ')}`);
            C.kd(test, 'h1');
            expect(counts.filter((c) => !c.endsWith('=1')), 'pages without exactly one H1').toEqual([]);
        });

        test(C.T('SEO-003'), async ({ page }) => {
            await X.open(page, C.BASE, '/');
            const r = { robots: await X.status(page, C.u('/robots.txt')), sitemap: await X.status(page, C.u('/sitemap.xml')), canonical: (await X.seo(page)).canonical };
            console.log(`   i ${JSON.stringify(r)}`);
            expect((await X.seo(page)).viewport, 'viewport meta').toBe(true);
            C.kd(test, 'robots');
            expect([r.robots, r.sitemap], 'robots.txt / sitemap.xml').toEqual([200, 200]);
            expect(r.canonical, 'canonical link').toBeTruthy();
        });

        test(C.T('A11Y-001'), async ({ page }) => {
            const bad = new Set();
            const nets = { instagram: 'instagram', facebook: 'facebook', 'x.com': 'x', youtube: 'youtube', linkedin: 'linkedin' };
            for (const p of S.pages) {
                await X.open(page, C.BASE, p.path);
                const links = await page.locator('a').evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href') || '', name: (a.innerText || a.getAttribute('aria-label') || [...a.querySelectorAll('img')].map((i) => i.alt).join(' ') || '').trim(), where: a.closest('footer') ? 'footer' : 'page' })));
                for (const l of links) {
                    const net = Object.keys(nets).find((n) => l.href.includes(n));
                    if (!l.name) bad.add(`${l.where} link to ${l.href.replace(/^https?:\/\/(www\.)?/, '').slice(0, 30)}: no name`);
                    else if (net && !new RegExp(`\\b${nets[net]}\\b|twitter`, 'i').test(l.name)) bad.add(`${l.where} ${nets[net]} icon named after a person / other text`);
                }
            }
            console.log(`   i ${JSON.stringify([...bad])}`);
            C.kd(test, 'socialAlt');
            expect([...bad], 'links without a meaningful name').toEqual([]);
        });
    });

    test.describe('Health and phone', () => {
        test(C.T('HLT-001'), async ({ page }) => {
            test.setTimeout(300000);
            const errs = X.trackOwnErrors(page, C.HOST);
            const js = [];
            page.on('pageerror', (e) => js.push(`${new URL(page.url()).pathname}: ${e.message.split('\n')[0].slice(0, 70)}`));
            const img = [];
            for (const p of S.pages) {
                await X.open(page, C.BASE, p.path);
                await X.scrollAll(page);
                const r = await X.imageReport(page);
                r.broken.forEach((b) => img.push(`${p.path}: broken ${b}`));
                r.noAlt.forEach((b) => img.push(`${p.path}: no alt ${b}`));
            }
            console.log(`   i failed requests ${JSON.stringify([...new Set(errs)])}; page errors ${JSON.stringify([...new Set(js)])}; images ${JSON.stringify(img)}`);
            expect([...new Set(errs)], `failed requests to ${C.HOST}`).toEqual([]);
            expect(img, 'image problems').toEqual([]);
            C.kd(test, 'js');
            expect([...new Set(js)], 'JavaScript errors').toEqual([]);
        });

        test(C.T('HLT-002'), async ({ page }) => {
            const res = await X.open(page, C.BASE, '/no-such-page-qa');
            const text = await page.locator('body').innerText();
            console.log(`   i status ${res && res.status()}; text "${text.replace(/\s+/g, ' ').slice(0, 100)}"`);
            expect(res && res.status(), 'HTTP status').toBe(404);
            C.kd(test, 'notFound');
            expect(text, 'a "not found" message').toMatch(/not found|404|doesn.t exist|does not exist/i);
            expect(text, 'not the home page content').not.toContain('Our Motto');
        });

        test(C.T('MOB-001'), async ({ page: desk }) => {
            test.setTimeout(240000);
            // a real phone (overlay scrollbars): the desktop scrollbar of a headed window would change the layout width
            const ctx = await desk.context().browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
            const page = await ctx.newPage();
            const wide = [];
            for (const p of S.pages) {
                await X.open(page, C.BASE, p.path);
                await X.scrollAll(page);
                const r = await page.evaluate(() => {
                    const vw = document.documentElement.clientWidth;
                    const clipped = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (/hidden|clip|auto|scroll/.test(getComputedStyle(a).overflowX)) return true; return false; };
                    const off = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > vw + 1 && !clipped(e); });
                    return { over: document.documentElement.scrollWidth - vw, what: [...new Set(off.map((e) => e.tagName.toLowerCase()))].join(', ') };
                });
                if (r.over > 1) wide.push(`${p.path}: ${r.over}px too wide (${r.what})`);
            }
            await ctx.close();
            console.log(`   i ${JSON.stringify(wide)}`);
            C.kd(test, 'mobile');
            expect(wide, 'pages wider than the phone').toEqual([]);
        });
    });
}

// ---------------------------------------------------------------- 07 Flows (end-to-end visitor journeys)
function flows(test, C) {
    const S = C.S;
    const P = (name) => S.pages.find((p) => p.name === name);
    const step = (n, text) => console.log(`   > step ${n}: ${text}`);
    const toggle = (page) => page.getByRole('button', { name: 'Toggle menu' });
    const highlighted = (page) => page.locator('header a').filter({ visible: true }).evaluateAll((as, names) => as.filter((a) => names.includes(a.innerText.trim()) && Number(getComputedStyle(a).fontWeight) >= 600).map((a) => a.innerText.trim()), S.nav);
    async function openFaq(page, question) {
        const q = page.getByRole('button', { name: question, exact: true });
        const box = q.locator('xpath=..');
        const len = async () => (await box.innerText()).length;
        if ((await len()) < question.length + 30) { await q.click(); await expect.poll(len, { timeout: 5000 }).toBeGreaterThan(question.length + 30); }
    }
    /** Fill a form completely and press Send: only the captcha message, nothing leaves the page. */
    async function sendStopsAtCaptcha(page, form, values, g) {
        await fillForm(form, values);
        await send(page, form);
        const m = await msgs(form);
        expect(m.filter((x) => !/robot/.test(x)), 'no field message').toEqual([]);
        expect(m.filter((x) => /robot/.test(x)).length, 'captcha message').toBe(1);
        await page.waitForTimeout(1000);
        expect(g.sent, 'nothing answered by the stub').toEqual([]);
        expect(g.posts, 'no POST left the page').toEqual([]);
    }
    const contact = () => ({ firstName: 'Qa', lastName: 'Tester', email: X.testEmail(S.npm + '-flow'), message: 'Automation journey test - please ignore' });

    test.describe('Desktop journey', () => {
        test(C.T('FLOW-001'), async ({ page }) => {
            test.setTimeout(300000);
            const g = await guard(page);
            step(1, 'home page: banner and admissions text');
            await X.open(page, C.BASE, '/');
            await X.expectPage(page, C.BASE, P('Home'));
            await expect(page.getByText(/Admissions open for academic year \d{4} - \d{2}/).first()).toBeVisible();
            await expect(page.getByText(S.admissions, { exact: true })).toBeVisible();
            step(2, 'Know more -> About');
            await page.getByRole('link', { name: 'Know more' }).click();
            await X.expectPage(page, C.BASE, P('About'));
            for (const [n, name] of [[3, 'Curriculum'], [4, 'Campus'], [5, 'FAQs']]) {
                step(n, `header ${name}`);
                await X.headerLink(page, name).click();
                await X.expectPage(page, C.BASE, P(name));
                await expect.poll(() => highlighted(page), { message: `${name} highlighted`, timeout: 10000 }).toEqual([name]);
            }
            await openFaq(page, 'Which classes are open for admission?');
            step(6, 'header Contact Us, fill the form, Send (stops at the captcha)');
            await X.headerLink(page, 'Contact Us').click();
            await X.expectPage(page, C.BASE, P('Contact Us'));
            await sendStopsAtCaptcha(page, page.locator('form').first(), contact(), g);
            step(7, 'header Apply now (new tab)');
            await X.newTabUrl(page, X.headerLink(page, 'Apply now'), S.apply);
            await X.expectPage(page, C.BASE, P('Contact Us'));
            step(8, 'header Home, enquiry form (stops at the captcha)');
            await X.headerLink(page, 'Home').click();
            await X.expectPage(page, C.BASE, P('Home'));
            const enq = page.locator('form').filter({ has: page.locator('[name=childName]') });
            await enq.scrollIntoViewIfNeeded();
            await sendStopsAtCaptcha(page, enq, { ...contact(), phone: '9876543210', childName: 'Kid', grade: 'UKG' }, g);
        });
    });

    test.describe('Phone journey', () => {
        test(C.T('FLOW-002'), async ({ page }) => {
            test.setTimeout(300000);
            await page.setViewportSize({ width: 390, height: 844 });
            const g = await guard(page);
            const go = async (name) => {
                if (!(await X.headerLink(page, name).isVisible())) await toggle(page).click();
                await X.headerLink(page, name).click();
                await X.expectPage(page, C.BASE, P(name));
                return (await X.headerLink(page, name).isVisible()) ? `menu stays open after tapping ${name}` : null;
            };
            const open = [];
            step(1, 'home page on a phone');
            await X.open(page, C.BASE, '/');
            for (const [n, name] of [[2, 'About'], [3, 'Curriculum'], [4, 'FAQs']]) { step(n, `menu > ${name}`); open.push(await go(name)); }
            await openFaq(page, S.faqs[1]);
            step(5, 'menu > Contact Us, fill, Send (stops at the captcha)');
            open.push(await go('Contact Us'));
            await sendStopsAtCaptcha(page, page.locator('form').first(), contact(), g);
            step(6, 'menu > Apply now (new tab)');
            if (!(await X.headerLink(page, 'Apply now').isVisible())) await toggle(page).click();
            await X.newTabUrl(page, X.headerLink(page, 'Apply now'), S.apply);
            step(7, 'menu > Home');
            open.push(await go('Home'));
            const problems = open.filter(Boolean);
            console.log(`   i phone journey problems: ${JSON.stringify(problems)}`);
            expect(problems.filter((p) => !/Home$/.test(p))).toEqual([]);
            C.kd(test, 'phoneHome');
            expect(problems, 'menu closes after tapping Home').toEqual([]);
        });
    });

    test.describe('History' + (S.careers ? ' and careers' : ''), () => {
        test(C.T('FLOW-003'), async ({ page }) => {
            test.setTimeout(240000);
            const route = S.nav.map(P);
            const check = async (p) => { await X.expectPage(page, C.BASE, p); await expect.poll(() => highlighted(page), { message: `${p.name} highlighted`, timeout: 10000 }).toEqual([p.name]); };
            await X.open(page, C.BASE, route[0].path);
            for (const p of route.slice(1)) { await X.headerLink(page, p.name).click(); await check(p); }
            for (let i = route.length - 2; i >= 0; i--) { await page.goBack(); await check(route[i]); }
            for (let i = 1; i < route.length; i++) { await page.goForward(); await check(route[i]); }
        });

        if (S.careers) {
            test(C.T('FLOW-004'), async ({ page }) => {
                step(1, 'home page, footer Careers');
                await X.open(page, C.BASE, '/');
                await footerLink(page, 'Careers').scrollIntoViewIfNeeded();
                await footerLink(page, 'Careers').click();
                await X.expectPage(page, C.BASE, P('Careers'));
                step(2, 'how to apply: e-mail link');
                await expect(page.getByRole('heading', { name: 'How to apply' })).toBeVisible();
                await expect(page.locator(`a[href="mailto:${S.contact.email}"]`).filter({ hasNot: page.locator('footer') }).first()).toBeVisible();
                step(3, 'Join now');
                const href = await page.getByRole('link', { name: 'Join now' }).getAttribute('href');
                await page.getByRole('link', { name: 'Join now' }).click();
                await page.waitForTimeout(1500);
                console.log(`   i Join now -> ${href}; now on ${page.url()}`);
                const stuck = /\/careers\/?$/.test(page.url()) && !/mailto:|http/.test(href);
                step(4, 'header Contact Us');
                await X.headerLink(page, 'Contact Us').click();
                await X.expectPage(page, C.BASE, P('Contact Us'));
                C.kd(test, 'joinNow');
                expect(stuck, 'Join now leads to a way to apply').toBe(false);
            });
        }
    });
}

module.exports = { headerFooter, home, pages, faqs, forms, seoHealth, flows };
