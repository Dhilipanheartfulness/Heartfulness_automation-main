// HFN ro | Meditation Masterclass: 3 days x 26 language videos, registration form, "Întrebări" (questions), all links
// Mirrors the in-en suite tests/Heartfulness.org/in-en/08_Masterclass.spec.js (scenario HFN-MC-xxx -> HFN-RO-MC-xxx).
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// New tabs (videos, Terms, Privacy, daaji.org, guide book) are opened, verified and closed - the flow stays on the page.
// Positive form submissions are MANUAL (reCAPTCHA) - H.blockSubmissions() makes sure nothing is ever submitted to production.
// ro specifics (verified on the live page, 27-Nov-2026): language button "SELECTAȚI LIMBA", 26 language entries with their own
// names, "CITEŞTE MAI MULT" -> #row_one, registration and question submit "TRIMITE". Unlike the contact form, the masterclass
// forms show ROMANIAN validation messages. The contact block has a broken "[masterclass@heartfulness.org" link [DEF-RO-BRK-1].
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN ro | 08 Masterclass - language videos, registration & question forms, links');

const PATH = 'masterclass/';
const DAYS = ['Day 1', 'Day 2', 'Day 3'];
// The language entries as the ro page shows them (27-Nov-2026) - 26 entries.
const LANGUAGES = ['Engleză', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Oriya', 'Gujarati', 'Nepaleză', 'Română', 'Rusă',
    'Franceză', 'Germană', 'Marathi', 'Persană', 'Daneză', 'Finlandeză', 'Spaniolă', 'Italiană', 'Malayalam', 'Chineză',
    'Portugheză (Brazilia)', 'Assameză', 'Limbajul semnelor', 'Portugheză (Portugalia)', 'Thailandeză'];
// Every language: [Romanian name, in-en name] - HFN-RO-MC-006 checks that each entry plays the same video as in-en.
const LANG_PAIRS = [
    ['Engleză', 'English'], ['Hindi', 'Hindi'], ['Gujarati', 'Gujarati'], ['Nepaleză', 'Nepali'], ['Română', 'Romanian'],
    ['Rusă', 'Russian'], ['Franceză', 'French'], ['Germană', 'German'], ['Marathi', 'Marathi'], ['Persană', 'Persian'],
    ['Daneză', 'Danish'], ['Finlandeză', 'Finnish'], ['Spaniolă', 'Spanish'], ['Italiană', 'Italian'], ['Malayalam', 'Malayalam'],
    ['Chineză', 'Chinese'], ['Portugheză (Brazilia)', 'Portuguese (Brazil)'], ['Assameză', 'Assamese'],
];
// Validation messages of the masterclass forms (Romanian - the contact form shows English ones).
const MC_REQUIRED = 'Acest câmp este obligatoriu';
const MC_EMAIL = 'Te rugăm să introduci un email valid';
const MC_NAME = /Te rugăm să introduci un/;
const required = (f) => H.errors(f).filter({ hasText: MC_REQUIRED });
const REG_SUBMIT = 'TRIMITE';
const Q_SUBMIT = 'TRIMITE';
const NO_SUCCESS = /mulțumim|succes|thank you|submitted successfully|registered/i;
// The page body may already contain one of these words, so a submit is checked for NO NEW success text.
const successCount = (page) => page.getByText(NO_SUCCESS).filter({ visible: true }).count();
// Submit buttons carry aria-label="Submit" (accessible name); match their visible text instead.
const regSubmit = (f) => f.locator('button[type="submit"]').filter({ hasText: REG_SUBMIT });
const qSubmit = (f) => f.locator('button[type="submit"]').filter({ hasText: Q_SUBMIT });

const regForm = (page) => page.locator('form').filter({ hasNot: page.locator('textarea[name="question"]') }).filter({ has: page.locator('input[name="email"]') }).first();
const qForm = (page) => page.locator('form').filter({ has: page.locator('textarea[name="question"]') }).first();
const langButton = (page, day) => page.getByRole('button', { name: 'SELECTAȚI LIMBA' }).nth(day);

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
const UNAVAILABLE = { 'Italiană': 'DEF-RO-MC-3' }; // the in-en Italian videos (DEF-017)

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

    test('HFN-RO-MC-001 | Page shows Programa, Înregistrare, Ghidul, Cunoaște-l pe Daaji, Întrebări and Informații de contact sections', async ({ page }) => {
        for (const h of ['Programa', 'Înregistrare', 'Ghidul', 'Cunoaște-l pe Daaji', 'Întrebări', 'Informații de contact']) {
            await expect(page.getByRole('heading', { name: h, exact: true }).first()).toBeAttached();
        }
        await expect(page.getByRole('button', { name: 'SELECTAȚI LIMBA' })).toHaveCount(3);
    });

    test('HFN-RO-MC-002 | "CITEŞTE MAI MULT" (Read More) scrolls to the masterclass description anchor', async ({ page }) => {
        const link = H.visible(page.getByRole('link', { name: /^citeşte mai mult$/i }));
        const target = (await link.getAttribute('href')).replace('#', '');
        await link.click();
        await expect(page).toHaveURL(new RegExp(`/ro/masterclass/#${target}$`));
        expect(await page.evaluate((id) => !!document.getElementById(id), target), `anchor target #${target} exists`).toBe(true);
    });

    DAYS.forEach((day, d) => {
        test(`HFN-RO-MC-00${3 + d} | ${day}: "SELECTAȚI LIMBA" opens the list of all ${LANGUAGES.length} language entries, closes on outside click`, async ({ page }) => {
            const list = await openLanguageList(page, d);
            await expect(list).toHaveCount(LANGUAGES.length);
            await page.mouse.click(5, 5);
            await expect(list).toHaveCount(0);
        });
    });

    test('HFN-RO-MC-006 | Day 1: every language entry has its own correct name and plays that language’s video (same video as in-en) ', async ({ page, context }) => {
        // the in-en page is the reference: language name -> video
        const en = await context.newPage();
        await H.openPage(en, '../in-en/masterclass/');
        const enBtn = en.getByRole('button', { name: 'SELECT YOUR LANGUAGE' }).first();
        await expect(async () => { await enBtn.click({ timeout: 10000 }); await expect(enBtn.locator('xpath=ancestor::*[count(.//a) > 5][1]').locator('a').filter({ visible: true }).first()).toBeVisible({ timeout: 4000 }); }).toPass({ timeout: 60000 });
        const enMap = Object.fromEntries(await enBtn.locator('xpath=ancestor::*[count(.//a) > 5][1]').locator('a').evaluateAll((as) => as.map((a) => [a.textContent.trim(), a.href])));
        await en.close();
        const list = await openLanguageList(page, 0);
        const ruMap = Object.fromEntries(await list.evaluateAll((as) => as.map((a) => [a.textContent.trim().replace(/\s+/g, ' '), a.href])));
        const wrong = LANG_PAIRS.filter(([correct, enName]) => ruMap[correct] !== enMap[enName])
            .map(([correct, enName]) => `${correct}: ${ruMap[correct] ? 'plays ' + ruMap[correct].slice(-12) : 'no such entry'} (in-en ${enName}: ${String(enMap[enName]).slice(-12)})`);
        expect(wrong, 'ro language entries that are missing or play another language’s video').toEqual([]);
    });
});

// ======================================================================================
// Language videos. To keep the run short only 3 videos are OPENED in a tab (one per day);
// every one of the 78 links is still checked for availability, quickly and without opening tabs (HFN-RO-MC-050).
const OPEN_IN_TAB = [[0, 'Engleză'], [1, 'Hindi'], [2, 'Tamil']]; // English, Hindi, Tamil

/** Is a YouTube video available? (YouTube oEmbed answers 200 for available videos, 401/404 otherwise.) */
async function youtubeAvailable(request, href) {
    const r = await request.get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(href)}`, { failOnStatusCode: false, timeout: 30000 }).catch(() => null);
    return r ? r.status() : 0;
}

test.describe('Masterclass - language videos', () => {
    test.beforeEach(async ({ page }) => {
        if (!/\/ro\/masterclass/.test(page.url())) await H.openPage(page, PATH); // stay on the page between videos
    });

    test(`HFN-RO-MC-050 | All ${DAYS.length * LANGUAGES.length} language video links (3 days x ${LANGUAGES.length}) point to available videos (checked without opening tabs) [DEF-RO-MC-3]`, async ({ page }) => {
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
        // Known defect DEF-RO-MC-3: the 3 Italian videos (ro entry "Italiană") are unavailable. Anything else unavailable is a NEW failure.
        const unexpected = unavailable.filter((u) => !UNAVAILABLE[u.lang]);
        expect(unexpected, 'NEW unavailable language videos').toEqual([]);
        if (unavailable.length) H.knownDefect(test, 'DEF-RO-MC-3', 'The Italian masterclass videos of all 3 days ("Italiană") are unavailable on YouTube (removed / private): youtu.be/4wpwPdNoYZk, youtu.be/1VWxKzIEsI0, youtu.be/203DiTc0VI8 (same as in-en DEF-017)');
        expect(unavailable, 'all language videos should be available').toEqual([]);
    });

    OPEN_IN_TAB.forEach(([d, lang]) => {
        const day = DAYS[d];
        const id = `HFN-RO-MC-${d + 1}${String(LANGUAGES.indexOf(lang) + 1).padStart(2, '0')}`;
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
            await expect(page).toHaveURL(/\/ro\/masterclass/); // flow continues on the masterclass page
        });
    });
});

// ======================================================================================
test.describe('Masterclass - Registration form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(regForm(page)); });

    /** Submit until the validation has run (a click before hydration is ignored). */
    async function submitReg(f, min = 1) {
        await expect(async () => {
            await regSubmit(f).click({ timeout: 10000 });
            await expect.poll(() => H.errors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
        }).toPass({ timeout: 60000 });
    }

    test(`HFN-RO-MC-010 | Registration: empty submit shows "${MC_REQUIRED}" (Name, Email, consent, reCAPTCHA)`, async ({ page }) => {
        const f = regForm(page);
        await submitReg(f, 4);
        await expect.poll(() => required(f).count()).toBe(4);
    });

    const REG_FIELDS = [
        ['Name (Introduceți numele dvs.)', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['Email (Introdu adresa de e-mail)', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Terms consent checkbox', (f) => f.getByRole('checkbox').nth(1).check()],
    ];
    for (const [name, fill] of REG_FIELDS) {
        test(`HFN-RO-MC-011 | Registration: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = regForm(page);
            await submitReg(f, 4);
            await expect.poll(() => required(f).count()).toBe(4);
            await fill(f);
            await regSubmit(f).click();
            await expect.poll(() => required(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(3);
        });
    }

    test('HFN-RO-MC-012 | Registration: "În prezent practic meditația Heartfulness" (currently practising) is optional and toggles', async ({ page }) => {
        const f = regForm(page);
        const cb = f.getByRole('checkbox').first();
        await cb.check();
        await expect(cb).toBeChecked();
        await submitReg(f, 4);
        await expect.poll(() => required(f).count(), { message: 'optional checkbox must not clear any error' }).toBe(4);
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-RO-MC-013 | Registration: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = regForm(page);
        for (const [, fill] of REG_FIELDS) await fill(f);
        const before = await successCount(page);
        await submitReg(f, 1);
        await expect.poll(() => required(f).count()).toBe(1);
        expect(await successCount(page), 'no success message after submit').toBe(before);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com']) {
        test(`HFN-RO-MC-014 | Registration: invalid email "${value}" shows "${MC_EMAIL}"`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="email"]').fill(value);
            await submitReg(f);
            await expect(H.errors(f).filter({ hasText: MC_EMAIL })).toHaveCount(1);
        });
    }

    test('HFN-RO-MC-015 | Registration: valid email is accepted', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.ro');
        await submitReg(f);
        await expect(H.errors(f).filter({ hasText: MC_EMAIL })).toHaveCount(0);
    });

    for (const value of ['12345', '@@##$$', 'Test123']) {
        test(`HFN-RO-MC-016 | Registration: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="name"]').fill(value);
            await submitReg(f);
            await expect(H.errors(f).filter({ hasText: MC_NAME }).first()).toBeVisible();
        });
    }

    test('HFN-RO-MC-017 | Registration: Name of only spaces is treated as empty', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('     ');
        await submitReg(f, 4);
        await expect.poll(() => H.errors(f).count()).toBeGreaterThanOrEqual(4);
    });

    test('HFN-RO-MC-018 | Registration: invalid name shows a readable message [DEF-RO-MC-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-MC-1', 'Name validation reads "Te rugăm să introduci un Introduceți numele dvs.." (the field label "Introduceți numele dvs." is injected into the message, with a double full stop - same as in-en DEF-006)');
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('12@@');
        await submitReg(f);
        await expect(H.errors(f).filter({ hasText: /Introduceți numele dvs/ })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-RO-MC-018b | Registration: a name with Romanian diacritics (Ștefan) is accepted [DEF-RO-MC-5]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-MC-5', 'Masterclass registration rejects names with Romanian diacritics: "Ștefan" gives "Te rugăm să introduci un Introduceți numele dvs.." - visitors with ș / ț / ă / â / î in their name cannot register with it');
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('Ștefan');
        await submitReg(f);
        await expect(H.errors(f).filter({ hasText: MC_NAME })).toHaveCount(0, { timeout: 3000 });
    });

    test('HFN-RO-MC-019 | Field labels are spelled correctly ("Introdu adresa de e-mail")', async ({ page }) => {
        // in-en DEF-007 ("Enter you Email") - the Romanian label is correct.
        await expect(regForm(page).locator('label').filter({ hasText: 'Introdu adresa de e-mail' })).toHaveCount(1);
    });

    test('HFN-RO-MC-020 | Registration: Termenii de utilizare / Politica de confidențialitate open in a new tab (page loads, closed)', async ({ page }) => {
        const f = regForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'Termenii de utilizare' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'Politica de confidențialitate' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });

});

// ======================================================================================
test.describe('Masterclass - Question form', () => {
    test.beforeEach(async ({ page }) => {
        await H.openPage(page, PATH);
        await expect(qForm(page)).toBeAttached({ timeout: 30000 });
        await H.scrollTo(qForm(page));
    });

    /** Submit until the validation has run (a click before hydration is ignored). */
    async function submitQ(f, min = 1) {
        await expect(async () => {
            await qSubmit(f).click({ timeout: 10000 });
            await expect.poll(() => H.errors(f).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
        }).toPass({ timeout: 60000 });
    }

    test(`HFN-RO-MC-030 | Question: empty submit shows "${MC_REQUIRED}" (Question, Name, Email, Country, consent, reCAPTCHA)`, async ({ page }) => {
        const f = qForm(page);
        await submitQ(f, 6);
        await expect.poll(() => required(f).count()).toBe(6);
    });

    const Q_FIELDS = [
        ['Question (Scrieți întrebarea dvs.)', (f) => f.locator('textarea[name="question"]').fill('How do I start meditating? (automation check)')],
        ['Name (Introduceți numele dvs.)', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['Email (Introdu adresa de e-mail)', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Country (Țară)', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'Romania', exact: true }).click(); }],
        ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
    ];
    for (const [name, fill] of Q_FIELDS) {
        test(`HFN-RO-MC-031 | Question: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = qForm(page);
            await submitQ(f, 6);
            await expect.poll(() => required(f).count()).toBe(6);
            await fill(f, page);
            await qSubmit(f).click();
            await expect.poll(() => required(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(5);
        });
    }

    test('HFN-RO-MC-032 | Question: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = qForm(page);
        for (const [, fill] of Q_FIELDS) await fill(f, page);
        const before = await successCount(page);
        await submitQ(f, 1);
        await expect.poll(() => required(f).count()).toBe(1);
        expect(await successCount(page), 'no success message after submit').toBe(before);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-RO-MC-033 | Question: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="email"]').fill(value);
            await submitQ(f);
            await expect(H.errors(f).filter({ hasText: MC_EMAIL })).toHaveCount(1);
        });
    }

    for (const value of ['12345', '@@##$$']) {
        test(`HFN-RO-MC-034 | Question: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="name"]').fill(value);
            await submitQ(f);
            await expect(H.errors(f).filter({ hasText: MC_NAME }).first()).toBeVisible();
        });
    }

    test('HFN-RO-MC-035 | Question: a question of only spaces is treated as empty', async ({ page }) => {
        const f = qForm(page);
        await f.locator('textarea[name="question"]').fill('     ');
        await submitQ(f, 6);
        await expect.poll(() => required(f).count()).toBe(6);
    });

    test('HFN-RO-MC-036 | Question: Țară (Country) dropdown lists countries and allows selection', async ({ page }) => {
        const f = qForm(page);
        await f.getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'Romania', exact: true }).click();
        await expect(f.getByRole('combobox')).toContainText('Romania');
    });

    test('HFN-RO-MC-037 | Question: consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = qForm(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-RO-MC-038 | Question: Termenii de utilizare / Politica de confidențialitate open in a new tab (page loads, closed)', async ({ page }) => {
        const f = qForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'Termenii de utilizare' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'Politica de confidențialitate' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - other links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-RO-MC-040 | Ghidul: text link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'http://theheartfulnessway.com/' }).first();
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-RO-MC-041 | Ghidul: book-cover image link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.locator('a[href="http://theheartfulnessway.com/"]').filter({ has: page.locator('img') }).first();
        await H.scrollTo(link);
        // The cover image is lazy-loaded and shifts the layout once it arrives: wait for it, then re-centre the link.
        await expect.poll(() => link.locator('img').first().evaluate((img) => img.complete), { timeout: 15000 }).toBe(true);
        await page.waitForTimeout(500);
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/, { force: true });
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-RO-MC-042 | Cunoaște-l pe Daaji: "evolution of consciousness" link opens the magazine article (same tab)', async ({ page }) => {
        // the visible link of the ro page is "evoluția conștiinței"; matched by href
        const link = H.visible(page.locator('a[href*="evolution-of-consciousness"]'));
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.org\/magazine\/evolution-of-consciousness|heartfulnessmagazine\.com\/evolution-of-consciousness/, { goBack: false });
        await expect(page.locator('h1').first()).toBeVisible();
    });

    test('HFN-RO-MC-043 | Cunoaște-l pe Daaji: "daaji.org" links to daaji.org (page loads) and opens in a new tab [DEF-RO-MC-6]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-MC-6', 'Masterclass > Cunoaște-l pe Daaji: the "daaji.org" link has no target="_blank" - it opens daaji.org in the SAME tab and the visitor leaves the masterclass page (every other external link of the page opens a new tab)');
        const link = H.visible(page.getByRole('link', { name: 'daaji.org', exact: true }));
        await H.scrollTo(link);
        const href = await link.getAttribute('href');
        expect(href).toMatch(/daaji\.org/);
        expect(await H.loadStatus(page.request, href)).toBeLessThan(400); // the link itself works
        // Not clicked: clicking navigates away in the same tab (and daaji.org then crashed the test worker).
        await expect(link, 'external link should open in a new tab').toHaveAttribute('target', '_blank', { timeout: 3000 });
    });

    test('HFN-RO-MC-044 | Informații de contact: "media release" links to the press-release PDF, which exists', async ({ page }) => {
        const link = page.locator('a[href$=".pdf" i]').first();
        await expect(link).toBeAttached({ timeout: 5000 });
        const r = await page.request.get(new URL(await link.getAttribute('href'), H.BASE_URL).href, { headers: { Range: 'bytes=0-1023' }, failOnStatusCode: false });
        expect([200, 206]).toContain(r.status());
    });

    test('HFN-RO-MC-045 | Informații de contact: e-mail is a mailto: link', async ({ page }) => {
        // exact: the malformed "[masterclass@heartfulness.org" link (DEF-RO-BRK-1, MC-046) also contains the address
        await expect(page.getByRole('link', { name: 'masterclass@heartfulness.org', exact: true }).first()).toHaveAttribute('href', 'mailto:masterclass@heartfulness.org');
    });

    test('HFN-RO-MC-046 | Informații de contact: no link points to a malformed address ("[masterclass@heartfulness.org") [DEF-RO-BRK-1]', async ({ page }) => {
        H.knownDefect(test, 'DEF-RO-BRK-1', 'The masterclass contact block has a link "[masterclass@heartfulness.org" whose href is the text itself (no mailto:, leading "[") - it opens /ro/masterclass/[masterclass@heartfulness.org, a 404 page');
        await expect(page.locator('a[href^="["]')).toHaveCount(0, { timeout: 3000 });
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
