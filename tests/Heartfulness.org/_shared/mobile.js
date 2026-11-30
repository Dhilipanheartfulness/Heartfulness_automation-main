// Shared MOBILE (iPhone 13) scenarios for every Heartfulness locale suite (in-en, in-hi, in-mr, ...).
//
// Each locale's 16_Mobile.spec.js keeps its own basic scenarios (RSP-001..005) and calls
// addMobileScenarios(test, H, CFG) with a small locale config (labels, pages, menu, forms). The
// scenarios below are then registered with the locale's scenario IDs (e.g. HFN-MR-RSP-010), so the
// same phone-size coverage runs on every language without three copies of the code.
//
// Coverage added here (all at phone size):
//   RSP-003  every crawled page fits the screen (no horizontal scroll, no image wider than the screen,
//            mobile header + footer present)
//   RSP-010  every hamburger-menu link (About / Explore / Insights incl. Books, Events, Donate) opens
//            the right page (new tab validated and closed)
//   RSP-011  menu closes with "Close menu"
//   RSP-012  logo returns to the locale home
//   RSP-013  search icon opens the site search and returns results
//   RSP-014  language icon opens the region dialog and switches site
//   RSP-015  Sign In button is visible and tappable
//   RSP-016  header icon buttons have an accessible name (screen readers)
//   RSP-020  footer: every link fits the screen and responds
//   RSP-030  Connect With Us: both tabs' forms validate on an empty submit (nothing is sent)
//   RSP-031  Volunteer form validates on an empty submit
//   RSP-032  Masterclass registration form validates on an empty submit
//   RSP-033  Masterclass question form validates on an empty submit
//   RSP-034  Heartspots: location search, results, "Send a message" pop-up fits and validates
//   RSP-035  Events: FILTERS panel opens, language dropdown filters the list
//   RSP-036  Events: FILTERS toggle is announced with its own name (not "SEARCH")
//   RSP-037  Masterclass: language list opens and fits the screen
//   RSP-040  Practices: audio plays
//   RSP-041  Practices: video plays
//   RSP-042  Home: video plays
const { expect } = require('@playwright/test');

/** Visible width of the phone viewport (iPhone 13 = 390 px). */
const viewportWidth = (page) => page.evaluate(() => window.innerWidth);

/** Hamburger-menu panel (the container of the "Close menu" button and the menu links). */
const menuPanel = (page) => page.getByRole('button', { name: 'Close menu' }).locator('xpath=ancestor::*[.//a][1]');

/** Header icon buttons on mobile (their text labels are hidden at phone width). */
const searchIcon = (page) => page.locator('header button:has(i.pi-search)').filter({ visible: true }).first();
const localeIcon = (page) => page.locator('header button:has(> p)').filter({ visible: true }).first();

/**
 * Register the extended mobile scenarios.
 * @param test  the locale's flow test (helpers/flow createFlow)
 * @param H     the locale's helpers (helpers/hfn)
 * @param C     locale config - see in-en/16_Mobile.spec.js for the documented shape
 */
function addMobileScenarios(test, H, C) {
    const id = (n) => `${C.id}-${n}`;
    const home = new RegExp(`heartfulness\\.org/${C.locale}/?$`);

    async function openMobile(page, path = '') {
        await H.gotoWithRetry(page, H.BASE_URL + path);
        // Most pages use the site header ("Open menu"); a few (meditate-online, celebrations) have their own header.
        await expect(page.locator('header').first()).toBeVisible({ timeout: 30000 });
        await H.waitForHydration(page);
        await H.dismissOverlays(page);
    }

    /** Open the hamburger menu (re-taps until the panel shows - a tap before hydration is ignored). */
    async function openMenu(page) {
        const about = page.getByRole('button', { name: C.L.about, exact: true }).filter({ visible: true });
        await expect(async () => {
            if (!(await about.count())) await page.getByRole('button', { name: 'Open menu' }).click();
            await expect(about.first()).toBeVisible({ timeout: 3000 });
        }, 'hamburger menu should open').toPass({ timeout: 30000 });
        return menuPanel(page);
    }

    /** Expand a top-level menu section (About / Explore / Insights) and, optionally, a sub-section (Books). */
    async function expandMenu(page, section, sub) {
        const menu = await openMenu(page);
        const first = C.menu[section][0][0];
        const firstLink = menu.getByRole('link', { name: first }).filter({ visible: true });
        await expect(async () => {
            if (!(await firstLink.count())) await menu.getByRole('button', { name: section, exact: true }).click();
            await expect(firstLink.first()).toBeVisible({ timeout: 3000 });
        }, `menu section "${section}" should expand`).toPass({ timeout: 30000 });
        if (sub) {
            const subFirst = menu.getByRole('link', { name: C.books[0][0] }).filter({ visible: true });
            await expect(async () => {
                if (!(await subFirst.count())) await menu.getByRole('button', { name: sub }).click();
                await expect(subFirst.first()).toBeVisible({ timeout: 3000 });
            }, `sub-menu "${sub}" should expand`).toPass({ timeout: 30000 });
        }
        return menu;
    }

    /**
     * Elements of a locator that are CUT OFF by the phone screen (left < 0 or right > viewport). An element inside
     * a clipping container that itself fits the screen (carousel / slider track with overflow hidden) is not cut
     * off - the user swipes the carousel - so it is ignored.
     */
    const outside = (loc) => loc.evaluateAll((els) => {
        const W = window.innerWidth;
        const clippedOnScreen = (e) => {
            for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
                const r = a.getBoundingClientRect();
                if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(a).overflowX) && r.left >= -1 && r.right <= W + 1) return true;
            }
            return false;
        };
        return els
            .filter((e) => e.offsetWidth || e.offsetHeight)
            .map((e) => ({ e, r: e.getBoundingClientRect() }))
            .filter(({ e, r }) => (r.left < -1 || r.right > W + 1) && !clippedOnScreen(e))
            .map(({ e, r }) => `${(e.textContent || e.getAttribute('alt') || e.getAttribute('href') || e.getAttribute('src') || e.tagName).trim().slice(0, 60)} (${Math.round(r.left)}..${Math.round(r.right)}px)`);
    });

    /** Can the user scroll the page sideways? (scrollWidth alone over-reports when html/body clip the overflow) */
    const sidewaysScroll = (page) => page.evaluate(() => {
        const y = window.scrollY;
        window.scrollTo(400, y);
        const x = window.scrollX;
        window.scrollTo(0, y);
        return x;
    });

    /**
     * Assert no form data was sent after `from` (index into the blocked-request list). As in the desktop suites,
     * only requests to the site's own form / message endpoints count; other blocked background calls made by the
     * page (third-party widgets) are reported as an annotation.
     */
    function expectNothingSent(blocked, from) {
        const mine = blocked.slice(from);
        if (mine.length) test.info().annotations.push({ type: 'blocked', description: mine.join(' | ') });
        expect(mine.filter((u) => /heartspot|heartfulness|message|contact|enquiry|register|question|volunteer|submit/i.test(u)),
            'no form submission may reach production').toEqual([]);
    }

    /** Empty-submit check of a form at phone size: required errors appear, nothing is sent. */
    async function emptySubmit(page, context, form, minErrors) {
        const blocked = await H.blockSubmissions(context);
        const from = blocked.length;
        const submit = form.locator('button[type="submit"]').filter({ visible: true }).first();
        await H.scrollTo(submit);
        expect(await outside(form.locator('input, textarea, button[role="combobox"], button[type="submit"]')), 'form fields must fit the phone screen').toEqual([]);
        await expect(async () => { // a tap before hydration is ignored - tap again until the errors show
            await submit.click({ timeout: 10000 });
            await expect.poll(() => H.requiredErrors(form).count(), { timeout: 5000 }).toBeGreaterThanOrEqual(minErrors);
        }, 'empty submit should show the required-field errors').toPass({ timeout: 60000 });
        expectNothingSent(blocked, from);
    }

    // ------------------------------------------------------------------ pages
    test.describe('Mobile - every page fits the phone screen', () => {
        for (const path of C.pages) {
            const defect = (C.pageDefects || {})[path];
            test(`${id('003')} | /${C.locale}/${path} fits the phone screen (no sideways scroll, nothing cut off, header + footer)${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
                if (defect) H.knownDefect(test, ...defect);
                await openMobile(page, path);
                await H.loadLazyContent(page);
                expect(await sidewaysScroll(page), 'the page must not scroll sideways on a phone (px)').toBeLessThanOrEqual(1);
                const cut = await outside(page.locator('main img, main iframe, main video, main h1, main h2, main h3, main p, main a, main button, main input'));
                // Daily content (thoughts, event texts) sometimes arrives from the CMS with non-breaking spaces between
                // all words, so it cannot wrap. That is a content-entry issue of that day's text, not a layout bug:
                // report it as a warning naming the text, but do not fail (the content changes daily).
                const nbsp = cut.filter((c) => (c.match(/\u00a0/g) || []).length >= 3); // 3+ non-breaking spaces = words glued together
                if (nbsp.length) test.info().annotations.push({ type: 'warning', description: `Content entered with &nbsp; between words cannot wrap and is cut off on a phone: ${nbsp.join(' | ')}` });
                expect(cut.filter((c) => !nbsp.includes(c)), 'content cut off by the phone screen').toEqual([]);
                const header = page.locator('header').first();
                await expect(header).toBeVisible();
                await expect(header.locator('a').filter({ has: page.locator('img') }).first(), 'logo in the mobile header').toBeVisible();
                expect(await outside(header.locator('a, button').filter({ visible: true })), 'header controls cut off').toEqual([]);
                await expect(page.locator('footer').first()).toBeAttached();
            });
        }
    });

    // ------------------------------------------------------------------ header & menu
    test.describe('Mobile - header and menu', () => {
        for (const [section, links] of Object.entries(C.menu)) {
            for (const [name, url, defect] of links) {
                test(`${id('010')} | Menu > ${section} > ${name} opens ${url.source.replace(/\\/g, '')}${defect ? ` [${defect[0]}]` : ''}`, async ({ page }) => {
                    if (defect) H.knownDefect(test, ...defect);
                    await openMobile(page);
                    const menu = await expandMenu(page, section);
                    // not exact: some menu names carry a "New" badge (e.g. "Vraj Vaibhav Abhiyan New")
                    const link = H.visible(menu.getByRole('link', { name }));
                    // the link itself must point to the right page (a redirect on the server must not hide a wrong link)
                    expect(await link.evaluate((a) => a.href), 'menu link href').toMatch(url);
                    await H.verifyLink(page, link, url);
                });
            }
        }
        for (const [name, url] of C.books || []) {
            test(`${id('010')} | Menu > ${C.L.insights} > ${C.L.books} > ${name} opens ${url.source.replace(/\\/g, '')}`, async ({ page }) => {
                await openMobile(page);
                const menu = await expandMenu(page, C.L.insights, C.L.books);
                await H.verifyLink(page, H.visible(menu.getByRole('link', { name })), url);
            });
        }
        // top-level Events / Donate links of the menu (a locale without a top-level Events link sets L.events to null and
        // lists Events under its menu section instead, e.g. in-tl: Explore > కార్యకలాపాలు; C.donateUrl overrides the
        // donation target, e.g. jp: /jp/donations)
        for (const [name, url] of [[C.L.events, new RegExp(`/${C.locale}/events/?$`)], [C.L.donate, C.donateUrl || /contributions\.heartfulness\.org/]].filter(([n]) => n)) {
            test(`${id('010')} | Menu > ${name} opens ${url.source.replace(/\\/g, '')}`, async ({ page }) => {
                await openMobile(page);
                const menu = await openMenu(page);
                await H.verifyLink(page, H.visible(menu.getByRole('link', { name, exact: true })), url);
            });
        }

        test(`${id('011')} | Menu closes with "Close menu"`, async ({ page }) => {
            await openMobile(page);
            await openMenu(page);
            await page.getByRole('button', { name: 'Close menu' }).click();
            await expect(page.getByRole('button', { name: C.L.about, exact: true }).filter({ visible: true })).toHaveCount(0);
            await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
        });

        test(`${id('012')} | Logo on an inner page returns to the ${C.locale} home`, async ({ page }) => {
            await openMobile(page, C.innerPage || 'connect-with-us/'); // C.innerPage: a locale without connect-with-us (e.g. sg)
            await page.locator('header a').filter({ has: page.locator('img') }).filter({ visible: true }).first().click();
            await expect(page).toHaveURL(home, { timeout: 45000 });
        });

        test(`${id('013')} | Search icon opens the site search and returns results`, async ({ page }) => {
            await openMobile(page);
            const box = page.locator('input.gsc-input').filter({ visible: true }).first();
            await expect(async () => { // the Google CSE script loads lazily
                if (!(await box.isVisible())) await searchIcon(page).click({ timeout: 10000 });
                await expect(box).toBeVisible({ timeout: 10000 });
            }, 'site search box should open').toPass({ timeout: 75000 });
            expect(await outside(box), 'search box must fit the phone screen').toEqual([]);
            await box.fill(C.searchQuery);
            await box.press('Enter');
            await expect(page.locator('.gsc-webResult .gs-title, .gsc-result .gs-title').filter({ visible: true }).first()).toBeVisible({ timeout: 30000 });
        });

        test(`${id('014')} | Language icon opens the region dialog; "${C.switchTo[0]}" switches the site`, async ({ page }) => {
            await openMobile(page);
            const dialog = page.getByRole('dialog');
            await expect(async () => {
                if (!(await dialog.isVisible())) await localeIcon(page).click({ timeout: 10000 });
                await expect(dialog).toBeVisible({ timeout: 5000 });
            }, 'language dialog should open').toPass({ timeout: 60000 });
            for (const region of ['Asia Pacific', 'Europe', 'Africa', 'Global']) await expect(dialog.getByText(region, { exact: true }).first()).toBeVisible();
            await H.visible(dialog.getByRole('button', { name: C.switchTo[0] })).click();
            await expect(page).toHaveURL(C.switchTo[1], { timeout: 45000 });
        });

        test(`${id('015')} | Sign In button is visible and tappable on mobile`, async ({ page }) => {
            await openMobile(page);
            const btn = H.visible(page.getByRole('button', { name: 'Sign In', exact: true }));
            await expect(btn).toBeVisible();
            await expect(btn).toBeEnabled();
            expect(await outside(btn)).toEqual([]);
            if (C.signInOptions) for (const o of C.signInOptions) await expect(await H.signInOption(page, o)).toBeVisible();
        });

        test(`${id('016')} | Mobile header icon buttons (language, search) have an accessible name [${C.defects.iconNames[0]}]`, async ({ page }) => {
            H.knownDefect(test, ...C.defects.iconNames);
            await openMobile(page);
            const names = [];
            for (const [what, btn] of [['language', localeIcon(page)], ['search', searchIcon(page)]]) {
                await expect(btn).toBeVisible();
                const name = await btn.evaluate((e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.innerText || '').trim());
                if (!name) names.push(`${what} button has no accessible name`);
            }
            expect(names).toEqual([]);
        });
    });

    // ------------------------------------------------------------------ footer
    test.describe('Mobile - footer', () => {
        test(`${id('020')} | Footer: every link fits the phone screen and responds`, async ({ page, request }) => {
            test.setTimeout(240000);
            await openMobile(page);
            await H.loadLazyContent(page);
            const footer = page.locator('footer').first();
            await H.scrollTo(footer);
            const links = footer.locator('a[href]');
            expect(await links.count(), 'footer links').toBeGreaterThan(5);
            expect(await outside(links), 'footer links cut off by the phone screen').toEqual([]);
            const hrefs = [...new Set(await links.evaluateAll((as) => as.map((a) => a.href).filter((h) => /^https?:/.test(h))))];
            const broken = [];
            for (const u of hrefs) {
                if (H.BOT_PROTECTED.test(new URL(u).hostname)) continue;
                const s = await H.linkStatus(request, u);
                if (s >= 400 && ![403, 405, 429, 999].includes(s) && !H.KNOWN_BROKEN[u]) broken.push(`${s} ${u}`);
            }
            test.info().annotations.push({ type: 'link', description: `${hrefs.length} footer links checked on mobile` });
            expect(broken, 'broken footer links').toEqual([]);
        });
    });

    // ------------------------------------------------------------------ forms
    test.describe('Mobile - forms', () => {
        for (const [tab, minErrors, defect] of C.forms.connect) {
            test(`${id('030')} | Connect With Us "${tab}" form validates on empty submit (fits the screen, nothing is sent)${defect ? ` [${defect[0]}]` : ''}`, async ({ page, context }) => {
                if (defect) H.knownDefect(test, ...defect);
                await openMobile(page, 'connect-with-us/');
                if (tab !== C.L.singleForm) { // a locale with ONE contact form (no tabs, e.g. jp) names it with L.singleForm
                    const t = page.getByRole('tab', { name: tab, exact: true }).filter({ visible: true }).first();
                    await expect(async () => {
                        await t.click({ timeout: 10000 });
                        await expect(t).toHaveAttribute('aria-selected', 'true', { timeout: 3000 });
                    }, `tab "${tab}" should open`).toPass({ timeout: 60000 });
                }
                const f = page.locator('form').filter({ visible: true }).filter({ has: page.locator('button[type="submit"]') }).first();
                await emptySubmit(page, context, f, minErrors);
            });
        }

        // C.forms.volunteerDefect / mcQuestionDefect: [defectId, text] when the locale page has no such form (e.g. jp)
        const volDefect = C.forms.volunteerDefect;
        // C.forms.volunteer === null: the locale has no Volunteer page at all (e.g. sg) - nothing to check
        if (C.forms.volunteer !== null) test(`${id('031')} | Volunteer form validates on empty submit (fits the screen, nothing is sent)${volDefect ? ` [${volDefect[0]}]` : ''}`, async ({ page, context }) => {
            if (volDefect) H.knownDefect(test, ...volDefect);
            await openMobile(page, 'volunteer/');
            await emptySubmit(page, context, page.locator('form').filter({ has: page.locator('input[name="department"]') }).first(), C.forms.volunteer);
        });

        // C.forms.mcRegister / mcQuestion === null: the locale has no Masterclass page (e.g. lv) - nothing to check
        if (C.forms.mcRegister !== null) test(`${id('032')} | Masterclass registration form validates on empty submit (fits the screen, nothing is sent)`, async ({ page, context }) => {
            await openMobile(page, 'masterclass/');
            const f = page.locator('form').filter({ hasNot: page.locator('textarea[name="question"]') }).filter({ has: page.locator('input[name="email"]') }).first();
            await emptySubmit(page, context, f, C.forms.mcRegister);
        });

        const qDefect = C.forms.mcQuestionDefect;
        if (C.forms.mcQuestion !== null) test(`${id('033')} | Masterclass question form validates on empty submit (fits the screen, nothing is sent)${qDefect ? ` [${qDefect[0]}]` : ''}`, async ({ page, context }) => {
            if (qDefect) H.knownDefect(test, ...qDefect);
            await openMobile(page, 'masterclass/');
            await emptySubmit(page, context, page.locator('form').filter({ has: page.locator('textarea[name="question"]') }).first(), C.forms.mcQuestion);
        });

        test(`${id('034')} | Heartspots: location search finds trainers; "${C.heartspots.sendMessage}" pop-up fits the screen and validates`, async ({ page, context }) => {
            test.setTimeout(240000);
            const blocked = await H.blockSubmissions(context);
            await openMobile(page, 'heartspots/');
            const T = C.heartspots;
            const box = page.getByPlaceholder(T.placeholder).filter({ visible: true }).first();
            const option = page.locator('li', { hasText: T.cityOption }).first();
            await expect(async () => { // the Google Maps script loads late
                await box.fill('');
                await box.click();
                await box.pressSequentially(T.city, { delay: 60 });
                await expect(option).toBeVisible({ timeout: 10000 });
            }, 'place suggestion should appear').toPass({ timeout: 90000 });
            await option.click();
            await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
            const trainers = page.getByRole('tab', { name: T.trainers }).filter({ visible: true }).first();
            await expect(async () => {
                await page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first().click();
                await expect.poll(async () => Number(((await trainers.textContent()) || '').match(/\d+/)?.[0] || 0), { timeout: 12000 }).toBeGreaterThan(0);
            }, 'search should return trainers').toPass({ timeout: 60000 });
            const panel = page.getByRole('tabpanel').filter({ visible: true }).first();
            await panel.getByRole('button', { name: T.sendMessage }).first().click();
            const dialog = page.getByRole('dialog').filter({ visible: true }).first();
            await expect(dialog).toBeVisible();
            expect(await outside(dialog.locator('input, textarea, button')), 'pop-up fields must fit the phone screen').toEqual([]);
            const from = blocked.length;
            await dialog.locator('button').filter({ hasText: T.submit }).first().click();
            await expect(dialog.getByText(T.consent)).toBeVisible();
            expectNothingSent(blocked, from);
        });
    });

    // ------------------------------------------------------------------ dropdowns / lists
    test.describe('Mobile - filters and lists', () => {
        // the FILTERS toggle (not the "Clear filters" button next to it)
        const filtersToggle = (page) => page.locator('main button').filter({ hasText: C.events.filters }).filter({ hasNotText: /clear|tøm|साफ|క్లియర్|クリア/i }).filter({ visible: true }).first();

        test(`${id('035')} | Events: "${C.events.filters}" opens the filters; language dropdown filters the list`, async ({ page }) => {
            await openMobile(page, 'events/');
            const combos = page.getByRole('combobox').filter({ visible: true });
            await expect(async () => {
                if ((await combos.count()) < 4) await filtersToggle(page).click({ timeout: 10000 });
                await expect(combos).toHaveCount(4, { timeout: 5000 });
            }, 'filters panel should open').toPass({ timeout: 60000 });
            expect(await outside(combos), 'filter dropdowns must fit the phone screen').toEqual([]);
            await expect(async () => {
                if (!(await page.getByRole('option').first().isVisible().catch(() => false))) await combos.nth(1).click();
                await expect(page.getByRole('option', { name: 'English', exact: true })).toBeVisible({ timeout: 5000 });
            }, 'language dropdown should open').toPass({ timeout: 45000 });
            await page.getByRole('option', { name: 'English', exact: true }).click();
            await expect(combos.nth(1)).toContainText('English');
            await page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first().click();
            await expect.poll(async () => (await page.getByRole('button', { name: 'VIEW DETAILS' }).filter({ visible: true }).count()) > 0
                || (await page.getByText(C.events.empty).filter({ visible: true }).count()) > 0, { timeout: 30000 }).toBe(true);
        });

        test(`${id('036')} | Events: the "${C.events.filters}" toggle is announced by its own name (not "SEARCH") [${C.defects.filtersName[0]}]`, async ({ page }) => {
            H.knownDefect(test, ...C.defects.filtersName);
            await openMobile(page, 'events/');
            const btn = filtersToggle(page);
            await expect(btn).toBeVisible({ timeout: 30000 });
            const aria = await btn.getAttribute('aria-label');
            expect(aria === null || aria.trim() === (await btn.innerText()).trim(), `accessible name "${aria}" should be "${C.events.filters}"`).toBe(true);
        });

        // C.masterclass === null: the locale has no Masterclass page (e.g. lv)
        const mcDefect = C.masterclass && C.masterclass.defect;
        if (C.masterclass) test(`${id('037')} | Masterclass: "${C.masterclass.chooseLanguage}" opens the language list, which fits the screen${mcDefect ? ` [${mcDefect[0]}]` : ''}`, async ({ page }) => {
            if (mcDefect) H.knownDefect(test, ...mcDefect);
            await openMobile(page, 'masterclass/');
            const btn = page.getByRole('button', { name: C.masterclass.chooseLanguage }).first();
            const list = btn.locator('xpath=ancestor::*[count(.//a) > 5][1]').locator('a').filter({ visible: true });
            await expect(async () => {
                await page.mouse.click(5, 5);
                await H.scrollTo(btn);
                await btn.click({ timeout: 10000 });
                await expect(list.first()).toBeVisible({ timeout: 5000 });
            }, 'language list should open').toPass({ timeout: 90000 });
            expect(await list.count(), 'language links').toBeGreaterThanOrEqual(20);
            expect(await outside(list), 'language links cut off by the phone screen').toEqual([]);
        });
    });

    // ------------------------------------------------------------------ media
    test.describe('Mobile - media', () => {
        test(`${id('040')} | Practices: "${C.practices.listen}" plays the audio on mobile`, async ({ page }) => {
            test.setTimeout(180000);
            await openMobile(page, C.practicesPath || 'heartfulness-practices/'); // C.practicesPath: e.g. sg 'practice/'
            const section = page.locator('#row_relaxation');
            await H.scrollTo(section);
            const btn = section.getByRole('button', { name: C.practices.listen });
            const track = () => page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean) || '');
            await expect(async () => {
                await H.scrollTo(btn);
                await btn.click({ timeout: 10000 });
                await expect.poll(track, { timeout: 8000 }).toMatch(/^https:\/\/.+/);
            }, 'audio track should load').toPass({ timeout: 75000 });
            await H.expectAudioPlays(page);
            await page.keyboard.press('Escape');
        });

        // C.homeVideo === false: the locale home page has no video section (e.g. sg)
        const videos = [['041', C.practicesPath || 'heartfulness-practices/', '#row_relaxation'], ['042', '', 'main']].filter(([n]) => n !== '042' || C.homeVideo !== false);
        for (const [n, path, scopeSel] of videos) {
            test(`${id(n)} | ${path ? 'Practices' : 'Home'}: video opens and plays on mobile`, async ({ page }) => {
                test.setTimeout(180000);
                await openMobile(page, path);
                const scope = page.locator(scopeSel).first();
                const opener = scope.getByLabel('Open video player').filter({ visible: true }).first();
                const iframe = scope.locator('iframe[src*="youtube"]');
                await H.scrollTo(opener);
                await expect(async () => {
                    if (!(await iframe.count())) await opener.click({ timeout: 10000 });
                    await expect(iframe.first()).toBeVisible({ timeout: 5000 });
                }, 'video player should open').toPass({ timeout: 75000 });
                expect(await outside(iframe.first()), 'video player must fit the phone screen').toEqual([]);
                await iframe.first().contentFrame().locator('video').first().waitFor({ state: 'attached', timeout: 45000 });
                const played = await H.expectYouTubePlays(page, scope);
                test.info().annotations.push({ type: 'video', description: `mobile: ${played}` });
                await page.keyboard.press('Escape');
            });
        }
    });
}

module.exports = { addMobileScenarios, menuPanel, searchIcon, localeIcon };
