#!/usr/bin/env node
/*
 * Runs the heartfulness.org/in-en (or --locale in-hi) suites ONE BY ONE (in file order) so each flow can be watched and validated.
 *
 * Usage (from the project root):
 *   node scripts/Heartfulness.org/run-hfn-suites.js                 # all 17 suites, headed, one browser at a time
 *   node scripts/Heartfulness.org/run-hfn-suites.js --pause         # wait for Enter before each suite
 *   node scripts/Heartfulness.org/run-hfn-suites.js --headless      # no visible browser
 *   node scripts/Heartfulness.org/run-hfn-suites.js --from 06       # start at suite 06
 *   node scripts/Heartfulness.org/run-hfn-suites.js --only 06,08    # run only suites 06 and 08
 *   node scripts/Heartfulness.org/run-hfn-suites.js --slowmo        # headed + slower clicks (easier to follow)
 *   node scripts/Heartfulness.org/run-hfn-suites.js --locale in-hi  # the Hindi suites (tests/Heartfulness.org/in-hi)
 *
 * Output: per-suite result after each run, a summary table at the end, and
 *         data/Heartfulness.org/<locale>/suite-results/<suite>.json (Playwright JSON) + summary.json
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const ROOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };

const LOCALE = value('--locale') || 'in-en';
const SUITE_DIR = path.join(ROOT, 'tests', 'Heartfulness.org', LOCALE);
const OUT_DIR = path.join(ROOT, 'data', 'Heartfulness.org', LOCALE, 'suite-results');
fs.mkdirSync(OUT_DIR, { recursive: true });

let suites = fs.readdirSync(SUITE_DIR).filter((f) => /^\d\d_.*\.spec\.js$/.test(f)).sort();
if (value('--from')) suites = suites.filter((f) => f.slice(0, 2) >= value('--from'));
if (value('--only')) { const only = value('--only').split(','); suites = suites.filter((f) => only.includes(f.slice(0, 2))); }

function summarize(file) {
    const r = { passed: 0, knownDefect: 0, skipped: 0, failed: 0, failures: [] };
    if (!fs.existsSync(file)) return { ...r, error: 'no JSON report' };
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const walk = (s) => {
        (s.suites || []).forEach(walk);
        for (const sp of s.specs || []) for (const t of sp.tests) {
            const res = t.results[t.results.length - 1];
            if (!res) continue;
            // Screen-flow suites: one test, one 'scenario' annotation per step.
            const scen = [...(res.annotations || []), ...(t.annotations || [])].filter((a) => a.type === 'scenario');
            if (scen.length) {
                const seen = new Set();
                for (const a of scen) {
                    if (seen.has(a.description)) continue;
                    seen.add(a.description);
                    const x = JSON.parse(a.description);
                    if (x.status === 'pass') r.passed++;
                    else if (x.status === 'known-defect') r.knownDefect++;
                    else if (x.status === 'skipped') r.skipped++;
                    else { r.failed++; r.failures.push(`${x.title}  ->  ${(x.status === 'defect-fixed' ? 'DEFECT LOOKS FIXED: ' : '') + (x.error || '').slice(0, 160)}`); }
                }
                continue;
            }
            if (res.status === 'skipped') r.skipped++;
            else if (t.expectedStatus === 'failed' && res.status === 'failed') r.knownDefect++;
            else if (res.status === 'passed' && t.expectedStatus === 'passed') r.passed++;
            else {
                r.failed++;
                const msg = ((res.errors && res.errors[0] && res.errors[0].message) || '').replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0];
                r.failures.push(`${sp.title}  ->  ${msg.slice(0, 160)}`);
            }
        }
    };
    (data.suites || []).forEach(walk);
    return r;
}

const ask = (q) => new Promise((res) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, () => { rl.close(); res(); }); });

(async () => {
    const headed = !flag('--headless');
    console.log(`\nRunning ${suites.length} ${LOCALE} suites one by one (${headed ? 'headed' : 'headless'}, 1 browser at a time)\n`);
    const summary = [];
    for (const [i, suite] of suites.entries()) {
        if (flag('--pause')) await ask(`\n[${i + 1}/${suites.length}] Press Enter to run ${suite} ...`);
        console.log(`\n=== [${i + 1}/${suites.length}] ${suite} ===`);
        const jsonFile = path.join(OUT_DIR, suite.replace('.spec.js', '.json'));
        const started = Date.now();
        // Forward slashes: Playwright treats the file argument as a regex, so Windows backslashes would not match.
        const cli = ['playwright', 'test', `tests/Heartfulness.org/${LOCALE}/${suite}`, '--project=chromium', '--workers=1', '--retries=0', '--reporter=list,json'];
        if (fs.existsSync(jsonFile)) fs.unlinkSync(jsonFile); // never read a stale report
        if (headed) cli.push('--headed');
        const env = { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: jsonFile };
        if (flag('--slowmo')) env.HFN_SLOWMO = '400';
        spawnSync('npx', cli, { cwd: ROOT, stdio: 'inherit', shell: true, env });
        const r = summarize(jsonFile);
        if (r.passed + r.knownDefect + r.skipped + r.failed === 0) {
            r.failed = 1; // nothing ran - treat as a failure, never as OK
            r.failures.push(`No tests ran for ${suite}${r.error ? ' (' + r.error + ')' : ''}`);
        }
        const secs = Math.round((Date.now() - started) / 1000);
        summary.push({ suite, ...r, seconds: secs });
        console.log(`--> ${suite}: passed ${r.passed}, known-defect ${r.knownDefect}, skipped ${r.skipped}, FAILED ${r.failed}  (${secs}s)`);
        r.failures.forEach((f) => console.log('    x ' + f));
    }
    console.log('\n==================== SUMMARY ====================');
    console.log('Suite (scenarios)'.padEnd(30) + 'Pass'.padStart(6) + 'Known'.padStart(7) + 'Skip'.padStart(6) + 'Fail'.padStart(6) + 'Time'.padStart(8) + '  Status');
    const tot = { passed: 0, knownDefect: 0, skipped: 0, failed: 0, seconds: 0 };
    for (const s of summary) {
        for (const k of Object.keys(tot)) tot[k] += s[k];
        console.log(s.suite.replace('.spec.js', '').padEnd(30) + String(s.passed).padStart(6) + String(s.knownDefect).padStart(7) + String(s.skipped).padStart(6) + String(s.failed).padStart(6) + `${s.seconds}s`.padStart(8) + '  ' + (s.failed ? 'CHECK' : 'OK'));
    }
    console.log('TOTAL'.padEnd(30) + String(tot.passed).padStart(6) + String(tot.knownDefect).padStart(7) + String(tot.skipped).padStart(6) + String(tot.failed).padStart(6) + `${Math.round(tot.seconds / 60)}m`.padStart(8));
    console.log(`\n"Known" = tests tagged [DEF-xxx] that correctly detect a logged site defect (see HFN_${LOCALE}_Issue_Log.xlsx).`);
    fs.writeFileSync(path.join(OUT_DIR, 'summary.json'), JSON.stringify({ ranAt: new Date().toISOString(), headed, summary, total: tot }, null, 1));
    process.exitCode = tot.failed ? 1 : 0;
})();
