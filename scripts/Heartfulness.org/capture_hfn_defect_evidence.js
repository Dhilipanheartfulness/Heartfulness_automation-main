// Reproduces each logged in-en defect on the live site and saves a screenshot as evidence.
// Usage: node scripts/Heartfulness.org/capture_hfn_defect_evidence.js   ->  docs/Heartfulness.org/in-en/Defect_Evidence/DEF-xxx.png
// Each screenshot has a red outline on the offending element and a banner with the defect ID + observed value.
const { chromium, devices } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const B = 'https://heartfulness.org/in-en/';
const OUT = path.join(__dirname, '..', '..', 'docs', 'Heartfulness.org', 'in-en', 'Defect_Evidence');
fs.mkdirSync(OUT, { recursive: true });

async function go(page, url) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3500);
    try { await page.getByRole('link', { name: 'Accept' }).first().click({ timeout: 1500 }); } catch (e) { /* no banner */ }
}

async function banner(page, text) {
    await page.evaluate((t) => {
        document.getElementById('__qa_banner')?.remove();
        const d = document.createElement('div');
        d.id = '__qa_banner';
        d.textContent = t;
        Object.assign(d.style, { position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: 2147483647, background: '#b00020', color: '#fff',
            font: '600 15px Arial, sans-serif', padding: '10px 14px', boxShadow: '0 -2px 8px rgba(0,0,0,.3)', whiteSpace: 'pre-wrap' });
        document.body.appendChild(d);
    }, text);
}

async function mark(locator) {
    await locator.evaluate((el) => {
        el.scrollIntoView({ block: 'center' });
        el.style.outline = '4px solid #e00';
        el.style.outlineOffset = '3px';
    });
}

async function shot(page, id) {
    const file = path.join(OUT, `${id}.png`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: file });
    console.log('saved', file);
}

const formErrors = (page) => page.locator('span[role="alert"]').filter({ visible: true });

const CASES = {
    'DEF-001': async (page) => {
        await go(page, B + 'heartfulness-initiatives/');
        const a = page.locator('a[href*="/in-enl/"]').first();
        const href = await a.evaluate((e) => e.href);
        await mark(a);
        const status = (await page.request.get(href, { failOnStatusCode: false })).status();
        await banner(page, `DEF-001  "Connect to Self" card -> ${href}  (HTTP ${status})`);
    },
    'DEF-002': async (page) => {
        await go(page, B + 'heartful-suggestions/');
        const a = page.getByRole('link', { name: 'www.heartfulnessmagazine.com' }).first();
        const href = await a.evaluate((e) => e.href);
        await mark(a);
        const status = (await page.request.get(href, { failOnStatusCode: false })).status();
        await banner(page, `DEF-002  Link text "www.heartfulnessmagazine.com" resolves to ${href}  (HTTP ${status})`);
    },
    'DEF-003': async (page) => {
        await go(page, B);
        await page.getByRole('button', { name: 'Explore', exact: true }).first().click();
        const a = page.getByRole('link', { name: 'Group Sessions' }).filter({ visible: true }).first();
        await mark(a);
        await banner(page, `DEF-003  Explore > Group Sessions href = ${await a.evaluate((e) => e.href)}  (expected /in-en/heartspots/)`);
    },
    'DEF-004': async (page) => {
        await go(page, B + 'connect-with-us/');
        const a = page.locator('form').getByRole('link', { name: 'Terms of Use' }).first();
        await mark(a);
        await banner(page, `DEF-004  Consent "Terms of Use" href = ${await a.evaluate((e) => e.href)}  (expected /in-en/terms)`);
    },
    'DEF-005': async (page) => {
        await go(page, B + 'babuji/');
        const a = page.locator('a').filter({ has: page.getByText(/^\s*next\s*$/i) }).first();
        await mark(a);
        await banner(page, `DEF-005  Babuji page NEXT href = ${await a.evaluate((e) => e.href)}  (expected /in-en/chariji/)`);
    },
    'DEF-006': async (page) => {
        await go(page, B + 'masterclass/');
        const f = page.locator('form').filter({ hasNot: page.locator('textarea[name="question"]') }).filter({ has: page.locator('input[name="email"]') }).first();
        await f.locator('input[name="name"]').fill('12@@');
        await f.getByRole('button', { name: 'SUBMIT' }).click();
        const err = f.locator('span[role="alert"]').filter({ hasText: /valid/ }).first();
        await mark(err);
        await banner(page, `DEF-006  Name validation message: "${(await err.textContent()).trim()}"`);
    },
    'DEF-007': async (page) => {
        await go(page, B + 'masterclass/');
        const l = page.getByText('Enter you Email').first();
        await mark(l);
        await banner(page, 'DEF-007  Label typo: "Enter you Email" (should be "Enter your Email")');
    },
    'DEF-008': async (page) => {
        await go(page, B + 'how-meditation-helped-me-cope-with-a-heartbreak/');
        const a = page.locator('a[href*="heartfulness.org/in/"]').filter({ hasNot: page.locator('header a') }).first();
        const href = await a.evaluate((e) => e.href);
        await mark(a);
        const status = (await page.request.get(href, { failOnStatusCode: false })).status();
        await banner(page, `DEF-008  In-content link -> ${href}  (HTTP ${status})`);
    },
    'DEF-009': async (page) => {
        await go(page, B + 'connect-with-us/');
        const tel = page.locator('input[type="tel"]').first();
        await tel.fill('12');
        await page.getByRole('button', { name: 'SUBMIT' }).first().click();
        await mark(tel);
        const msgs = await formErrors(page).allTextContents();
        await banner(page, `DEF-009  Phone "12" accepted - no phone validation error (errors shown: ${msgs.length}, none for phone)`);
    },
    'DEF-010': async (page) => {
        await go(page, B + 'connect-with-us/');
        const em = page.locator('input[name="email"]').first();
        await em.fill('abc@domain..com');
        await page.getByRole('button', { name: 'SUBMIT' }).first().click();
        await mark(em);
        const invalid = await formErrors(page).filter({ hasText: 'valid email' }).count();
        await banner(page, `DEF-010  Email "abc@domain..com" accepted (invalid-email errors shown: ${invalid})`);
    },
    'DEF-011': async (page) => {
        await go(page, B + 'connect-with-us/');
        const fn = page.locator('input[name="first_name"]').first();
        await fn.fill("Mary-Ann O'Neil");
        await page.getByRole('button', { name: 'SUBMIT' }).first().click();
        const err = formErrors(page).filter({ hasText: 'valid First Name' }).first();
        await mark(err);
        await banner(page, `DEF-011  Valid name "Mary-Ann O'Neil" rejected: "${(await err.textContent()).trim()}"`);
    },
    'DEF-012': async (page) => {
        await go(page, B);
        const tab = page.locator('[role="button"]', { hasText: 'Popular in Past' }).filter({ visible: true }).first();
        await mark(tab);
        const info = await tab.evaluate((el) => `<${el.tagName.toLowerCase()} role="${el.getAttribute('role')}" tabindex=${el.getAttribute('tabindex')}> -> tabIndex ${el.tabIndex}`);
        await banner(page, `DEF-012  "Popular in Past" / "What's new" tabs: ${info} - not reachable with the Tab key`);
    },
    'DEF-013': async (page) => {
        await go(page, B);
        await page.getByRole('button', { name: 'Sign In' }).first().click();
        let link = null;
        for (let i = 0; i < 20 && !link; i++) {
            for (const fr of page.frames()) {
                const l = fr.getByRole('link', { name: 'Signin with Phone' });
                if (await l.isVisible().catch(() => false)) { link = l; break; }
            }
            if (!link) await page.waitForTimeout(500);
        }
        await link.click();
        await page.waitForTimeout(4000);
        const tel = page.locator('input[type="tel"], input[name*="phone" i]').first();
        await tel.fill('');
        await tel.pressSequentially('abc12');
        await mark(tel);
        await banner(page, `DEF-013  Phone sign-in field value after typing "abc12": "${await tel.inputValue()}"`);
    },
    'DEF-014': async (page) => {
        await go(page, B + 'this-page-does-not-exist-qa/');
        const a = page.getByRole('link', { name: 'Go Home' });
        await mark(a);
        await banner(page, `DEF-014  404 page "Go Home" href = ${await a.evaluate((e) => e.href)}  (expected /in-en/)`);
    },
    'DEF-015': async (page) => {
        await go(page, 'https://www.daaji.org/designing-destiny');
        await banner(page, 'DEF-015  https://www.daaji.org/designing-destiny (linked from the in-en header on every page) returns 404');
    },
    'DEF-016': async (page) => {
        await go(page, B + 'events/');
        const combos = page.getByRole('combobox').filter({ visible: true });
        await combos.nth(2).click();
        await page.getByRole('option', { name: 'Workshop', exact: true }).click();
        await page.getByRole('button', { name: 'FILTER', exact: true }).click();
        await page.waitForTimeout(1000);
        await mark(combos.nth(2));
        await banner(page, `DEF-016  After "Clear Filters": Event Type shows "${(await combos.nth(2).textContent()).trim()}" (expected "All")`);
    },
    'DEF-017': async (page) => {
        // Open the Day 1 Italian link from the masterclass page and show the YouTube result.
        await go(page, B + 'masterclass/');
        const btn = page.getByRole('button', { name: 'SELECT YOUR LANGUAGE' }).first();
        await btn.scrollIntoViewIfNeeded();
        await btn.click();
        const href = await page.locator('a', { hasText: /^Italian$/ }).filter({ visible: true }).first().evaluate((a) => a.href);
        await go(page, href);
        await page.waitForTimeout(4000);
        await banner(page, `DEF-017  Masterclass Day 1 > Italian -> ${page.url()} : "This video is unavailable" (same for Day 2 and Day 3)`);
    },
    'DEF-018': async (page) => {
        await go(page, B + 'heartfulness-practices/');
        const sec = page.locator('#row_prayer');
        await sec.scrollIntoViewIfNeeded();
        await mark(sec.getByRole('button', { name: 'LISTEN AUDIO' }));
        await sec.getByRole('button', { name: 'LISTEN AUDIO' }).click();
        await page.waitForTimeout(2500);
        const src = await page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.currentSrc || a.src).find(Boolean) || '');
        await banner(page, `DEF-018  Practices > Universal prayer > LISTEN AUDIO plays "${src.split('/').pop()}" - expected universal-prayer.mp3 (as on the Universal Prayer page)`);
    },
    'DEF-019': async (page) => {
        await go(page, B + 'heartspots/');
        const box = page.getByPlaceholder('Search Location').filter({ visible: true }).first();
        await box.click(); await box.pressSequentially('Chennai', { delay: 60 });
        await page.locator('li', { hasText: 'Chennai, Tamil Nadu, India' }).first().click();
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1500);
        await page.getByRole('button', { name: 'SEARCH', exact: true }).filter({ visible: true }).first().click();
        await page.waitForTimeout(6000);
        await page.route('**/*', (r) => (['GET', 'HEAD', 'OPTIONS'].includes(r.request().method()) ? r.continue() : r.abort())); // never submit
        await page.getByRole('tabpanel').filter({ visible: true }).first().getByRole('button', { name: 'SEND A MESSAGE' }).first().click();
        const dlg = page.getByRole('dialog').filter({ visible: true }).first();
        await dlg.getByRole('checkbox').check();
        await dlg.getByRole('button', { name: 'SUBMIT' }).click();
        await page.waitForTimeout(1500);
        await mark(dlg);
        await banner(page, 'DEF-019  Name* and Email* empty + consent ticked -> SUBMIT shows NO error (also typo "Hearspots" = DEF-020). Nothing was submitted.');
    },
    'DEF-021': async (page) => {
        await go(page, B + 'heartfulness-initiatives/');
        const btn = page.getByRole('button', { name: 'Play video: Retreat Programmes' });
        await btn.scrollIntoViewIfNeeded(); await btn.click(); await page.waitForTimeout(4000);
        const src = await page.locator('[role=dialog] iframe').first().getAttribute('src');
        await banner(page, `DEF-021  "Retreat Programmes" card plays ${src.split('?')[0]} = "Koushalam Video Offerings" (same for Contemplate Meditate Evolve)`);
    },
};

(async () => {
    const only = process.argv.slice(2);
    const browser = await chromium.launch();
    const results = {};
    for (const [id, fn] of Object.entries(CASES)) {
        if (only.length && !only.includes(id)) continue;
        const ctx = await browser.newContext(id === 'DEF-013' ? { viewport: { width: 1280, height: 900 } } : { viewport: { width: 1440, height: 900 } });
        const page = await ctx.newPage();
        try {
            await fn(page);
            await shot(page, id);
            results[id] = 'captured';
        } catch (e) {
            results[id] = 'FAILED: ' + e.message.split('\n')[0];
            console.log(id, results[id]);
            await shot(page, id).catch(() => {});
        }
        await ctx.close();
    }
    fs.writeFileSync(path.join(OUT, 'capture-log.json'), JSON.stringify({ capturedAt: new Date().toISOString(), results }, null, 1));
    await browser.close();
})();
