// HFN no-no | Meditation Masterclass: 3 days x 25 language videos, registration form, "Ask a question" form, all links
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
// New tabs (videos, Terms, Privacy, daaji.org, guide book) are opened, verified and closed - the flow stays on the masterclass page.
// Positive form submissions are MANUAL (reCAPTCHA) - the suite never submits valid data to production.
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN no-no | 08 Masterclass - language videos, registration & question forms, links');

const PATH = 'masterclass/';
const DAYS = ['Day 1 (Relax. Meditate)', 'Day 2 (Rejuvenate. Simplify)', 'Day 3 (Connect)'];
const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Oriya', 'Gujarati', 'Nepali', 'Romanian',
    'Russian', 'French', 'German', 'Marathi', 'Persian', 'Danish', 'Finnish', 'Spanish', 'Italian', 'Malayalam',
    'Chinese', 'Portuguese (Brazil)', 'Assamese', 'Sign language', 'Portuguese (Portugal)', 'Thai']; // no-no: in-en list + Thai (26)

const regForm = (page) => page.locator('form').filter({ hasNot: page.locator('textarea[name="question"]') }).filter({ has: page.locator('input[name="email"]') }).first();
const qForm = (page) => page.locator('form').filter({ has: page.locator('textarea[name="question"]') }).first();
const langButton = (page, day) => page.getByRole('button', { name: 'VELG SPRÅK' }).nth(day);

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

// Language videos that YouTube reports as "This video is unavailable" (logged defects).
const UNAVAILABLE = { Italian: 'DEF-NONO-MC-1' };

/** "YouTube video ID" of a youtu.be / youtube.com link. */
const youtubeId = (href) => {
    const u = new URL(href);
    return u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v');
};

// ======================================================================================
test.describe('Masterclass - page', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-NONO-MC-001 | Page shows Schedule, Registration, guide book, Meet Daaji, Questions and Contact sections', async ({ page }) => {
        for (const h of ['Rute', 'Registrering', 'Guideboken', 'Møt Daaji', 'Spørsmål', 'Kontaktinformasjon']) {
            await expect(page.getByRole('heading', { name: h }).first()).toBeAttached();
        }
        await expect(page.getByRole('button', { name: 'VELG SPRÅK' })).toHaveCount(3);
    });

    test('HFN-NONO-MC-002 | "Read more" scrolls to the masterclass description anchor', async ({ page }) => {
        await page.getByRole('link', { name: 'Les mer' }).first().click();
        await expect(page).toHaveURL(/\/no-no\/masterclass\/#row_one$/);
        expect(await page.evaluate(() => !!document.getElementById('row_one')), 'anchor target #row_one exists').toBe(true);
    });

    DAYS.forEach((day, d) => {
        test(`HFN-NONO-MC-00${3 + d} | ${day}: "SELECT YOUR LANGUAGE" opens the list of all ${LANGUAGES.length} languages, closes on outside click`, async ({ page }) => {
            const list = await openLanguageList(page, d);
            expect(await list.allInnerTexts()).toEqual(LANGUAGES);
            await page.mouse.click(5, 5);
            await expect(list).toHaveCount(0);
        });
    });
});

// ======================================================================================
// Language videos. To keep the run short only 3 videos are OPENED in a tab (one per day);
// every one of the 75 links is still checked for availability, quickly and without opening tabs (HFN-NONO-MC-050).
const OPEN_IN_TAB = [[0, 'English'], [1, 'Hindi'], [2, 'Tamil']];

/** Is a YouTube video available? (YouTube oEmbed answers 200 for available videos, 401/404 otherwise.) */
async function youtubeAvailable(request, href) {
    const r = await request.get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(href)}`, { failOnStatusCode: false, timeout: 30000 }).catch(() => null);
    return r ? r.status() : 0;
}

test.describe('Masterclass - language videos', () => {
    test.beforeEach(async ({ page }) => {
        if (!/\/no-no\/masterclass/.test(page.url())) await H.openPage(page, PATH); // stay on the page between videos
    });

    test(`HFN-NONO-MC-050 | All ${DAYS.length * LANGUAGES.length} language video links (3 days x ${LANGUAGES.length}) point to available videos (checked without opening tabs) [DEF-NONO-MC-1]`, async ({ page }) => {
        const unavailable = [];
        for (let d = 0; d < DAYS.length; d++) {
            const list = await openLanguageList(page, d);
            const links = await list.evaluateAll((as) => as.map((a) => ({ lang: a.innerText.trim(), href: a.href, target: a.target })));
            expect(links.map((l) => l.lang)).toEqual(LANGUAGES);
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
        // Known defect DEF-NONO-MC-1: the 3 Italian videos are unavailable. Anything else unavailable is a NEW failure.
        const unexpected = unavailable.filter((u) => !UNAVAILABLE[u.lang]);
        expect(unexpected, 'NEW unavailable language videos').toEqual([]);
        if (unavailable.length) H.knownDefect(test, 'DEF-NONO-MC-1', 'Italian masterclass videos show "This video is unavailable" on YouTube');
        expect(unavailable, 'all language videos should be available').toEqual([]);
    });

    OPEN_IN_TAB.forEach(([d, lang]) => {
        const day = DAYS[d];
        {
            const id = `HFN-NONO-MC-${d + 1}${String(LANGUAGES.indexOf(lang) + 1).padStart(2, '0')}`;
            const defect = UNAVAILABLE[lang];
            test(`${id} | ${day} > ${lang} video opens in a new tab (right video, available, tab closed)${defect ? ` [${defect}]` : ''}`, async ({ page }) => {
                if (defect) H.knownDefect(test, defect, `${lang} masterclass videos show "This video is unavailable" on YouTube`);
                const list = await openLanguageList(page, d);
                const link = list.filter({ hasText: new RegExp(`^${H.esc(lang)}$`) }).first();
                const href = await link.evaluate((a) => a.href); // browser-encoded URL (raw href can contain spaces)
                await expect(link).toHaveAttribute('target', '_blank');
                if (/\.mp4(\?|$)/i.test(href)) {
                    // Hosted video file (Chinese): the file must exist (only the first KB is requested).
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
                await expect(page).toHaveURL(/\/no-no\/masterclass/); // flow continues on the masterclass page
            });
        }
    });
});

// ======================================================================================
test.describe('Masterclass - Registration form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(regForm(page)); });

    test('HFN-NONO-MC-010 | Registration: empty submit shows required errors (Name, Email, consent, reCAPTCHA)', async ({ page }) => {
        const f = regForm(page);
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(4);
    });

    const REG_FIELDS = [
        ['Navn', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['E-post', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Terms consent checkbox', (f) => f.getByRole('checkbox').nth(1).check()],
    ];
    for (const [name, fill] of REG_FIELDS) {
        test(`HFN-NONO-MC-011 | Registration: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('button[type="submit"]').click();
            await expect.poll(() => H.requiredErrors(f).count()).toBe(4);
            await fill(f);
            await f.locator('button[type="submit"]').click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(3);
        });
    }

    test('HFN-NONO-MC-012 | Registration: "Currently practicing Heartfulness" is optional and toggles', async ({ page }) => {
        const f = regForm(page);
        const cb = f.getByRole('checkbox').first();
        await cb.check();
        await expect(cb).toBeChecked();
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count(), { message: 'optional checkbox must not clear any error' }).toBe(4);
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-NONO-MC-013 | Registration: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = regForm(page);
        for (const [, fill] of REG_FIELDS) await fill(f);
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(/thank you|submitted successfully|registered/i)).toHaveCount(0);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc@@domain.com', 'abc def@domain.com']) {
        test(`HFN-NONO-MC-014 | Registration: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="email"]').fill(value);
            await f.locator('button[type="submit"]').click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    test('HFN-NONO-MC-015 | Registration: valid email is accepted', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="email"]').fill('qa.automation+hfn@example.co.in');
        await f.locator('button[type="submit"]').click();
        await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(0);
    });

    for (const value of ['12345', '@@##$$', 'Test123']) {
        test(`HFN-NONO-MC-016 | Registration: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = regForm(page);
            await f.locator('input[name="name"]').fill(value);
            await f.locator('button[type="submit"]').click();
            await expect(H.errors(f).filter({ hasText: /gyldig|valid/i }).first()).toBeVisible();
        });
    }

    test('HFN-NONO-MC-017 | Registration: Name of only spaces is treated as empty', async ({ page }) => {
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('     ');
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.errors(f).count()).toBeGreaterThanOrEqual(4);
    });

    test('HFN-NONO-MC-018 | Registration: invalid name shows a readable message [DEF-NONO-MC-2]', async ({ page }) => {
        H.knownDefect(test, 'DEF-NONO-MC-2', 'Name validation reads "Vennligst skriv inn en gyldig Skriv inn navnet ditt." ("Please enter a valid Enter your name." - the field label is injected into the message)');
        const f = regForm(page);
        await f.locator('input[name="name"]').fill('12@@');
        await f.locator('button[type="submit"]').click();
        await expect(H.errors(f).filter({ hasText: /gyldig/ }).first()).toBeVisible();
        await expect(H.errors(f).filter({ hasText: /gyldig Skriv inn/ }), 'message must not repeat the field label').toHaveCount(0);
    });

    test('HFN-NONO-MC-019 | Field labels are spelled correctly ("Skriv inn e-postadressen din" - no-en has the typo "Enter you Email")', async ({ page }) => {
        await expect(page.getByText('Enter you Email')).toHaveCount(0);
        await expect(page.getByText('Skriv inn e-postadressen din').first()).toBeAttached();
    });

    test('HFN-NONO-MC-020 | Registration: Terms of Use / Privacy Policy open in a new tab (page loads, closed)', async ({ page }) => {
        const f = regForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'bruksvilkårene' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'personvernerklæringen' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - Question form', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); await H.scrollTo(qForm(page)); });

    test('HFN-NONO-MC-030 | Question: empty submit shows required errors (Question, Name, Email, Country, consent, reCAPTCHA)', async ({ page }) => {
        const f = qForm(page);
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
    });

    const Q_FIELDS = [
        ['Question', (f) => f.locator('textarea[name="question"]').fill('How do I start meditating? (automation check)')],
        ['Navn', (f) => f.locator('input[name="name"]').fill('Test Automation')],
        ['E-post', (f) => f.locator('input[name="email"]').fill('qa.automation@example.com')],
        ['Land', async (f, page) => { await f.getByRole('combobox').click(); await page.getByRole('option', { name: 'India', exact: true }).click(); }],
        ['Consent checkbox', (f) => f.getByRole('checkbox').check()],
    ];
    for (const [name, fill] of Q_FIELDS) {
        test(`HFN-NONO-MC-031 | Question: "${name}" is mandatory and its error clears once filled`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('button[type="submit"]').click();
            await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
            await fill(f, page);
            await f.locator('button[type="submit"]').click();
            await expect.poll(() => H.requiredErrors(f).count(), { message: `filling ${name} should clear exactly one error` }).toBe(5);
        });
    }

    test('HFN-NONO-MC-032 | Question: all fields filled except reCAPTCHA -> only the reCAPTCHA error remains', async ({ page }) => {
        const f = qForm(page);
        for (const [, fill] of Q_FIELDS) await fill(f, page);
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(1);
        await expect(page.getByText(/thank you|submitted successfully/i)).toHaveCount(0);
    });

    for (const value of ['plainaddress', 'abc@', '@domain.com', 'abc def@domain.com']) {
        test(`HFN-NONO-MC-033 | Question: invalid email "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="email"]').fill(value);
            await f.locator('button[type="submit"]').click();
            await expect(H.errors(f).filter({ hasText: H.MSG.invalidEmail })).toHaveCount(1);
        });
    }

    for (const value of ['12345', '@@##$$']) {
        test(`HFN-NONO-MC-034 | Question: invalid Name "${value}" is rejected`, async ({ page }) => {
            const f = qForm(page);
            await f.locator('input[name="name"]').fill(value);
            await f.locator('button[type="submit"]').click();
            await expect(H.errors(f).filter({ hasText: /gyldig|valid/i }).first()).toBeVisible();
        });
    }

    test('HFN-NONO-MC-035 | Question: a question of only spaces is treated as empty', async ({ page }) => {
        const f = qForm(page);
        await f.locator('textarea[name="question"]').fill('     ');
        await f.locator('button[type="submit"]').click();
        await expect.poll(() => H.requiredErrors(f).count()).toBe(6);
    });

    test('HFN-NONO-MC-036 | Question: Country dropdown lists countries and allows selection', async ({ page }) => {
        const f = qForm(page);
        await f.getByRole('combobox').click();
        expect(await page.getByRole('option').count()).toBeGreaterThan(100);
        await page.getByRole('option', { name: 'India', exact: true }).click();
        await expect(f).toContainText('India');
    });

    test('HFN-NONO-MC-037 | Question: consent checkbox can be checked and unchecked', async ({ page }) => {
        const cb = qForm(page).getByRole('checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        await cb.uncheck();
        await expect(cb).not.toBeChecked();
    });

    test('HFN-NONO-MC-038 | Question: Terms of Use / Privacy Policy open in a new tab (page loads, closed)', async ({ page }) => {
        const f = qForm(page);
        const terms = await H.verifyNewTab(page, f.getByRole('link', { name: 'bruksvilkårene' }), /heartfulness\.org\/.*terms/);
        expect(await H.loadStatus(page.request, terms)).toBeLessThan(400);
        const privacy = await H.verifyNewTab(page, f.getByRole('link', { name: 'personvernerklæringen' }), /heartfulness\.org\/.*privacy/);
        expect(await H.loadStatus(page.request, privacy)).toBeLessThan(400);
    });
});

// ======================================================================================
test.describe('Masterclass - other links', () => {
    test.beforeEach(async ({ page }) => { await H.openPage(page, PATH); });

    test('HFN-NONO-MC-040 | The guide book: text link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'http://theheartfulnessway.com/' }).first();
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-NONO-MC-041 | The guide book: book-cover image link opens The Heartfulness Way (new tab, page loads, closed)', async ({ page }) => {
        const link = page.locator('a[href="http://theheartfulnessway.com/"]').filter({ has: page.locator('img') }).first();
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /theheartfulnessway\.com|heartfulness\.org\/books\/the-heartfulness-way/, { force: true });
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-NONO-MC-042 | Meet Daaji: "evolution of consciousness." opens the magazine article (same tab)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'bevissthetens utvikling.' });
        await H.scrollTo(link);
        await H.verifySameTab(page, link, /heartfulness\.org\/magazine\/evolution-of-consciousness|heartfulnessmagazine\.com\/evolution-of-consciousness/, { goBack: false });
        await expect(page.locator('h1').first()).toBeVisible();
    });

    test('HFN-NONO-MC-043 | Meet Daaji: "www.daaji.org." opens daaji.org (new tab, page loads, closed)', async ({ page }) => {
        const link = page.getByRole('link', { name: 'www.daaji.org.' });
        await H.scrollTo(link);
        const url = await H.verifyNewTab(page, link, /daaji\.org/);
        expect(await H.loadStatus(page.request, url)).toBeLessThan(400);
    });

    test('HFN-NONO-MC-044 | Contact Info: "read" links to the press-release PDF, which exists', async ({ page }) => {
        // A PDF downloads in a headless browser, so the link target and the file itself are verified.
        // the Norwegian text links the PDF twice ("pressemeldingen" and "vennligst" - literally "please")
        const link = page.locator('a[href$=".pdf"]').filter({ hasText: /^\s*vennligst\s*$/i }).first();
        await H.scrollTo(link);
        await expect(link).toHaveAttribute('href', /\.pdf$/i);
        const r = await page.request.get(new URL(await link.getAttribute('href'), H.BASE_URL).href, { headers: { Range: 'bytes=0-1023' }, failOnStatusCode: false });
        expect([200, 206]).toContain(r.status());
    });

    test('HFN-NONO-MC-045 | Contact Info: e-mail is a mailto: link', async ({ page }) => {
        await expect(page.getByRole('link', { name: 'masterclass@heartfulness.org' })).toHaveAttribute('href', 'mailto:masterclass@heartfulness.org');
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
