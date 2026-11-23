// HFN in-mr | Meditation Masterclass: 3 days x 26 language videos, registration form, "प्रश्न" (question) form, all links
// Mirrors the in-en suite tests/Heartfulness.org/in-en/08_Masterclass.spec.js (scenario HFN-MC-xxx -> HFN-MR-MC-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// New tabs (videos, Terms, Privacy, daaji.org, guide book) are opened, verified and closed - the flow stays on the masterclass page.
// Positive form submissions are MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
// in-mr specifics (verified on the live page): language button "तुमची भाषा निवडा", 26 languages (in-en list + Thai),
// "अधिक वाचा" -> #row_one, registration submit "नोंदणी करा", question submit "सबमिट करा".
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-mr | 08 Masterclass - language videos, registration & question forms, links');

const PATH = 'masterclass/';
const DAYS = ['दिवस 1 (Day 1)', 'दिवस 2 (Day 2)', 'दिवस 3 (Day 3)'];
// The 26 languages as the in-mr page names them (English ... Thai). The live list differs [DEF-MR-MC-4]:
// "जर्मन मराठी" is ONE link (German video - the Marathi video is missing) and "सांकेतिक भाषा" is split in two links.
const LANGUAGES = ['इंग्रजी', 'हिंदी', 'तमिळ', 'तेलगू', 'कन्नड', 'बंगाली', 'ओरिया', 'गुजराती', 'नेपाळी', 'रोमानियन',
    'रशियन', 'फ्रेंच', 'जर्मन', 'मराठी', 'पर्शियन', 'डॅनिश', 'फिनिश', 'स्पॅनिश', 'इटालियन', 'मल्याळम',
    'चीनी', 'पोर्तुगीज (ब्राझील)', 'आसामी', 'सांकेतिक भाषा', 'पोर्तुगीज (पोर्तुगाल)', 'थाई'];
const MC4 = 'Language list: "जर्मन मराठी" is ONE link (opens the German video - the Marathi video is missing on the Marathi site) and "सांकेतिक भाषा" (Sign language) is split into two links "सांकेतिक" + "भाषा"';
const REG_SUBMIT = 'नोंदणी करा';
const Q_SUBMIT = 'सबमिट करा';
const NO_SUCCESS = /thank you|submitted successfully|registered|धन्यवाद|यशस्वी/i;
// The page body already contains "यशस्वी" (Daaji's bio), so a submit is checked for NO NEW success text.
const successCount = (page) => page.getByText(NO_SUCCESS).filter({ visible: true }).count();
// Submit buttons carry aria-label="Submit" (accessible name); match their visible Marathi text instead.
const regSubmit = (f) => f.locator('button[type="submit"]').filter({ hasText: REG_SUBMIT });
const qSubmit = (f) => f.locator('button[type="submit"]').filter({ hasText: Q_SUBMIT });

const regForm = (page) => page.locator('form').filter({ hasNot: page.locator('textarea[name="question"]') }).filter({ has: page.locator('input[name="email"]') }).first();
const qForm = (page) => page.locator('form').filter({ has: page.locator('textarea[name="question"]') }).first();
const langButton = (page, day) => page.getByRole('button', { name: 'तुमची भाषा निवडा' }).nth(day);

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
const UNAVAILABLE = { 'मल्याळम': 'DEF-MR-MC-3' }; // Malayalam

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

    test('HFN-MR-MC-001 | Page shows सारणी, पंजीकरण, मार्गदर्शिका, दाजी से मिलें, प्रश्न and संपर्क सूचना sections', async ({ page }) => {
        for (const h of ['वेळापत्रक', 'नोंदणी', 'मार्गदर्शक पुस्तक', 'दाजीला भेटा', 'प्रश्न', 'संपर्क सूचना']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        await expect(page.getByRole('button', { name: 'तुमची भाषा निवडा' })).toHaveCount(3);
    });

    test('HFN-MR-MC-002 | "अधिक वाचा" (Read More) scrolls to the masterclass description anchor [DEF-MR-MC-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-MC-6', '"अधिक वाचा" (Read More) links to #one, but the description section id is "row_one" - the click does not scroll anywhere (in-hi links to #row_one correctly)');
        await H.visible(page.getByRole('link', { name: 'अधिक वाचा' })).click();
        await expect(page).toHaveURL(/\/in-mr\/masterclass\/#row_one$/);
        expect(await page.evaluate(() => !!document.getElementById('row_one')), 'anchor target #row_one exists').toBe(true);
    });

    DAYS.forEach((day, d) => {
        test(`HFN-MR-MC-00${3 + d} | ${day}: "तुमची भाषा निवडा" opens the list of all ${LANGUAGES.length} languages, closes on outside click [DEF-MR-MC-4]`, async ({ page }) => {
            H.knownDefect(test, 'DEF-MR-MC-4', MC4);
            const list = await openLanguageList(page, d);
            expect(await list.allInnerTexts()).toEqual(LANGUAGES);
            await page.mouse.click(5, 5);
            await expect(list).toHaveCount(0);
        });
    });
});

// ======================================================================================
// Language videos. To keep the run short only 3 videos are OPENED in a tab (one per day);
// every one of the 78 links is still checked for availability, quickly and without opening tabs (HFN-MR-MC-050).
const OPEN_IN_TAB = [[0, 'इंग्रजी'], [1, 'हिंदी'], [2, 'तमिळ']]; // English, Hindi, Tamil

/** Is a YouTube video available? (YouTube oEmbed answers 200 for available videos, 401/404 otherwise.) */
async function youtubeAvailable(request, href) {
    const r = await request.get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(href)}`, { failOnStatusCode: false, timeout: 30000 }).catch(() => null);
    return r ? r.status() : 0;
}

test.describe('Masterclass - language videos', () => {
    test.beforeEach(async ({ page }) => {
        if (!/\/in-mr\/masterclass/.test(page.url())) await H.openPage(page, PATH); // stay on the page between videos
    });

    test(`HFN-MR-MC-050 | All ${DAYS.length * LANGUAGES.length} language video links (3 days x ${LANGUAGES.length}) point to available videos (checked without opening tabs) [DEF-MR-MC-3]`, async ({ page }) => {
        const unavailable = [];
        for (let d = 0; d < DAYS.length; d++) {
            const list = await openLanguageList(page, d);
            const links = await list.evaluateAll((as) => as.map((a) => ({ lang: a.innerText.trim(), href: a.href, target: a.target })));
            expect(links, 'one link per language (names checked in MC-003..005, DEF-MR-MC-4)').toHaveLength(LANGUAGES.length);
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
        // Known defect DEF-MR-MC-3: the 3 Malayalam videos are unavailable. Anything else unavailable is a NEW failure.
        const unexpected = unavailable.filter((u) => !UNAVAILABLE[u.lang]);
        expect(unexpected, 'NEW unavailable language videos').toEqual([]);
        if (unavailable.length) H.knownDefect(test, 'DEF-MR-MC-3', 'Malayalam (मल्याळम) masterclass videos of all 3 days are unavailable on YouTube (removed / private): youtu.be/4wpwPdNoYZk, youtu.be/1VWxKzIEsI0, youtu.be/203DiTc0VI8');
        expect(unavailable, 'all language videos should be available').toEqual([]);
    });

    OPEN_IN_TAB.forEach(([d, lang]) => {
        const day = DAYS[d];
        const id = `HFN-MR-MC-${d + 1}${String(LANGUAGES.indexOf(lang) + 1).padStart(2, '0')}`;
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
            await expect(page).toHaveURL(/\/in-mr\/masterclass/); // flow continues on the masterclass page
        });
    });
});

// ======================================================================================
test.describe('Masterclass - Registration form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(regForm(page)); });

    // in-mr: the "currently practising" checkbox is mandatory too [DEF-MR-MC-5] -> 5 required errors on an empty submit.
    test('HFN-MR-MC-010 | Registration: empty submit shows required errors (Name, Email, practising, consent, reCAPTCHA)', async ({ page }) => {
        const f = regForm(page);
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(5);
    });

    const REG_FIELDS = [
        ['Name', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['Email', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Terms consent checkbox', (f) => f.getByRole('checkbox').nth(1).check()],
        ['"Currently practising" checkbox (mandatory on in-mr, DEF-MR-MC-5)', (f) => f.getByRole('checkbox').first().check()],
    ];
    for (const [name, fill] of REG_FIELDS) {
        test(`HFN-MR-MC-011 | Registration: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = regForm(page);
            await regSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBe(5);
            await fill(f);
            await regSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(4);
        });
    }

    test('HFN-MR-MC-012 | Registration: "सध्या हार्टफुलनेस मेडिटेशनचा सराव करत आहे" (currently practising) is optional and toggles [DEF-MR-MC-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-MC-5', 'Registration: "सध्या हार्टफुलनेस मेडिटेशनचा सराव करत आहे*" (currently practising) is MANDATORY - a person who does not practise yet cannot register (optional on in-hi)');
        const f = regForm(page);
        const cb = f.getByRole('checkbox').first();
        await cb.check();
        await expect(cb).toBeChecked();
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count(), { message: 'optional checkbox must not clear any error' }).toBe(5);
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-MR-MC-013 | Registration: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = regForm(page);
        for (const [, fill] of REG_FIELDS) await fill(f);
        const before = await successCount(page);
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        expect(await successCount(page), 'no success message after submit').toBe(before);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com']) {
        test(`HFN-MR-MC-014 | Registration: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="email"]').fill(value);
            await regSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-MR-MC-015 | Registration: valid email is accepted', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await regSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBeGreaterThanOrEqual(1); // validation ran
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of ['12345', '@@##$$', 'Test123']) {
        test(`HFN-MR-MC-016 | Registration: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="name"]').fill(value);
            await regSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: /कृपया वैध/ }).first()).toBeVisible();
        });
    }

    test('HFN-MR-MC-017 | Registration: Name of only spaces is treated as empty', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('     ');
        await regSubmit(f).click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThanOrEqual(4);
    });

    test('HFN-MR-MC-018 | Registration: invalid name shows a readable message [DEF-MR-MC-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-MR-MC-1', 'Name validation reads "कृपया वैध आपले नाव प्रविष्ट करा प्रविष्ट करा." ("प्रविष्ट करा" repeated - label text injected into the message, same as in-en DEF-006)');
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('12@@');
        await regSubmit(f).click();
        await expect(H.errors(f).filter({ hasText: 'कृपया वैध आपले नाव प्रविष्ट करा.' })).toHaveCount(1);
    });

    test('HFN-MR-MC-019 | Field labels are spelled correctly ("तुमचा ईमेल टाका")', async ({ page }) => {
        // in-en DEF-007 ("Enter you Email") - the Hindi label is correct on both forms.
        await expect(regForm(page).locator('label').filter({ hasText: 'तुमचा ईमेल टाका' })).toHaveCount(1);
        await expect(qForm(page).locator('label').filter({ hasText: 'तुमचा ईमेल टाका' })).toHaveCount(1);
    });

    test('HFN-MR-MC-020 | Registration: उपयोग की शर्तें / गोपनीयता नीति open in a new tab (page loads, closed)', async ({ page }) => {
        const f = regForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'उपयोग की शर्तें' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'गोपनीयता नीति' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - Question form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(qForm(page)); });

    test('HFN-MR-MC-030 | Question: empty submit shows required errors (Question, Name, Email, Country, consent, reCAPTCHA)', async ({ page }) => {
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
        test(`HFN-MR-MC-031 | Question: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = qForm(page);
            await qSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
            await fill(f, page);
            await qSubmit(f).click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(5);
        });
    }

    test('HFN-MR-MC-032 | Question: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = qForm(page);
        for (const [, fill] of Q_FIELDS) await fill(f, page);
        const before = await successCount(page);
        await qSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        expect(await successCount(page), 'no success message after submit').toBe(before);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-MR-MC-033 | Question: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="email"]').fill(value);
            await qSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const value of ['12345', '@@##$$']) {
        test(`HFN-MR-MC-034 | Question: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="name"]').fill(value);
            await qSubmit(f).click();
            await expect(H.errors(f).filter({ hasText: /कृपया वैध/ }).first()).toBeVisible();
        });
    }

    test('HFN-MR-MC-035 | Question: a question of only spaces is treated as empty', async ({ page }) => {
        const f = qForm(page);
        await f.locator('textarea[name="question"]').fill('     ');
        await qSubmit(f).click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
    });

    test('HFN-MR-MC-036 | Question: Country (देश) dropdown lists countries and allows selection', async ({ page }) => {
        const f = qForm(page);
        await f.getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'India', exact: true }).click();
        await expect(f.getByRole('combobox')).toContainText('India');
    });

    test('HFN-MR-MC-037 | Question: consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = qForm(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-MR-MC-038 | Question: उपयोग की शर्तें / गोपनीयता नीति open in a new tab (page loads, closed)', async ({ page }) => {
        const f = qForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'उपयोग की शर्तें' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'गोपनीयता नीति' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - other links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-MR-MC-040 | मार्गदर्शिका: text link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'http://theheartfulnessway.com/' }).first();
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-MR-MC-041 | मार्गदर्शिका: book-cover image link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.locator('a[href="http://theheartfulnessway.com/"]').filter({ has: page.locator('img') }).first();
        await H.scrollTo(link);
        // The cover image is lazy-loaded and shifts the layout once it arrives: wait for it, then re-centre the link.
        await expect.poll(() => link.locator('img').first().evaluate((img) => img.complete), { timeout: 15000 }).toBe(true);
        await page.waitForTimeout(500);
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/, { force: true });
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-MR-MC-042 | दाजीला भेटा: "चेतनेच्या उत्क्रांतीवरील ..." opens the magazine article (same tab)', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'चेतनेच्या उत्क्रांतीवरील त्यांचे लेखन वाचू शकता.' }));
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.org\/magazine\/evolution-of-consciousness|heartfulnessmagazine\.com\/evolution-of-consciousness/, { goBack: false });
        await expect(page.locator('h1').first()).toBeVisible();
    });

    test('HFN-MR-MC-043 | दाजीला भेटा: "www.daaji.org वर जा." opens daaji.org (new tab, page loads, closed)', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: 'www.daaji.org वर जा.' }));
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /daaji\.org/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-MR-MC-044 | संपर्क माहिती: "कृपया मीडिया रिलीज वाचा" - "मीडिया" links to the press-release PDF, which exists', async ({ page }) => {
        const link = page.locator('a[href$=".pdf" i]').first();
        await expect(link).toBeAttached({ timeout: 5000 });
        const r = await page.request.get(new URL(await link.getAttribute('href'), H.BASE_URL).href, { headers: { Range: 'bytes=0-1023' }, failOnStatusCode: false });
        expect([200, 206]).toContain(r.status());
    });

    test('HFN-MR-MC-045 | संपर्क सूचना: e-mail is a mailto: link', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'masterclass@heartfulness.org' }).first()).toHaveAttribute('href', 'mailto:masterclass@heartfulness.org');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
