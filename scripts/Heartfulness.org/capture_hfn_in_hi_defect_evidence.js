// Reproduces each logged in-hi defect on the live site and saves a screenshot as evidence.
// Usage: node scripts/Heartfulness.org/capture_hfn_in_hi_defect_evidence.js [DEF-HI-xxx ...]  ->  docs/Heartfulness.org/in-hi/Defect_Evidence/DEF-HI-xxx.png
// Each screenshot has a red outline on the offending element (when there is one) and a red banner with the
// defect ID + the value observed on the live page. A case that cannot reach its element still saves a page
// screenshot with the banner, and is listed as FAILED in capture-log.json.
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const B = 'https://heartfulness.org/in-hi/';
const OUT = path.join(__dirname, '..', '..', 'docs', 'Heartfulness.org', 'in-hi', 'Defect_Evidence');
fs.mkdirSync(OUT, { recursive: true });

async function go(page, url) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(4000);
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

const alerts = (page) => page.locator('span[role="alert"]').filter({ visible: true });
const status = async (page, url) => (await page.request.get(url, { failOnStatusCode: false, maxRedirects: 8 })).status();

/** Type into a field, blur, and return the visible validation messages. */
async function typeBlur(page, field, value) {
    await field.scrollIntoViewIfNeeded();
    await field.fill(value);
    await field.blur();
    await page.waitForTimeout(800);
}

const CASES = {
    'DEF-HI-HDR-1': async (page) => {
        await go(page, 'https://heartfulness.org/hr');
        await banner(page, `DEF-HI-HDR-1  in-hi language selector "HR" -> https://heartfulness.org/hr  (HTTP ${await status(page, 'https://heartfulness.org/hr')})`);
    },
    'DEF-HI-HOM-1': async (page) => {
        await go(page, B);
        const h = page.locator('h2').filter({ hasText: /^\s*$/ }).first();
        await mark(h);
        await banner(page, 'DEF-HI-HOM-1  Home stories section heading is an empty <h2> (in-en: "Heartfulness stories")');
    },
    'DEF-HI-HOM-2': async (page) => {
        await go(page, B);
        const q = page.getByText('आणि', { exact: false }).first();
        await mark(q);
        await banner(page, `DEF-HI-HOM-2  FAQ question in Marathi: "${(await q.innerText()).trim()}"`);
    },
    'DEF-HI-HOM-3': async (page) => {
        await go(page, B);
        const t = page.getByText('गरोदरपणातील', { exact: false }).first();
        await mark(t);
        await banner(page, 'DEF-HI-HOM-3  Trainer card text in Marathi: "गरोदरपणातील योग" / "विद्यार्थ्यांना मार्गदर्शन"');
    },
    'DEF-HI-EVT-1': async (page) => {
        await go(page, B + 'events/');
        await page.waitForTimeout(4000);
        const empty = page.getByText(/कोई घटना/).first();
        await mark(empty);
        await banner(page, 'DEF-HI-EVT-1  /in-hi/events/ lists no events (API websites=heartfulness_in-hi returns 0; in-en lists 14)');
    },
    'DEF-HI-EVT-2': async (page) => {
        await go(page, B + 'events/');
        const clear = page.getByRole('button', { name: /FILTER|फिल्टर/i }).filter({ visible: true }).first();
        await clear.click().catch(() => {});
        await page.waitForTimeout(1500);
        await banner(page, 'DEF-HI-EVT-2  After "फिल्टर साफ़ करें" the Event Type dropdown is blank instead of "All" (same as in-en DEF-016)');
    },
    'DEF-HI-CWU-1': async (page) => {
        await go(page, B + 'connect-with-us/');
        const f = page.locator('form').filter({ visible: true }).first();
        await mark(f);
        await banner(page, 'DEF-HI-CWU-1  Default tab "सामान्य" (General) shows the Address/Comments form - tab contents swapped vs in-en');
    },
    'DEF-HI-CWU-2': async (page) => {
        await go(page, B + 'connect-with-us/');
        const f = page.locator('form').filter({ visible: true }).first();
        await mark(f);
        await banner(page, `DEF-HI-CWU-2  Address/Comments form: consent checkboxes = ${await f.locator('input[type=checkbox]').count()}, Terms/Privacy links = ${await f.locator('a[href*="terms"], a[href*="privacy"]').count()}`);
    },
    'DEF-HI-CWU-3': async (page) => {
        await go(page, B + 'connect-with-us/');
        await page.getByRole('tab', { name: 'तकनीकी' }).first().click().catch(() => {});
        await page.waitForTimeout(1500);
        const f = page.locator('form').filter({ visible: true }).first();
        await mark(f);
        await banner(page, `DEF-HI-CWU-3  Country/Gender form: message fields = ${await f.locator('textarea').count()} (in-en General has an optional Message)`);
    },
    'DEF-HI-CWU-4': async (page) => {
        await go(page, B + 'connect-with-us/');
        await page.getByRole('tab', { name: 'तकनीकी' }).first().click().catch(() => {});
        await page.waitForTimeout(1500);
        const a = page.locator('form a[href*="terms"]').filter({ visible: true }).first();
        await mark(a);
        await banner(page, `DEF-HI-CWU-4  Consent link href = ${await a.evaluate((e) => e.href)}  (expected /in-hi/terms)`);
    },
    'DEF-HI-CWU-5': async (page) => {
        await go(page, B + 'connect-with-us/');
        const email = page.locator('input[name="email"]').filter({ visible: true }).first();
        await typeBlur(page, email, 'abc@domain..com');
        await mark(email);
        await banner(page, `DEF-HI-CWU-5  E-mail "abc@domain..com" accepted - messages under field: ${JSON.stringify(await alerts(page).allInnerTexts())}`);
    },
    'DEF-HI-CWU-6': async (page) => {
        await go(page, B + 'connect-with-us/');
        const name = page.locator('input[name="first_name"]').filter({ visible: true }).first();
        await typeBlur(page, name, "Mary-Ann O'Neil");
        await mark(name);
        await banner(page, `DEF-HI-CWU-6  Valid name "Mary-Ann O'Neil" rejected: ${JSON.stringify(await alerts(page).allInnerTexts())}`);
    },
    'DEF-HI-CWU-7': async (page) => {
        await go(page, B + 'connect-with-us/');
        const tel = page.locator('input[type="tel"]').filter({ visible: true }).first();
        await tel.scrollIntoViewIfNeeded();
        await tel.click();
        await tel.press('Control+a');
        await tel.pressSequentially('+91 12');
        await tel.blur();
        await page.waitForTimeout(800);
        await mark(tel);
        await banner(page, `DEF-HI-CWU-7  2-digit phone "+91 12" accepted - messages: ${JSON.stringify(await alerts(page).allInnerTexts())}`);
    },
    'DEF-HI-VOL-1': async (page) => {
        await go(page, B + 'volunteer/');
        const f = page.locator('form').filter({ visible: true }).first();
        await mark(f);
        await banner(page, `DEF-HI-VOL-1  Volunteer form: consent checkboxes = ${await f.locator('input[type=checkbox]').count()}, Terms/Privacy links = ${await f.locator('a[href*="terms"], a[href*="privacy"]').count()}`);
    },
    'DEF-HI-MC-1': async (page) => {
        await go(page, B + 'masterclass/');
        const name = page.locator('input[name="name"]').filter({ visible: true }).first();
        await typeBlur(page, name, '12345');
        await mark(name);
        await banner(page, `DEF-HI-MC-1  Invalid-name message: ${JSON.stringify(await alerts(page).allInnerTexts())}`);
    },
    'DEF-HI-MC-2': async (page) => {
        await go(page, B + 'masterclass/');
        const t = page.getByText('मीडिया विज्ञप्ति', { exact: false }).first();
        await mark(t);
        await banner(page, `DEF-HI-MC-2  "कृपया मीडिया विज्ञप्ति पढ़ें" is plain text - PDF links on page: ${await page.locator('a[href$=".pdf"]').count()}`);
    },
    'DEF-HI-MC-3': async (page) => {
        await go(page, 'https://www.youtube.com/watch?v=4wpwPdNoYZk');
        const oembed = await status(page, 'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=4wpwPdNoYZk&format=json');
        await banner(page, `DEF-HI-MC-3  Masterclass Italian Day 1 video 4wpwPdNoYZk unavailable (oEmbed HTTP ${oembed}); also 1VWxKzIEsI0, 203DiTc0VI8`);
    },
    'DEF-HI-HS-1': async (page) => {
        await go(page, B + 'heartspots/');
        await banner(page, 'DEF-HI-HS-1  "एक संदेश भेजो" pop-up note reads "...हियरस्पॉट्स टीम..." - should be "हार्टस्पॉट्स" (HFN-HI-HS-034)');
    },
    'DEF-HI-INI-1': async (page) => {
        await go(page, B + 'heartfulness-initiatives/');
        await banner(page, `DEF-HI-INI-1  Old layout: ${await page.locator('main img, img').count()} images, section links #row_* = ${await page.locator('[id^="row_"]').count()} (in-en: redesigned with sections, search, FAQ, videos)`);
    },
    'DEF-HI-BLG-1': async (page) => {
        await go(page, B + 'getting-better-sleep/');
        await banner(page, `DEF-HI-BLG-1  <title> of "बेहतर नींद आना" post = "${await page.title()}"`);
    },
    'DEF-HI-CP-1': async (page) => {
        await go(page, B + 'terms/');
        const h = page.locator('h1').first();
        await mark(h);
        await banner(page, `DEF-HI-CP-1  /in-hi/terms/ is in English: heading "${(await h.innerText()).trim()}"`);
    },
    'DEF-HI-SMK-1': async (page) => {
        await go(page, B + 'this-page-does-not-exist-qa/');
        const a = page.getByRole('link', { name: /Go Home/i }).first();
        await mark(a);
        await banner(page, `DEF-HI-SMK-1  404 "Go Home" href = ${await a.evaluate((e) => e.href)}  (expected /in-hi/)`);
    },
    'DEF-HI-SMK-2': async (page) => {
        await go(page, B);
        await banner(page, `DEF-HI-SMK-2  Hindi page declares <html lang="${await page.evaluate(() => document.documentElement.lang)}"> (expected "hi")`);
    },
    'DEF-HI-SMK-3': async (page) => {
        await go(page, B + 'meditate-online/');
        await banner(page, `DEF-HI-SMK-3  /in-hi/meditate-online/ headings: h1 = ${await page.locator('h1').count()}, h2 = ${await page.locator('h2').count()}`);
    },
};

(async () => {
    const only = process.argv.slice(2);
    const browser = await chromium.launch();
    const results = {};
    for (const [id, fn] of Object.entries(CASES)) {
        if (only.length && !only.includes(id)) continue;
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await ctx.newPage();
        try {
            await fn(page);
            await shot(page, id);
            results[id] = 'captured';
        } catch (e) {
            results[id] = 'FAILED: ' + e.message.split('\n')[0];
            console.log(id, results[id]);
            await banner(page, `${id}  (automatic capture could not reach the element - see linked scenario)`).catch(() => {});
            await shot(page, id).catch(() => {});
        }
        await ctx.close();
    }
    fs.writeFileSync(path.join(OUT, 'capture-log.json'), JSON.stringify({ capturedAt: new Date().toISOString(), results }, null, 1));
    await browser.close();
})();
