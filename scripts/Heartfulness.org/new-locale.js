#!/usr/bin/env node
/**
 * Scaffold the regression suite of a NEW Heartfulness.org language site from an existing one.
 *
 *   npm run hfn:new-locale -- in-mr                 (copies the in-en suite)
 *   npm run hfn:new-locale -- in-mr --from in-hi    (copies the in-hi suite - closer for an Indian-language site)
 *
 * Creates tests/Heartfulness.org/<code>/ with:
 *   - every NN_*.spec.js of the source suite, with the locale path (/in-en/ -> /<code>/), the suite titles
 *     ("HFN in-en | ..." -> "HFN <code> | ...") and the scenario ids (HFN-HDR-001 -> HFN-MR-HDR-001) rewritten;
 *   - helpers/flow.js + helpers/hfn.js (the shared engine + this site's BASE_URL, menu labels, form messages);
 *   - README.md with the checklist to finish the suite;
 * and the docs/ + data/ folders for its Excel files and run data. Nothing existing is overwritten.
 *
 * The copied scenarios still carry the SOURCE site's texts (menu names, headings, button labels, messages):
 * run the suite, then adapt the texts that differ on the new site - exactly how in-hi was built from in-en.
 */
const fs = require('fs');
const path = require('path');
const { LOCALES, byCode } = require('../../tests/Heartfulness.org/locales');

const ROOT = path.join(__dirname, '..', '..');
const HFN = path.join(ROOT, 'tests', 'Heartfulness.org');

const args = process.argv.slice(2);
const code = args.find((a) => !a.startsWith('--'));
const fromIdx = args.indexOf('--from');
const from = fromIdx >= 0 ? args[fromIdx + 1] : 'in-en';

const locale = code && byCode(code);
if (!locale) {
    console.log('Usage: npm run hfn:new-locale -- <code> [--from in-en|in-hi]\n\nLocales:');
    for (const l of LOCALES) console.log(`  ${l.code.padEnd(6)} ${l.name.padEnd(20)} ${l.url.padEnd(34)} ${l.status}`);
    process.exit(1);
}
const src = path.join(HFN, from);
const dest = path.join(HFN, code);
if (!fs.existsSync(src)) { console.error(`Source suite not found: ${src}`); process.exit(1); }
if (fs.existsSync(dest)) { console.error(`${dest} already exists - nothing changed.`); process.exit(1); }

// scenario id prefix: in-hi -> HI, in-mr -> MR, no-en -> NOEN, jp -> JP
const idPrefix = (c) => c.replace(/^in-/, '').replace(/-/g, '').toUpperCase();
const srcId = from === 'in-en' ? 'HFN-' : `HFN-${idPrefix(from)}-`;
const newId = `HFN-${idPrefix(code)}-`;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function convert(text) {
    let t = text;
    // scenario ids: HFN-HDR-001 / HFN-HI-HDR-001 -> HFN-<XX>-HDR-001 (also DEF ids stay untouched)
    const idRe = from === 'in-en' ? /HFN-(?=[A-Z]{2,6}-\d)/g : new RegExp(esc(srcId), 'g');
    t = t.replace(idRe, newId);
    if (from !== 'in-en') t = t.split(`DEF-${idPrefix(from)}-`).join(`DEF-${idPrefix(code)}-`); // the source's known-defect ids
    // the locale itself: paths, regexes (\/in-en\/), suite titles, comments
    // whole-code matches only: a short code like "si" must not touch "visible", "site", "insights"...
    t = t.replace(new RegExp(`(?<![A-Za-z])${esc(from)}(?![A-Za-z])`, 'g'), code);
    return t;
}

fs.mkdirSync(path.join(dest, 'helpers'), { recursive: true });
const specs = fs.readdirSync(src).filter((f) => /^\d\d_.*\.spec\.js$/.test(f));
for (const f of specs) fs.writeFileSync(path.join(dest, f), convert(fs.readFileSync(path.join(src, f), 'utf8')));

fs.writeFileSync(path.join(dest, 'helpers', 'flow.js'),
    `// ${code} uses the common flow engine of all Heartfulness.org language suites.\nmodule.exports = require('../../_shared/flow');\n`);

const srcHelpers = fs.readFileSync(path.join(src, 'helpers', 'hfn.js'), 'utf8');
if (from !== 'in-en') {
    // a translated source suite already has locale helpers (labels, messages, text matchers) - start from those
    fs.writeFileSync(path.join(dest, 'helpers', 'hfn.js'), convert(srcHelpers));
} else fs.writeFileSync(path.join(dest, 'helpers', 'hfn.js'), `// Helpers for the ${locale.url} (${locale.name}) regression suite.
//
// Re-uses every common helper (tests/Heartfulness.org/_shared/hfn.js) and overrides only what is locale
// specific: the base URL, the header labels and the form validation messages.
// TODO: replace the English texts below with the texts shown on ${locale.url}
const SHARED = require('../../_shared/hfn');

const BASE_URL = '${locale.url}';

/** Header / form labels of this site (TODO: check them on the site). */
const L = {
    about: 'About',           // About menu
    explore: 'Explore',       // Explore menu
    insights: 'Insights',     // Insights menu
    events: 'Events',         // Events
    donate: 'Donate',         // Donate
    locale: '${locale.label}', // language selector button
    submit: 'Submit',         // form submit
};

/** Form validation messages of this site (TODO: check them on the site). */
const MSG = {
    ...SHARED.MSG,
};

/** Navigate to a path of this site (relative to BASE_URL) and wait until the header is ready. */
async function openPage(page, path = '') {
    const response = await SHARED.gotoWithRetry(page, BASE_URL + path); // reloads once if the page is slow
    await page.getByRole('button', { name: L.about, exact: true }).first()
        .waitFor({ state: 'visible', timeout: 20000 })
        .catch(() => page.locator('h1, h2').first().waitFor({ state: 'visible', timeout: 20000 }));
    await SHARED.waitForHydration(page); // clicks before hydration are ignored by the site
    await SHARED.dismissOverlays(page);
    return response;
}

module.exports = { ...SHARED, BASE_URL, L, MSG, openPage };
`);

fs.writeFileSync(path.join(dest, 'README.md'), `# Heartfulness ${code} regression suite (${locale.name})

Site: ${locale.url} - scaffolded from the \`${from}\` suite by \`npm run hfn:new-locale -- ${code}\`.

## Finish the suite
1. \`helpers/hfn.js\`: set the menu labels (\`L\`) and form messages (\`MSG\`) shown on this site.
2. Run it: \`npx playwright test tests/Heartfulness.org/${code} --project=chromium --workers=4\`
3. For every failing scenario, open the page and adapt the text / link / heading the scenario expects.
   - A page or feature this site does not have: remove the scenario.
   - A real site bug: keep the scenario and mark it \`H.knownDefect(test, 'DEF-${idPrefix(code)}-<n>', '<what is wrong>')\`.
4. Set \`status: 'automated'\` for \`${code}\` in \`tests/Heartfulness.org/locales.js\`.
5. Scenario / issue Excel files go in \`docs/Heartfulness.org/${code}/\`, run data in \`data/Heartfulness.org/${code}/\`.
`);

for (const d of ['docs', 'data']) fs.mkdirSync(path.join(ROOT, d, 'Heartfulness.org', code), { recursive: true });

console.log(`Created tests/Heartfulness.org/${code}/ (${specs.length} suites from ${from}, ids ${newId}...)`);
console.log(`Next: edit tests/Heartfulness.org/${code}/helpers/hfn.js, then run`);
console.log(`  npx playwright test tests/Heartfulness.org/${code} --project=chromium --workers=4`);
