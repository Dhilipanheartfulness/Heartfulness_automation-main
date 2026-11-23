// HFN in-tl | Meditation Masterclass: 3 days x 25 language videos, registration form, "ప్రశ్నలు" (question) form, all links
// Mirrors the in-en suite tests/Heartfulness.org/in-en/08_Masterclass.spec.js (scenario HFN-MC-xxx -> HFN-TL-MC-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// New tabs (videos, Terms, Privacy, daaji.org, guide book) are opened, verified and closed - the flow stays on the masterclass page.
// Positive form submissions are MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
// in-tl specifics (verified on the live page, 20-Nov-2026): language button "మీ భాషను ఎంచుకోండి", the 25 in-en languages
// (English names), "ఇంకా చదవండి" -> #row_one / #one (both anchors exist), registration submit "సమర్పించండి", question submit
// "సమర్పించు", "currently practising" is optional (as on in-en). Consent links go to /in-tl/terms-of-use/ and /in-tl/privacy/,
// which are 404 pages [DEF-TL-MC-7].
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-tl | 08 Masterclass - language videos, registration & question forms, links');

const PATH = 'masterclass/';
const DAYS = ['రోజు 1 (Day 1)', 'రోజు 2 (Day 2)', 'రోజు 3 (Day 3)'];
// The 25 languages as the in-tl page names them (same list and order as in-en).
const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Oriya', 'Gujarati', 'Nepali', 'Romanian',
    'Russian', 'French', 'German', 'Marathi', 'Persian', 'Danish', 'Finnish', 'Spanish', 'Italian', 'Malayalam',
    'Chinese', 'Portuguese (Brazil)', 'Assamese', 'Sign language', 'Portuguese (Portugal)'];
const CONSENT_404 = 'Consent links "ఉపయోగ నిబంధనలు" (Terms of Use) and "గోప్యతా విధానం" (Privacy Policy) of both masterclass forms go to /in-tl/terms-of-use/ and /in-tl/privacy/ - both are 404 Page Not Found (the in-tl pages are /in-tl/terms/ and /in-tl/privacy-policy/)';
const REG_SUBMIT = 'సమర్పించండి';
const Q_SUBMIT = 'సమర్పించు';
const NO_SUCCESS = /thank you|submitted successfully|registered|ధన్యవాదాలు|విజయవంతంగా/i;
// The page body may already contain one of these words, so a submit is checked for NO NEW success text.
const successCount = (page) => page.getByText(NO_SUCCESS).filter({ visible: true }).count();
// Submit buttons carry aria-label="Submit" (accessible name); match their visible Telugu text instead.
const regSubmit = (f) => f.locator('button[type="submit"]').filter({ hasText: REG_SUBMIT });
const qSubmit = (f) => f.locator('button[type="submit"]').filter({ hasText: Q_SUBMIT });

const regForm = (page) => page.locator('form').filter({ hasNot: page.locator('textarea[name="question"]') }).filter({ has: page.locator('input[name="email"]') }).first();
const qForm = (page) => page.locator('form').filter({ has: page.locator('textarea[name="question"]') }).first();
const langButton = (page, day) => page.getByRole('button', { name: 'మీ భాషను ఎంచుకోండి' }).nth(day);

/** Open the language list of a day and return its links (only the links of that day's list). */
async function openLanguageList(page, day) {
    const btn = langButton(page, day);
    const list = btn.locator('xpath=ancestor::*[count(.//a) > 5][1]').locator('a').filter({ visible: true });
    // Busy PC: the page may not be ready (or a previous scenario left it in a bad state) and a click before
    // hydration is ignored - reopen the page if the button is missing and re-click until the list opens.
    await expect(async () => {
        if (!(await btn.count())) await H.openPage(page, PATH);
        await page.mouse.click(5, 5); // close any list that is still open
        await H.scrollTo(btn);
        await btn.click({ timeout: 10000 });
        await expect(list.first()).toBeVisible({ timeout: 5000 });
    }, `language list of day ${day + 1} should open`).toPass({ timeout: 90000 });
    return list;
}

// Language videos that YouTube reports as "This video is unavailable" (logged defects; in-en: DEF-017).
const UNAVAILABLE = { 'Italian': 'DEF-TL-MC-3' }; // same 3 videos as in-en DEF-017

/** "YouTube video ID" of a youtu.be / youtube.com link. */
const youtubeId = (href) => {
    const u = new URL(href);
    return u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v');
};

// PRODUCTION SAFETY: block every outgoing write request for the whole flow.
test.beforeEach(async ({ context }) => { await H.blockSubmissions(context); });

// ======================================================================================
test.describe('Masterclass - page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-TL-MC-001 | Page shows షెడ్యూల్, నమోదు, గైడ్ పుస్తకం, దాజీని కలవండి, ప్రశ్నలు and సంప్రదింపు సమాచారం sections', async ({ page }) => {
        for (const h of ['షెడ్యూల్', 'నమోదు', 'గైడ్ పుస్తకం', 'దాజీని కలవండి', 'ప్రశ్నలు', 'సంప్రదింపు సమాచారం']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        await expect(page.getByRole('button', { name: 'మీ భాషను ఎంచుకోండి' })).toHaveCount(3);
    });

    test('HFN-TL-MC-002 | "ఇంకా చదవండి" (Read More) scrolls to the masterclass description anchor', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'ఇంకా చదవండి' }));
        const target = (await link.getAttribute('href')).replace('#', '');
        await link.click();
        await expect(page).toHaveURL(new RegExp(`/in-tl/masterclass/#${target}$`));
        expect(await page.evaluate((id) => !!document.getElementById(id), target), `anchor target #${target} exists`).toBe(true);
    });

    DAYS.forEach((day, d) => {
        test(`HFN-TL-MC-00${3 + d} | ${day}: "మీ భాషను ఎంచుకోండి" opens the list of all ${LANGUAGES.length} languages, closes on outside click`, async ({ page }) => {
            const list = await openLanguageList(page, d);
            expect(await list.allInnerTexts()).toEqual(LANGUAGES);
            await page.mouse.click(5, 5);
            await expect(list).toHaveCount(0);
        });
    });
});

// ======================================================================================
// Language videos. To keep the run short only 3 videos are OPENED in a tab (one per day);
// every one of the 78 links is still checked for availability, quickly and without opening tabs (HFN-TL-MC-050).
const OPEN_IN_TAB = [[0, 'English'], [1, 'Hindi'], [2, 'Tamil']]; // English, Hindi, Tamil

/** Is a YouTube video available? (YouTube oEmbed answers 200 for available videos, 401/404 otherwise.) */
async function youtubeAvailable(request, href) {
    const r = await request.get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(href)}`, { failOnStatusCode: false, timeout: 30000 }).catch(() => null);
    return r ? r.status() : 0;
}

test.describe('Masterclass - language videos', () => {
    test.beforeEach(async ({ page }) => {
        if (!/\/in-tl\/masterclass/.test(page.url())) await H.openPage(page, PATH); // stay on the page between videos
    });

    test(`HFN-TL-MC-050 | All ${DAYS.length * LANGUAGES.length} language video links (3 days x ${LANGUAGES.length}) point to available videos (checked without opening tabs) [DEF-TL-MC-3]`, async ({ page }) => {
        const unavailable = [];
        for (let d = 0; d < DAYS.length; d++) {
            const list = await openLanguageList(page, d);
            const links = await list.evaluateAll((as) => as.map((a) => ({ lang: a.innerText.trim(), href: a.href, target: a.target })));
            expect(links, 'one link per language (names checked in MC-003..005)').toHaveLength(LANGUAGES.length);
            await Promise.all(links.map(async ({ lang, href, target }) => {
                expect(target, `${DAYS[d]} ${lang} should open in a new tab`).toBe('_blank');
                const status = /\.mp4(\?|$)/i.test(href)
                    ? (await page.request.get(href, { headers: { Range: 'bytes=0-1023' }, failOnStatusCode: false })).status() // hosted file (Chinese)
                    : await youtubeAvailable(page.request, href);
                if (![200, 206].includes(status)) unavailable.push({ day: DAYS[d], lang, href, status });
            }));
            await page.mouse.click(5, 5);
        }
        test.info().annotations.push({ type: 'video', description: 'Unavailable: ' + (unavailable.map((u) => `${u.day} ${u.lang} (${u.href}, ${u.status})`).join(' | ') || 'none') });
        // Known defect DEF-TL-MC-3: the 3 Malayalam videos are unavailable. Anything else unavailable is a NEW failure.
        const unexpected = unavailable.filter((u) => !UNAVAILABLE[u.lang]);
        expect(unexpected, 'NEW unavailable language videos').toEqual([]);
        if (unavailable.length) H.knownDefect(test, 'DEF-TL-MC-3', 'Italian masterclass videos of all 3 days are unavailable on YouTube (removed / private): youtu.be/4wpwPdNoYZk, youtu.be/1VWxKzIEsI0, youtu.be/203DiTc0VI8 (same as in-en DEF-017)');
        expect(unavailable, 'all language videos should be available').toEqual([]);
    });

    OPEN_IN_TAB.forEach(([d, lang]) => {
        const day = DAYS[d];
        const id = `HFN-TL-MC-${d + 1}${String(LANGUAGES.indexOf(lang) + 1).padStart(2, '0')}`;
        const defect = UNAVAILABLE[lang];
        test(`${id} | ${day} > ${lang} video opens in a new tab (right video, available, tab closed)${defect ? ` [${defect}]` : ''}`, async ({ page }) => {
            if (defect) H.knownDefect(test, defect, `${lang} masterclass videos show "This video is unavailable" on YouTube`);
            const list = await openLanguageList(page, d);
            const link = list.filter({ hasText: new RegExp(`^${H.esc(lang)}$`) }).first();
            const href = await link.evaluate((a) => a.href); // browser-encoded URL (raw href can contain spaces)
            await expect(link).toHaveAttribute('target', '_blank');
            if (/\.mp4(\?|$)/i.test(href)) {
                const r = await page.request.get(href, { headers: { Range: 'bytes=0-1023' }, failOnStatusCode: false });
                expect([200, 206], `${lang} video file should exist`).toContain(r.status());
                test.info().annotations.push({ type: 'video', description: `${day} ${lang}: video file ${href} -> HTTP ${r.status()}` });
            } else {
                const vid = youtubeId(href);
                expect(vid, `${lang}: YouTube video id in ${href}`).toBeTruthy();
                let title = '';
                await H.verifyNewTab(page, link, new RegExp(`youtube\\.com/watch\\?v=${H.esc(vid)}|youtu\\.be/${H.esc(vid)}`), {
                    inspect: async (tab) => {
                        // An available video has its own title; a removed/private one shows just "YouTube".
                        await expect.poll(async () => (title = (await tab.title()).trim()), { timeout: 20000, message: `${lang} video should be available` })
                            .toMatch(/\S.* - YouTube$/);
                    },
                });
                test.info().annotations.push({ type: 'video', description: `${day} ${lang}: ${vid} "${title}"` });
            }
            await page.mouse.click(5, 5); // close the list
            await expect(page).toHaveURL(/\/in-tl\/masterclass/); // flow continues on the masterclass page
        });
    });
});

// ======================================================================================
test.describe('Masterclass - Registration form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(regForm(page)); });

    test('HFN-TL-MC-010 | Registration: empty submit shows required errors (Name, Email, consent, reCAPTCHA)', async ({ page }) => {
        const f = regForm(page);
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(4);
    });

    const REG_FIELDS = [
        ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Terms consent checkbox', (f) => f.getByRole('checkbox').nth(1).check()],
    ];
    for (const [name, fill] of REG_FIELDS) {
        test(`HFN-TL-MC-011 | Registration: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = regForm(page);
            await regSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBe(4);
            await fill(f);
            await regSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(3);
        });
    }

    test('HFN-TL-MC-012 | Registration: "ప్రస్తుతం హార్ట్‌ఫుల్‌నెస్ ధ్యానం అభ్యసిస్తున్నాను" (currently practising) is optional and toggles', async ({ page }) => {
        const f = regForm(page);
        const cb = f.getByRole('checkbox').first();
        await cb.check();
        await expect(cb).toBeChecked();
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count(), { message: 'optional checkbox must not clear any error' }).toBe(4);
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-TL-MC-013 | Registration: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = regForm(page);
        for (const [, fill] of REG_FIELDS) await fill(f);
        const before = await successCount(page);
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        expect(await successCount(page), 'no success message after submit').toBe(before);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com']) {
        test(`HFN-TL-MC-014 | Registration: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="email"]').fill(value);
            await regSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-TL-MC-015 | Registration: valid email is accepted', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(1); // validation ran
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of ['12345', '@@##$$', 'Test123']) {
        test(`HFN-TL-MC-016 | Registration: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="name"]').fill(value);
            await regSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: /దయచేసి\s+సరైన/ }).first()).toBeVisible();
        });
    }

    test('HFN-TL-MC-017 | Registration: Name of only spaces is treated as empty', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('     ');
        await regSubmit(f).click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThanOrEqual(4);
    });

    test('HFN-TL-MC-018 | Registration: invalid name shows a readable message [DEF-TL-MC-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-MC-1', 'Name validation reads "దయచేసి సరైన మీ పేరును నమోదు చేయండి నమోదు చేయండి." ("నమోదు చేయండి" repeated - the field label is injected into the message, same as in-en DEF-006)');
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('12@@');
        await regSubmit(f).click();
        await expect(H.errors(f).filter({ hasText: /^దయచేసి సరైన పేరు నమోదు చేయండి\.?$/ })).toHaveCount(1);
    });

    test('HFN-TL-MC-019 | Field labels are spelled correctly ("మీ ఇమెయిల్‌ను నమోదు చేయండి")', async ({ page }) => {
        // in-en DEF-007 ("Enter you Email") - the Telugu label is correct on both forms.
        await expect(regForm(page).locator('label').filter({ hasText: 'మీ ఇమెయిల్‌ను నమోదు చేయండి' })).toHaveCount(1);
        await expect(qForm(page).locator('label').filter({ hasText: 'మీ ఇమెయిల్‌ను నమోదు చేయండి' })).toHaveCount(1);
    });

    test('HFN-TL-MC-020 | Registration: ఉపయోగ నిబంధనలు / గోప్యతా విధానం open in a new tab (page loads, closed) [DEF-TL-MC-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-MC-7', CONSENT_404);
        const f = regForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'ఉపయోగ నిబంధనలు' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'గోప్యతా విధానం' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - Question form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(qForm(page)); });

    test('HFN-TL-MC-030 | Question: empty submit shows required errors (Question, Name, Email, Country, consent, reCAPTCHA)', async ({ page }) => {
        const f = qForm(page);
        await qSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
    });

    const Q_FIELDS = [
        ['Question', (f) => f.locator('textarea[name="question"]').fill('How do I start meditating? (automation check)')],
        ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Country', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'India', exact: true }).click(); }],
        ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
    ];
    for (const [name, fill] of Q_FIELDS) {
        test(`HFN-TL-MC-031 | Question: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = qForm(page);
            await qSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
            await fill(f, page);
            await qSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(5);
        });
    }

    test('HFN-TL-MC-032 | Question: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = qForm(page);
        for (const [, fill] of Q_FIELDS) await fill(f, page);
        const before = await successCount(page);
        await qSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        expect(await successCount(page), 'no success message after submit').toBe(before);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-TL-MC-033 | Question: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="email"]').fill(value);
            await qSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const value of ['12345', '@@##$$']) {
        test(`HFN-TL-MC-034 | Question: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="name"]').fill(value);
            await qSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: /దయచేసి\s+సరైన/ }).first()).toBeVisible();
        });
    }

    test('HFN-TL-MC-035 | Question: a question of only spaces is treated as empty', async ({ page }) => {
        const f = qForm(page);
        await f.locator('textarea[name="question"]').fill('     ');
        await qSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
    });

    test('HFN-TL-MC-036 | Question: Country (దేశం) dropdown lists countries and allows selection', async ({ page }) => {
        const f = qForm(page);
        await f.getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'India', exact: true }).click();
        await expect(f.getByRole('combobox')).toContainText('India');
    });

    test('HFN-TL-MC-037 | Question: consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = qForm(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-TL-MC-038 | Question: ఉపయోగ నిబంధనలు / గోప్యతా విధానం open in a new tab (page loads, closed) [DEF-TL-MC-7]', async ({ page }) => {
        H.knownDefect(test, 'DEF-TL-MC-7', CONSENT_404);
        const f = qForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'ఉపయోగ నిబంధనలు' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'గోప్యతా విధానం' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - other links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-TL-MC-040 | గైడ్ పుస్తకం: text link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'http://theheartfulnessway.com/' }).first();
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-TL-MC-041 | గైడ్ పుస్తకం: book-cover image link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.locator('a[href="http://theheartfulnessway.com/"]').filter({ has: page.locator('img') }).first();
        await H.scrollTo(link);
        // The cover image is lazy-loaded and shifts the layout once it arrives: wait for it, then re-centre the link.
        await expect.poll(() => link.locator('img').first().evaluate((img) => img.complete), { timeout: 15000 }).toBe(true);
        await page.waitForTimeout(500);
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/, { force: true });
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-TL-MC-042 | దాజీని కలవండి: "evolution of consciousness" link opens the magazine article (same tab)', async ({ page }) => {
        // the visible link of the in-tl page (desktop block) is the English text "evolution of consciousness."; matched by href
        const link = H.visible(page.locator('a[href*="evolution-of-consciousness"]'));
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.org\/magazine\/evolution-of-consciousness|heartfulnessmagazine\.com\/evolution-of-consciousness/, { goBack: false });
        await expect(page.locator('h1').first()).toBeVisible();
    });

    test('HFN-TL-MC-043 | దాజీని కలవండి: "www.daaji.org." opens daaji.org (new tab, page loads, closed)', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'www.daaji.org.' }));
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /daaji\.org/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-TL-MC-044 | సంప్రదింపు సమాచారం: "మీడియా విడుదల" (media release) links to the press-release PDF, which exists', async ({ page }) => {
        const link = page.locator('a[href$=".pdf" i]').first();
        await expect(link).toBeAttached({ timeout: 5000 });
        const r = await page.request.get(new URL(await link.getAttribute('href'), H.BASE_URL).href, { headers: { Range: 'bytes=0-1023' }, failOnStatusCode: false });
        expect([200, 206]).toContain(r.status());
    });

    test('HFN-TL-MC-045 | సంప్రదింపు సమాచారం: e-mail is a mailto: link', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'masterclass@heartfulness.org' }).first()).toHaveAttribute('href', 'mailto:masterclass@heartfulness.org');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
