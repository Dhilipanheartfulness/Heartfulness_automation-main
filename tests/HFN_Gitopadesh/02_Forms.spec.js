// HFN Gitopadesh | 02 Registration forms - every field validation, practitioner ID / years, price per option, currency by
// country, languages, age / batch / schedule / time. NOTHING is registered here: the final submit request is blocked (gito.openForm).
const { expect } = require('@playwright/test');
const G = require('./gito');
const { H, C, T, KD } = G;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HFN Gitopadesh | 02 Forms');
test.use({ actionTimeout: 15000 });

const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const nameFields = (c) => (c.parent ? ['first_name_parent', 'last_name_parent'] : []).concat(['first_name', 'last_name']);

for (const c of C.COURSES) {
    const F = (n) => `GITO-${c.code}-F${String(n).padStart(2, '0')}`;

    test.describe(c.name, () => {
        test.beforeEach(async ({ page }) => { await G.openForm(page, c); });

        test(T(F(1)), async ({ page }) => {
            const jsErrors = [];
            const onErr = (e) => jsErrors.push(e.message.split('\n')[0]);
            page.on('pageerror', onErr);
            try {
                const res = await G.openForm(page, c);
                expect(res.status()).toBe(200);
                await expect(page.getByRole('heading', { name: c.name, exact: true }).first()).toBeVisible();
                await expect(page.getByRole('heading', { name: new RegExp(H.esc(c.name) + '\\s*[–-]?\\s*Registration') })).toBeVisible();
                const body = flat(await page.locator('body').innerText());
                expect(body, 'audience').toMatch(new RegExp(H.esc(c.audience), 'i'));
                expect(body, 'languages offered').toMatch(new RegExp(H.esc(c.langText), 'i'));
                await expect(page.locator('#submit_gita')).toBeVisible();
                await page.waitForTimeout(1500);
                if (c.code === 'VD') H.knownDefect(test, ...KD('DEF-GITO-JS-1'));
                expect(jsErrors, 'JavaScript errors while the page loads').toEqual([]);
                await G.expectImages(page, test);
            } finally { page.off('pageerror', onErr); }
        });

        test(T(F(2)), async ({ page }) => {
            await G.submit(page);
            const shown = await G.shownErrors(page);
            const required = [...nameFields(c), 'whatsapp_number', 'email', 'country', 'state', 'city', 'are_you_a_hf', 'gender', 'age', ...G.CONSENTS];
            if (c.batch) required.push('batch');
            if (c.levels.length > 1) required.push('level'); // Prajña: no option preselected
            const missing = required.filter((f) => !/required/i.test(shown[f] || ''));
            expect(page.__gito.sent, 'nothing is sent').toEqual([]);
            // the summary under the button exists only on some forms (OBS-GITO-8)
            const summary = async () => { if (await G.err(page, 'submit_gita').count()) await expect(G.err(page, 'submit_gita')).toHaveText(/Please correct errors before submitting this form/); };
            if (c.code !== 'VD') await summary();
            expect(missing.filter((f) => !(c.code === 'VD' && f === 'gender')), `mandatory fields without a "required" message (shown: ${JSON.stringify(shown)})`).toEqual([]);
            if (c.code === 'VD') {
                H.knownDefect(test, ...KD('DEF-GITO-VD-1'));
                expect(missing, 'Gender has no "required" message').toEqual([]);
                await summary();
            }
        });

        test(T(F(3)), async ({ page }) => {
            const bad = [];
            for (const f of nameFields(c)) {
                await G.type(page, '#' + f, 'ram');
                expect(await page.locator('#' + f).inputValue(), `${f} upper case`).toBe('RAM');
                expect(await G.errText(page, f), `${f}: "ram"`).toBe('');
                for (const v of ['RAM1', 'R@M']) {
                    await G.type(page, '#' + f, v);
                    // either the field refuses the character as it is typed (first names) or it shows the message (last names)
                    const kept = await page.locator('#' + f).inputValue();
                    if (/[^A-Z ]/.test(kept) && !/Please enter a valid name/.test(await G.errText(page, f))) bad.push(`${f}=${v} (kept "${kept}")`);
                }
                await G.type(page, '#' + f, 'RAM');
                expect(await G.errText(page, f), `${f} valid again`).toBe('');
            }
            expect(bad, 'invalid names accepted').toEqual([]);
        });

        test(T(F(4)), async ({ page }) => {
            await G.pickSearchable(page, '#country_code', 'India', G.PHONE.India.code);
            const accepted = [];
            for (const v of ['abcdefghij', '123', '98765432101234']) {
                await G.type(page, '#whatsapp_number', v);
                const value = await page.locator('#whatsapp_number').inputValue();
                if (value && !/Please enter a valid mobile number/.test(await G.errText(page, 'whatsapp_number'))) accepted.push(v);
            }
            expect(accepted, 'invalid WhatsApp numbers accepted').toEqual([]);
            await G.type(page, '#whatsapp_number', G.PHONE.India.number);
            await expect(G.err(page, 'whatsapp_number')).toHaveText('');
            if (['VS', 'PR'].includes(c.code)) H.knownDefect(test, ...KD('DEF-GITO-UI-1'));
            await expect(page.getByText(/This WhatsApp Number can not be changed after registration/i).first()).toBeVisible({ timeout: 5000 });
        });

        test(T(F(5)), async ({ page }) => {
            const rejected = async (v) => {
                await G.type(page, '#email', v);
                return expect(G.err(page, 'email')).toHaveText(/Please enter a valid email id/, { timeout: 5000 }).then(() => true, () => false);
            };
            const accepted = [];
            for (const v of ['abc', 'abc@', 'abc@mail.c', 'abc@@mail.com']) if (!(await rejected(v))) accepted.push(v);
            expect(accepted, 'invalid e-mails accepted').toEqual([]);
            const email = G.testEmail(`${c.code}-case`);
            await G.type(page, '#email', email.toUpperCase());
            await expect(page.locator('#email')).toHaveValue(email);
            await expect(G.err(page, 'email')).toHaveText('', { timeout: 15000 });
            await expect(page.getByText(/This email can not be changed after registration/i).first()).toBeVisible();
            H.knownDefect(test, ...KD('DEF-GITO-EMAIL-1'));
            expect(await rejected('abc@mail'), '"abc@mail" (no domain ending) rejected').toBe(true);
        });

        test(T(F(6)), async ({ page }) => {
            await G.type(page, '#state', 'State 123');
            await expect(G.err(page, 'state')).toHaveText(/Please enter a valid state/);
            await G.type(page, '#city', 'City @@');
            await expect(G.err(page, 'city')).toHaveText(/Please enter a valid city/);
            await G.type(page, '#state', 'Telangana');
            await G.type(page, '#city', 'Hyderabad');
            await expect(G.err(page, 'state')).toHaveText('');
            await expect(G.err(page, 'city')).toHaveText('');
        });

        test(T(F(7)), async ({ page }) => {
            await G.type(page, '#country', 'Abcdxyz');
            await page.waitForTimeout(800); // the list closes after a short delay, then the value is checked
            await expect(G.err(page, 'country')).toHaveText(/Invalid country/i);
            await G.type(page, '#country_code', 'Abcdxyz');
            await page.waitForTimeout(800);
            await expect(G.err(page, 'country_code')).toHaveText(/Invalid country( code)?/i);
            await G.pickSearchable(page, '#country', 'India', /^India$/);
            await G.pickSearchable(page, '#country_code', 'India', G.PHONE.India.code);
            await expect(G.err(page, 'country')).toHaveText('');
            await expect(G.err(page, 'country_code')).toHaveText('');
        });

        test(T(F(8)), async ({ page }) => {
            const cur = async () => ({ INR: await page.locator('#currency-0').isChecked(), USD: await page.locator('#currency-1').isChecked(),
                INRshown: await page.locator('#currency-0_span').isVisible(), USDshown: await page.locator('#currency-1_span').isVisible() });
            await G.pickSearchable(page, '#country', 'India', /^India$/);
            await expect.poll(cur, { message: 'India -> INR only' }).toEqual({ INR: true, USD: false, INRshown: true, USDshown: false });
            await G.pickSearchable(page, '#country', 'United States', /^United States$/);
            await expect.poll(cur, { message: 'United States -> USD only' }).toEqual({ INR: false, USD: true, INRshown: false, USDshown: true });
            await G.pickSearchable(page, '#country', 'India', /^India$/);
            await expect.poll(cur, { message: 'back to India -> INR' }).toEqual({ INR: true, USD: false, INRshown: true, USDshown: false });
        });

        test(T(F(9)), async ({ page }) => {
            await expect(page.locator('#if_yes_hfn')).toBeHidden();
            await G.practitioner(page, true);
            await expect(page.locator('#if_yes_hfn2')).toBeVisible();
            expect(flat(await page.locator('#if_yes_hfn_label').innerText()), 'ID label').toMatch(/ID Number \(If yes\)\s*\*/);
            expect(flat(await page.locator('#if_yes_hfn2_label').innerText()), 'Years label').toMatch(/Years of Practice \(If yes\)\s*\*/);
            await G.type(page, '#if_yes_hfn', 'CVCVCV111');
            await G.type(page, '#if_yes_hfn2', '5');
            await G.practitioner(page, false);
            await expect(page.locator('#if_yes_hfn2')).toBeHidden();
            await G.practitioner(page, true);
            await expect(page.locator('#if_yes_hfn'), 'ID cleared after No').toHaveValue('');
            await expect(page.locator('#if_yes_hfn2'), 'Years cleared after No').toHaveValue('');
        });

        test(T(F(10)), async ({ page }) => {
            await G.practitioner(page, true);
            for (const v of C.HFN_ID_VALID) {
                await G.type(page, '#if_yes_hfn', v);
                expect(await G.errText(page, 'if_yes_hfn'), `ID ${v}`).toBe('');
            }
        });

        test(T(F(11)), async ({ page }) => {
            H.knownDefect(test, ...KD('DEF-GITO-HFN-1'));
            await G.practitioner(page, true);
            const accepted = [];
            for (const v of C.HFN_ID_INVALID) {
                await G.type(page, '#if_yes_hfn', v);
                if (!/Enter a valid HFN id/i.test(await G.errText(page, 'if_yes_hfn'))) accepted.push(v);
            }
            expect(accepted, 'IDs that are not 6 letters + 3 digits but were accepted').toEqual([]);
        });

        test(T(F(12)), async ({ page }) => {
            await G.practitioner(page, true);
            for (const v of ['0', '5', '10']) {
                await G.type(page, '#if_yes_hfn2', v);
                expect(await G.errText(page, 'if_yes_hfn2'), `years ${v}`).toBe('');
            }
            H.knownDefect(test, ...KD('DEF-GITO-HFN-2'));
            const accepted = [];
            for (const v of ['ab', '-5', '1.5', '100']) {
                await G.type(page, '#if_yes_hfn2', v);
                if (!/Enter a valid year/i.test(await G.errText(page, 'if_yes_hfn2'))) accepted.push(v);
            }
            expect(accepted, 'invalid years accepted').toEqual([]);
        });

        test(T(F(13)), async ({ page }) => {
            await G.fillValid(page, c, { hfn: { id: 'CVCVCV111', years: '5' } });
            for (const f of ['if_yes_hfn', 'if_yes_hfn2']) { await page.locator('#' + f).fill(''); }
            await G.submit(page);
            await expect(G.err(page, 'if_yes_hfn')).toHaveText(/required/i);
            await expect(G.err(page, 'if_yes_hfn2')).toHaveText(/required/i);
            expect(page.__gito.sent, 'nothing is sent').toEqual([]);
        });

        test(T(F(14)), async ({ page }) => {
            for (const l of c.levels) expect(flat(await page.locator(`#${l.id}_span`).innerText()), `option ${l.id}`).toMatch(l.label);
            const btn = page.locator('#submit_gita');
            if (c.levels.length > 1) {
                await G.radio(page, 'level-0');
                await expect(btn).toHaveValue('Register & Donate');
                await G.radio(page, 'level-1');
                await expect(btn).toHaveValue('Register & Pay');
            } else {
                await expect(page.locator(`#${c.levels[0].id}`), 'the only option is preselected').toBeChecked();
                await expect(btn).toHaveValue('Register & Pay');
            }
            if (c.langLevels) {
                for (const [lang, lvls] of Object.entries(c.langLevels)) {
                    await G.selectLanguage(page, lang);
                    await expect(page.locator(`#${c.levels[0].id}_span`), `${lang}: full course hidden`).toBeHidden();
                    for (const l of lvls) {
                        await expect(page.locator(`#${l.id}_span`)).toBeVisible();
                        expect(flat(await page.locator(`#${l.id}_span`).innerText()), `${lang} option ${l.id}`).toMatch(l.label);
                    }
                    await expect(page.locator(`#${lvls[0].id}`), `${lang}: first half preselected`).toBeChecked();
                    await G.selectLanguage(page, 'English');
                    await expect(page.locator(`#${c.levels[0].id}`), 'English: full course again').toBeChecked();
                }
            }
        });

        test(T(F(15)), async ({ page }) => {
            expect(await G.options(page, '#age')).toEqual(c.ages);
        });

        if (c.batch) test(T(F(16)), async ({ page }) => {
            test.setTimeout(480000);
            const dead = [];
            let combos = 0;
            for (const lang of c.languages || [null]) {
                if (lang) await G.selectLanguage(page, lang);
                for (const age of c.ages) {
                    await page.locator('#age').selectOption(age);
                    await page.waitForTimeout(200);
                    const batches = await G.options(page, '#batch');
                    if (!batches.length) { dead.push(`${lang || ''} ${age}: no batch`); continue; }
                    for (const b of batches) {
                        combos++;
                        await page.locator('#age').selectOption(age);
                        await G.chooseSchedule(page, c, { age, batch: b }).catch((e) => dead.push(`${lang || ''} ${age} ${b}: ${flat(e.message).slice(0, 120)}`));
                    }
                }
            }
            expect(combos, 'combinations checked').toBeGreaterThan(0);
            expect(dead, 'combinations without a schedule / time').toEqual([]);
        });

        if (c.languages) test(T(F(17)), async ({ page }) => {
            await expect(page.locator('input[name=language][value="English"]'), 'English preselected').toBeChecked();
            const visibleLang = () => page.locator('[id$="_lang"]').evaluateAll((es) => es.filter((e) => e.offsetWidth && e.textContent.trim()).map((e) => e.textContent.trim()));
            expect(await visibleLang(), 'English: no translated labels').toEqual([]);
            const problems = [];
            for (const lang of c.languages.filter((l) => l !== 'English').concat('English')) {
                await page.locator('#age').selectOption(c.ages[0]);
                await page.locator('#batch').selectOption((await G.options(page, '#batch'))[0]);
                await G.selectLanguage(page, lang);
                if ((await page.locator('#age').inputValue()) !== '' || (await page.locator('#batch').inputValue()) !== '') problems.push(`${lang}: age / batch not reset`);
                const t = await visibleLang();
                if (lang === 'English' && t.length) problems.push(`English still shows ${t.length} translated labels`);
                // a translation is in the language's own script - not plain ASCII
                if (lang !== 'English' && !t.some((x) => /[^\x00-\x7F]/.test(x))) problems.push(`${lang}: no translated labels`);
            }
            const known = c.code === 'SP' ? ['Malayalam: no translated labels'] : [];
            expect(problems.filter((p) => !known.includes(p))).toEqual([]);
            if (known.length) {
                H.knownDefect(test, ...KD('DEF-GITO-LANG-1'));
                expect(problems, 'Malayalam labels translated').toEqual([]);
            }
        });

        test(T(F(18)), async ({ page }) => {
            await G.fillValid(page, c);
            await G.tickConsents(page, false);
            await G.submit(page);
            for (const id of G.CONSENTS) await expect(G.err(page, id), id).toHaveText(/required/i);
            expect(page.__gito.sent, 'nothing is sent').toEqual([]);
        });

        test(T(F(19)), async ({ page }) => {
            await G.fillValid(page, c, { hfn: { id: 'CVCVCV111', years: '5' } });
            await G.submit(page);
            expect(await G.shownErrors(page), 'no error').toEqual({});
            await expect.poll(() => page.__gito.sent.length, { message: 'the registration request is sent (and blocked by the test)' }).toBeGreaterThan(0);
        });
    });
}

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
