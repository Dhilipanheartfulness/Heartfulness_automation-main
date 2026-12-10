#!/usr/bin/env node
/**
 * Local scheduled regression run (Windows Task Scheduler) - no GitHub / Jenkins needed.
 * Registered by scripts/Heartfulness.org/register-scheduled-task.ps1 to run every day at 10:00.
 *
 *   node scripts/Heartfulness.org/scheduled-run.js                 # --plan auto (default)
 *   node scripts/Heartfulness.org/scheduled-run.js --plan weekly   # in-hi in-mr in-tl jp sg uk lv si ru ro no-en ke no-no global us ua
 *   node scripts/Heartfulness.org/scheduled-run.js --plan uk,sg    # any list of locales
 *   node scripts/Heartfulness.org/scheduled-run.js --plan uk --no-mail
 *
 * Plans: auto = in-en every day + the weekly locales (in-hi in-mr in-tl jp sg uk lv si ru ro no-en ke no-no global us ua hr)
 *        and the weekly application suites (HFN_Books, HFN_Schools, HFN_Gitopadesh, World_Meditation_Day, HIS_Kanha, HIS_Tiruppur, HIS_Thumkunta) on Mondays | daily = in-en | weekly | everything | a,b,c
 *        (a list can mix locales and application suites, e.g. --plan HFN_Books,HFN_Schools)
 * Application suites live in tests/<Project>/ (not under tests/Heartfulness.org): results data/<Project>/results.json,
 * workbooks docs/<Project>/<Project>_Test_Scenarios|Manual_Test_Cases|Issue_Log.xlsx (scripts/Heartfulness.org/build_app_reports.py).
 *
 * For each locale (one after another): Playwright suites -> Excel sheets -> summary.
 * Then ONE status e-mail (scripts/Heartfulness.org/send_mail.py) with the scenario sheets attached.
 *
 * .env keys used: GMAIL_USER, GMAIL_APP_PASSWORD (sender), MAIL_TO (comma-separated; default GMAIL_USER),
 *                 HFN_EMAIL, HFN_PASSWORD (in-en sign-in suite), HFN_WORKERS (browser workers, default 4).
 * Log of every run: logs/scheduled/<date>_<time>.log  (the last 60 logs are kept)
 * Allure report per locale: allure-reports/latest-<locale>  (open: allure open allure-reports/latest-in-hi)
 *                           allure-reports/report-<date_time>_<locale>  (kept for every run)
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
process.chdir(ROOT);
require('dotenv').config({ path: path.join(ROOT, '.env') });

const DAILY = ['in-en'];
const WEEKLY = ['in-hi', 'in-mr', 'in-tl', 'jp', 'sg', 'uk', 'lv', 'si', 'ru', 'ro', 'no-en', 'ke', 'no-no', 'global', 'us', 'ua', 'hr'];
// application suites in tests/<Project>/ - run weekly with the locales; workers as in their npm scripts (test:hfn-books / test:hfn-schools)
const APPS = { HFN_Books: { workers: 2 }, HFN_Schools: { workers: 2 }, HFN_Gitopadesh: { workers: 4 }, World_Meditation_Day: { workers: 2 },
    HIS_Kanha: { workers: 3 }, HIS_Tiruppur: { workers: 3 }, HIS_Thumkunta: { workers: 3 } };
const WEEKLY_APPS = Object.keys(APPS);
const MAX_WORKERS = {}; // per-locale cap, e.g. { uk: 2 } if a locale runs out of memory (uk passed at 4 on 23-Nov-2026)

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; };
const plan = opt('--plan', 'auto');
const sendMail = !args.includes('--no-mail');

function locales(p) {
    if (p === 'auto') return new Date().getDay() === 1 ? [...DAILY, ...WEEKLY, ...WEEKLY_APPS] : DAILY;
    if (p === 'daily') return DAILY;
    if (p === 'weekly') return [...WEEKLY, ...WEEKLY_APPS];
    if (p === 'everything') return [...DAILY, ...WEEKLY, ...WEEKLY_APPS];
    return p.split(',').map((s) => s.trim()).filter(Boolean);
}

// ---------- log ----------
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
const LOG_DIR = path.join(ROOT, 'logs', 'scheduled');
fs.mkdirSync(LOG_DIR, { recursive: true });
const LOG = path.join(LOG_DIR, `${stamp}.log`);
const log = (msg) => { const line = `[${new Date().toLocaleTimeString()}] ${msg}`; console.log(line); fs.appendFileSync(LOG, line + '\n'); };
fs.readdirSync(LOG_DIR).filter((f) => f.endsWith('.log')).sort().reverse().slice(60).forEach((f) => fs.rmSync(path.join(LOG_DIR, f), { force: true }));

/** Run a command (through the shell), streaming its output into the log. Returns the exit code. */
function run(cmd, extraEnv = {}, timeoutMin = 180) {
    log(`$ ${cmd}`);
    // output goes straight into the log file, so progress shows while the command is still running
    const fd = fs.openSync(LOG, 'a');
    const r = spawnSync(cmd, { shell: true, cwd: ROOT, env: { ...process.env, PYTHONIOENCODING: 'utf-8', ...extraEnv }, stdio: ['ignore', fd, fd], timeout: timeoutMin * 60000, windowsHide: true });
    fs.closeSync(fd);
    if (r.error) log(`  ! ${r.error.message}`);
    log(`  exit ${r.status}`);
    return r.status;
}

// ---------- one run at a time ----------
const LOCK = path.join(ROOT, '.hfn-scheduled.lock');
if (fs.existsSync(LOCK)) {
    const age = (Date.now() - fs.statSync(LOCK).mtimeMs) / 3600000;
    if (age < 10) { log(`Another scheduled run is still going (lock ${LOCK}, ${age.toFixed(1)} h old) - not starting a second one.`); process.exit(0); }
    log('Removing a stale lock from a run that did not finish.');
}
fs.writeFileSync(LOCK, String(process.pid));
const unlock = () => fs.rmSync(LOCK, { force: true });
process.on('exit', unlock);
process.on('SIGINT', () => process.exit(130));

// ---------- run ----------
const list = locales(plan);
const isApp = (l) => Boolean(APPS[l]);
const bad = list.filter((l) => !fs.existsSync(path.join(ROOT, 'tests', ...(isApp(l) ? [l] : ['Heartfulness.org', l]))));
if (bad.length) { log(`Unknown locale / suite(s): ${bad.join(', ')}`); process.exit(1); }

const SUMMARY_DIR = path.join(ROOT, 'logs', 'scheduled', `summary-${stamp}`);
const workers = Number(process.env.HFN_WORKERS || 4); // 4 = what this PC (8 CPUs, 16 GB) handles reliably; 5+ makes live-site checks time out
const started = Date.now();
log(`HFN scheduled run - plan "${plan}": ${list.join(', ')} | workers ${workers} | log ${LOG}`);

for (const loc of list) {
    if (isApp(loc)) {
        // application suite (HFN Books / HFN Schools): tests/<Project> -> data/<Project>/results.json -> docs/<Project>/*.xlsx
        const results = `data/${loc}/results.json`;
        fs.rmSync(path.join(ROOT, results), { force: true });
        const w = Math.min(workers, APPS[loc].workers || workers);
        log(`===== ${loc} (${w} workers) =====`);
        run(`npx playwright test tests/${loc} --project=chromium --workers=${w} --retries=1 --reporter=line,json,allure-playwright,./reporters/hfn-summary-reporter.js`,
            { PLAYWRIGHT_JSON_OUTPUT_NAME: results, HFN_ALLURE_NAME: loc });
        run(`python scripts/Heartfulness.org/build_app_reports.py tests/${loc} ${results}`, {}, 30);
        run(`node scripts/Heartfulness.org/ci-summary.js locale ${loc} ${results} "${SUMMARY_DIR}"`, {}, 5);
        continue;
    }
    const results = `data/Heartfulness.org/${loc}/results.json`;
    fs.rmSync(path.join(ROOT, results), { force: true }); // never e-mail an old report as today's
    const w = Math.min(workers, MAX_WORKERS[loc] || workers);
    log(`===== ${loc} (${w} workers) =====`);
    // the suites re-run a failing scenario once themselves (flow.js); --retries=1 only re-runs a part whose worker crashed
    // --reporter replaces the config's reporters, so Allure + the summary reporter are named here too: every locale gets
    // its own Allure report (allure-reports/report-<date_time>_<locale> and allure-reports/latest-<locale>)
    run(`npx playwright test tests/Heartfulness.org/${loc} --project=chromium --workers=${w} --retries=1 --reporter=line,json,allure-playwright,./reporters/hfn-summary-reporter.js`,
        { PLAYWRIGHT_JSON_OUTPUT_NAME: results, HFN_ALLURE_NAME: loc });
    run(`npm run report:hfn-${loc}`, {}, 30);
    if (loc === 'in-en') run('python scripts/Heartfulness.org/build_hfn_issue_log.py', {}, 30);
    run(`node scripts/Heartfulness.org/ci-summary.js locale ${loc} ${results} "${SUMMARY_DIR}"`, {}, 5);
}
// manual test cases follow the refreshed scenario sheets (what testers entered is kept; see build_hfn_manual_cases.py)
run('python scripts/Heartfulness.org/build_hfn_manual_cases.py', {}, 15);

// ---------- e-mail ----------
const mins = Math.round((Date.now() - started) / 60000);
const note = `Local scheduled run on ${process.env.COMPUTERNAME || 'this PC'} - ${mins} min. Excel sheets: ${path.join(ROOT, 'docs', 'Heartfulness.org')}\\<locale>\\${list.some(isApp) ? ` and ${path.join(ROOT, 'docs')}\\<HFN_Books|HFN_Schools|HFN_Gitopadesh|World_Meditation_Day|HIS_Kanha|HIS_Tiruppur|HIS_Thumkunta>\\` : ''} | log: ${LOG}`;
const html = path.join(SUMMARY_DIR, 'mail.html');
fs.mkdirSync(SUMMARY_DIR, { recursive: true });
const r = spawnSync('node', ['scripts/Heartfulness.org/ci-summary.js', 'email', SUMMARY_DIR, note, html], { cwd: ROOT, encoding: 'utf8' });
const status = (r.stdout || '').trim().split(/\s+/).pop() || 'FAILED';
log(`Overall: ${status} (${mins} min)`);

if (!sendMail) { log('--no-mail: e-mail not sent. Body: ' + html); process.exit(0); }
if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) { log('GMAIL_USER / GMAIL_APP_PASSWORD missing in .env - e-mail not sent.'); process.exit(0); }

// attach the scenario sheets (small); the issue logs (several MB with screenshots) only while the mail stays < 18 MB
const files = [];
let size = 0;
for (const kind of ['Test_Scenarios', 'Issue_Log']) {
    for (const loc of list) {
        const f = isApp(loc) ? path.join(ROOT, 'docs', loc, `${loc}_${kind}.xlsx`) : path.join(ROOT, 'docs', 'Heartfulness.org', loc, `HFN_${loc}_${kind}.xlsx`);
        if (!fs.existsSync(f)) continue;
        const s = fs.statSync(f).size;
        if (size + s > 18 * 1024 * 1024) continue;
        files.push(f); size += s;
    }
}
const d = new Date();
const subject = `HFN regression ${status} - ${list.join(' ')} - ${pad(d.getDate())}-${d.toLocaleString('en-GB', { month: 'short' })}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const mailEnv = { MAIL_SUBJECT: subject, MAIL_HTML: html, MAIL_ATTACH: files.join('|'), MAIL_TO: process.env.MAIL_TO || process.env.GMAIL_USER };
run('python scripts/Heartfulness.org/send_mail.py', mailEnv, 35); // up to 3 tries of up to 10 min each
