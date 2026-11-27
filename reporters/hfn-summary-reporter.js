/*
 * HFN run summary reporter (configured in playwright.config.js, runs on every `npx playwright test ...`).
 *
 * 1. Prints a SUMMARY TABLE in the console at the end of the run: per screen suite the number of scenarios,
 *    pass / passed-on-re-run / known defect / skipped / FAIL, the suite's time, then the totals, the total
 *    run time (wall clock) and the list of failed scenarios.
 * 2. Builds an ALLURE REPORT for every run automatically (needs the Allure command line: npm i -g allure-commandline):
 *       allure-reports/report-<date_time>/   one report per execution (kept)
 *       allure-report/                       the latest execution (with the trend of the previous runs)
 *    Open with:  allure open allure-report        (or allure open allure-reports/report-<date_time>)
 *    Set HFN_ALLURE=0 to skip the Allure step.
 *    HFN_ALLURE_NAME=<locale> (set by scripts/Heartfulness.org/scheduled-run.js): report-<date_time>_<locale> and
 *    allure-reports/latest-<locale>/ (that locale's latest report, with its own trend).
 *
 * Scenario results come from the 'scenario' annotations written by tests/Heartfulness.org/_shared/flow.js.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RESULTS = path.join(ROOT, 'allure-results');
const LATEST = path.join(ROOT, 'allure-report');
const ARCHIVE = path.join(ROOT, 'allure-reports');

const stamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
};
const fmt = (ms) => { const s = Math.round(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`; };

// ---- One run at a time ----
// Two runs at the same time (e.g. two PowerShell windows, or in-en and in-hi together) put 8+ browsers on a PC
// that handles about 4: pages and videos then time out and scenarios fail although the site is fine. They also
// share allure-results. So a run that starts while another one is going WAITS until that one has finished.
// HFN_PARALLEL_RUNS=1 switches this off.
const LOCK = path.join(ROOT, '.hfn-run.lock');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function acquireRunLock() {
    if (process.env.HFN_PARALLEL_RUNS === '1' || process.argv.includes('--list')) return false;
    let told = false;
    const giveUp = Date.now() + 3 * 60 * 60 * 1000; // never wait more than 3 hours
    for (;;) {
        try {
            fs.writeFileSync(LOCK, JSON.stringify({ pid: process.pid, started: new Date().toLocaleString(), cmd: process.argv.slice(2).join(' ') }), { flag: 'wx' });
            return true;
        } catch (e) {
            if (e.code !== 'EEXIST') return false;
            let other = {};
            try { other = JSON.parse(fs.readFileSync(LOCK, 'utf8')); } catch (x) { /* being written */ }
            if (other.pid && !alive(other.pid)) { try { fs.rmSync(LOCK, { force: true }); } catch (x) { /* retry */ } continue; } // stale
            if (Date.now() > giveUp) return false;
            if (!told) {
                console.log(`\nAnother test run is still going (started ${other.started || '?'}: ${other.cmd || '?'}).`);
                console.log('This run WAITS until it has finished - running both together overloads the PC and makes scenarios fail.\n');
                told = true;
            }
            sleep(15000);
        }
    }
}
function releaseRunLock() {
    try { if (JSON.parse(fs.readFileSync(LOCK, 'utf8')).pid === process.pid) fs.rmSync(LOCK, { force: true }); } catch (e) { /* gone */ }
}

class HfnSummaryReporter {
    constructor() {
        this.tests = new Map(); // test.id -> { file, suite, duration, status, scenarios[] }
        if (acquireRunLock()) process.on('exit', releaseRunLock);
        // Fresh Allure results for this execution (each execution gets its own report).
        if (process.env.HFN_ALLURE !== '0') {
            try { fs.rmSync(RESULTS, { recursive: true, force: true }); } catch (e) { /* in use - keep */ }
        }
    }

    onBegin(config, suite) {
        this.started = Date.now();
        this.total = suite.allTests().length;
        this.workers = config.workers;
    }

    onTestEnd(test, result) {
        const file = path.relative(path.join(ROOT, 'tests'), test.location.file).replace(/\\/g, '/');
        const anns = [...(result.annotations || []), ...(test.annotations || [])].filter((a) => a.type === 'scenario');
        const seen = new Set();
        const scenarios = [];
        for (const a of anns) {
            if (seen.has(a.description)) continue;
            seen.add(a.description);
            try { scenarios.push(JSON.parse(a.description)); } catch (e) { /* ignore */ }
        }
        // the last attempt of a test wins (Playwright retries)
        this.tests.set(test.id, { file, title: test.title, duration: result.duration, status: result.status, scenarios });
    }

    async onEnd(result) {
        const wall = Date.now() - (this.started || Date.now());
        // group by spec file (= screen suite)
        const suites = new Map();
        for (const t of this.tests.values()) {
            if (!suites.has(t.file)) suites.set(t.file, { file: t.file, pass: 0, rerun: 0, known: 0, skip: 0, fail: 0, n: 0, time: 0, failures: [], reruns: [], other: 0 });
            const s = suites.get(t.file);
            s.time += t.duration;
            if (!t.scenarios.length) { // a plain Playwright test (not a flow)
                s.n++;
                if (t.status === 'passed') s.pass++; else if (t.status === 'skipped') s.skip++; else { s.fail++; s.failures.push(`${t.title} -> ${t.status}`); }
                continue;
            }
            for (const x of t.scenarios) {
                s.n++;
                if (x.status === 'pass') { s.pass++; if (x.passedOnRerun) { s.rerun++; s.reruns.push(x.title); } }
                else if (x.status === 'known-defect') s.known++;
                else if (x.status === 'skipped') s.skip++;
                else { s.fail++; s.failures.push(`${x.title} -> ${x.status === 'defect-fixed' ? 'DEFECT LOOKS FIXED' : (x.error || '').slice(0, 150)}`); }
            }
        }
        if (!suites.size) return;

        const rows = [...suites.values()].sort((a, b) => a.file.localeCompare(b.file));
        const W = 44;
        const line = '='.repeat(W + 52);
        const out = [];
        out.push('', line, ' HFN RUN SUMMARY', line);
        out.push('Suite'.padEnd(W) + 'Total'.padStart(6) + 'Pass'.padStart(6) + 'Re-run'.padStart(8) + 'Known'.padStart(7) + 'Skip'.padStart(6) + 'FAIL'.padStart(6) + 'Time'.padStart(10) + '  Status');
        out.push('-'.repeat(W + 52));
        const tot = { n: 0, pass: 0, rerun: 0, known: 0, skip: 0, fail: 0, time: 0 };
        for (const s of rows) {
            for (const k of Object.keys(tot)) tot[k] += s[k];
            const name = s.file.replace(/^Heartfulness\.org\//, '').replace(/\.spec\.js$/, '');
            out.push(name.slice(0, W - 1).padEnd(W) + String(s.n).padStart(6) + String(s.pass).padStart(6) + String(s.rerun).padStart(8) + String(s.known).padStart(7)
                + String(s.skip).padStart(6) + String(s.fail).padStart(6) + fmt(s.time).padStart(10) + '  ' + (s.fail ? 'FAILED' : 'OK'));
        }
        out.push('-'.repeat(W + 52));
        out.push('TOTAL'.padEnd(W) + String(tot.n).padStart(6) + String(tot.pass).padStart(6) + String(tot.rerun).padStart(8) + String(tot.known).padStart(7)
            + String(tot.skip).padStart(6) + String(tot.fail).padStart(6) + fmt(tot.time).padStart(10) + '  ' + (tot.fail ? 'FAILED' : 'ALL OK'));
        out.push('');
        out.push(`Total execution time: ${fmt(wall)} (wall clock, ${this.workers} worker${this.workers === 1 ? '' : 's'})   |   suite time column = time spent in that suite`);
        out.push('Pass = passed (Re-run = of which passed on the automatic second try)   Known = logged site defect [DEF-xxx], not a test failure');
        const failures = rows.flatMap((s) => s.failures);
        if (failures.length) { out.push('', `FAILED SCENARIOS (${failures.length}):`); failures.forEach((f) => out.push('   x ' + f)); }
        out.push(line);
        console.log(out.join('\n'));

        // ---- Allure report for this execution ----
        if (process.env.HFN_ALLURE === '0' || !fs.existsSync(RESULTS) || !fs.readdirSync(RESULTS).length) return;
        try {
            // HFN_ALLURE_NAME (set by scheduled-run.js per locale, e.g. "in-hi"): the report is named after the locale and
            // keeps that locale's own trend in allure-reports/latest-<locale> (open: allure open allure-reports/latest-in-hi)
            const label = (process.env.HFN_ALLURE_NAME || '').replace(/[^\w-]/g, '');
            const latestOfLabel = label && path.join(ARCHIVE, `latest-${label}`);
            // trend: carry the history of the previous report (of the same locale) into this one
            const hist = path.join(latestOfLabel || LATEST, 'history');
            if (fs.existsSync(hist)) fs.cpSync(hist, path.join(RESULTS, 'history'), { recursive: true });
            const name = `report-${stamp()}${label ? '_' + label : ''}`;
            const title = `${label ? label + ' ' : ''}${name.slice(7)}`;
            fs.writeFileSync(path.join(RESULTS, 'executor.json'), JSON.stringify({ name: 'Playwright', type: 'playwright', buildName: `HFN run ${title}`, reportName: `HFN ${title}` }));
            const gen = spawnSync(`allure generate "${RESULTS}" --clean -o "${LATEST}"`, { shell: true, encoding: 'utf8' });
            if (gen.status !== 0) {
                console.log(`Allure report not generated (${(gen.stderr || gen.stdout || 'allure command not found').trim().split('\n')[0]}).`);
                console.log('Install the Allure command line once:  npm install -g allure-commandline   (needs Java)');
                return;
            }
            fs.mkdirSync(ARCHIVE, { recursive: true });
            fs.cpSync(LATEST, path.join(ARCHIVE, name), { recursive: true });
            if (latestOfLabel) {
                fs.rmSync(latestOfLabel, { recursive: true, force: true });
                fs.cpSync(LATEST, latestOfLabel, { recursive: true });
                console.log(`Allure report (latest ${label}):  ${latestOfLabel}`);
            }
            console.log(`Allure report (this run):  ${path.join(ARCHIVE, name)}`);
            console.log(`Open it:  allure open "${LATEST}"`);
        } catch (e) {
            console.log('Allure report not generated: ' + e.message);
        }
    }

    // false: Playwright keeps its normal progress output in the console; this reporter only adds the summary.
    printsToStdio() { return false; }
}

module.exports = HfnSummaryReporter;
