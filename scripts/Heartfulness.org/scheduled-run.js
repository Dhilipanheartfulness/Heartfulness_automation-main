#!/usr/bin/env node
/**
 * Local scheduled regression run (Windows Task Scheduler) - no GitHub / Jenkins needed.
 * Registered by scripts/Heartfulness.org/register-scheduled-task.ps1 to run Monday-Friday at 20:00.
 *
 *   node scripts/Heartfulness.org/scheduled-run.js                 # --plan auto (default)
 *   node scripts/Heartfulness.org/scheduled-run.js --plan weekly   # in-hi in-mr in-tl jp sg uk lv si ru ro no-en ke no-no global us ua
 *   node scripts/Heartfulness.org/scheduled-run.js --plan uk,sg    # any list of locales
 *   node scripts/Heartfulness.org/scheduled-run.js --plan uk --no-mail
 *
 * Plans: auto = in-en every night + that weekday's share of the weekly suites (NIGHTLY below, split 16-Dec-2026 so no
 *        night runs longer than ~4 h; every locale and application suite still runs once a week):
 *          Mon ke global us | Tue no-no in-tl jp | Wed in-hi in-mr sg uk lv | Thu ru ro no-en si Books HFN_Schools
 *          Fri ua hr HFN_Gitopadesh World_Meditation_Day HIS_Kanha HIS_Tiruppur HIS_Thumkunta HFN_Heartspot HFN_Magazine Daaji
 *        A night that did not run this week (PC off) is caught up by the next auto run; on Friday (or once every night of
 *        the week has run) a second, combined WEEKLY e-mail covers all suites of the week.
 *        daily = in-en | weekly | everything | a,b,c
 *        (a list can mix locales and application suites, e.g. --plan Books,HFN_Schools)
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
// application suites in tests/<Project>/ - run weekly with the locales; workers as in their npm scripts (test:books / test:hfn-schools)
const APPS = { Books: { workers: 3 }, HFN_Schools: { workers: 2 }, HFN_Gitopadesh: { workers: 4 }, World_Meditation_Day: { workers: 2 },
    HIS_Kanha: { workers: 3 }, HIS_Tiruppur: { workers: 3 }, HIS_Thumkunta: { workers: 3 },
    // added 2026-12-15: staging trainer finder (no browser location) and magazine subscriptions (staging/test payments, ~15-17 min)
    HFN_Heartspot: { workers: 4 }, HFN_Magazine: { workers: 4 },
    // added 2026-12-16: staging.daaji.org - every page of the sitemap + every click (~45-60 min)
    Daaji: { workers: 4 } };
const WEEKLY_APPS = Object.keys(APPS);
// auto plan: weekday (1 = Monday ... 5 = Friday) -> suites run after in-en that night. Balanced on the 15-Dec-2026 timings
// (minutes at 4 workers: ke 59 global 49 us 17 | no-no 52 in-tl 40 jp 40 | in-hi 33 in-mr 25 sg 36 uk 31 lv 20 |
//  ru 30 ro 24 no-en 26 si 18 Books 17 HFN_Schools 29 | ua 15 hr 15 + the remaining application suites ~80).
const NIGHTLY = {
    1: ['ke', 'global', 'us'],
    2: ['no-no', 'in-tl', 'jp'],
    3: ['in-hi', 'in-mr', 'sg', 'uk', 'lv'],
    4: ['ru', 'ro', 'no-en', 'si', 'Books', 'HFN_Schools'],
    5: ['ua', 'hr', 'HFN_Gitopadesh', 'World_Meditation_Day', 'HIS_Kanha', 'HIS_Tiruppur', 'HIS_Thumkunta', 'HFN_Heartspot', 'HFN_Magazine', 'Daaji'],
};
{ // every weekly suite must be in exactly one night
    const all = Object.values(NIGHTLY).flat();
    const missing = [...WEEKLY, ...WEEKLY_APPS].filter((l) => !all.includes(l));
    const twice = all.filter((l, i) => all.indexOf(l) !== i);
    if (missing.length || twice.length) throw new Error(`NIGHTLY split: missing ${missing.join(',') || '-'} / listed twice ${twice.join(',') || '-'}`);
}
const MAX_WORKERS = {}; // per-locale cap, e.g. { uk: 2 } if a locale runs out of memory (uk passed at 4 on 23-Nov-2026)

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; };
const plan = opt('--plan', 'auto');
const sendMail = !args.includes('--no-mail');
// --include <summary-dir,...>: also report locales/suites finished by earlier runs (e.g. resuming a run cut short by a restart)
const includeDirs = opt('--include', '').split(',').map((s) => s.trim()).filter(Boolean);

// ---------- the week's progress (auto plan): logs/scheduled/week-<monday>.json = { nights: { "<weekday>": "<summary dir>" } } ----------
const today = process.env.HFN_TODAY ? new Date(process.env.HFN_TODAY + "T20:00:00") : new Date(); // HFN_TODAY=YYYY-MM-DD only to try the plan (with --dry-run)
const weekday = today.getDay(); // 0 Sunday ... 6 Saturday
const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((weekday + 6) % 7));
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const WEEK_FILE = path.join(ROOT, 'logs', 'scheduled', `week-${ymd(monday)}.json`);
const readWeek = () => { try { return JSON.parse(fs.readFileSync(WEEK_FILE, 'utf8')); } catch { return { nights: {} }; } };
let nightsRun = []; // the weekdays whose suites this auto run covers (its own night + missed earlier nights)

function locales(p) {
    if (p === 'auto') {
        const week = readWeek();
        const last = Math.min(weekday === 0 ? 7 : weekday, 5); // Sat/Sun: catch up the whole week's missed nights
        nightsRun = [];
        for (let n = 1; n <= last; n++) if (n === weekday || !week.nights[n]) nightsRun.push(n);
        return [...DAILY, ...nightsRun.flatMap((n) => NIGHTLY[n])];
    }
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
    if (age < 16) { log(`Another scheduled run is still going (lock ${LOCK}, ${age.toFixed(1)} h old) - not starting a second one.`); process.exit(0); }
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
if (args.includes("--dry-run")) { log(`--dry-run: would run ${list.join(", ")}`); process.exit(0); }

const SUMMARY_DIR = path.join(ROOT, 'logs', 'scheduled', `summary-${stamp}`);
const workers = Number(process.env.HFN_WORKERS || 4); // 4 = what this PC (8 CPUs, 16 GB) handles reliably; 5+ makes live-site checks time out
const started = Date.now();
log(`HFN scheduled run - plan "${plan}": ${list.join(', ')} | workers ${workers} | log ${LOG}`);
if (plan === 'auto') {
    const missed = nightsRun.filter((n) => n !== weekday);
    if (missed.length) log(`Catching up night(s) that did not run this week: ${missed.map((n) => ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][n]).join(', ')}`);
}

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
const note = `Local scheduled run on ${process.env.COMPUTERNAME || 'this PC'} - ${mins} min. Excel sheets: ${path.join(ROOT, 'docs', 'Heartfulness.org')}\\<locale>\\${list.some(isApp) ? ` and ${path.join(ROOT, 'docs')}\\<${WEEKLY_APPS.join('|')}>\\` : ''} | log: ${LOG}`;
const html = path.join(SUMMARY_DIR, 'mail.html');
fs.mkdirSync(SUMMARY_DIR, { recursive: true });
const included = [];
for (const d of includeDirs) {
    const dir = path.isAbsolute(d) ? d : path.join(LOG_DIR, d);
    if (!fs.existsSync(dir)) { log(`--include: ${dir} not found`); continue; }
    for (const f of fs.readdirSync(dir).filter((x) => /^summary-.+\.json$/.test(x))) {
        const to = path.join(SUMMARY_DIR, f);
        if (fs.existsSync(to)) continue; // this run's own result wins
        fs.copyFileSync(path.join(dir, f), to);
        included.push(f.replace(/^summary-|\.json$/g, ''));
    }
}
if (included.length) { log(`Included earlier results: ${included.join(', ')}`); list.unshift(...included.filter((l) => !list.includes(l))); }
const r = spawnSync('node', ['scripts/Heartfulness.org/ci-summary.js', 'email', SUMMARY_DIR, note, html], { cwd: ROOT, encoding: 'utf8' });
const status = (r.stdout || '').trim().split(/\s+/).pop() || 'FAILED';
log(`Overall: ${status} (${mins} min)`);

// remember which nights of the week are done (their summaries feed the weekly e-mail)
let weekDone = false;
if (plan === 'auto' && nightsRun.length) {
    const week = readWeek();
    for (const n of nightsRun) week.nights[n] = path.basename(SUMMARY_DIR);
    fs.writeFileSync(WEEK_FILE, JSON.stringify(week, null, 2));
    weekDone = [1, 2, 3, 4, 5].every((n) => week.nights[n]) && !week.weeklyMailed;
}

if (!sendMail) { log('--no-mail: e-mail not sent. Body: ' + html); process.exit(0); }
if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) { log('GMAIL_USER / GMAIL_APP_PASSWORD missing in .env - e-mail not sent.'); process.exit(0); }

/** E-mail one report: the summary body plus the suites' Excel sheets (scenario sheets first; issue logs while < 18 MB). */
function mailReport(title, mailStatus, suites, body) {
    const files = [];
    let size = 0;
    for (const kind of ['Test_Scenarios', 'Issue_Log']) {
        for (const loc of suites) {
            const f = isApp(loc) ? path.join(ROOT, 'docs', loc, `${loc}_${kind}.xlsx`) : path.join(ROOT, 'docs', 'Heartfulness.org', loc, `HFN_${loc}_${kind}.xlsx`);
            if (!fs.existsSync(f)) continue;
            const s = fs.statSync(f).size;
            if (size + s > 18 * 1024 * 1024) continue;
            files.push(f); size += s;
        }
    }
    const d = new Date();
    const subject = `${title} ${mailStatus} - ${suites.join(' ')} - ${pad(d.getDate())}-${d.toLocaleString('en-GB', { month: 'short' })}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const mailEnv = { MAIL_SUBJECT: subject, MAIL_HTML: body, MAIL_ATTACH: files.join('|'), MAIL_TO: process.env.MAIL_TO || process.env.GMAIL_USER };
    return run('python scripts/Heartfulness.org/send_mail.py', mailEnv, 35); // up to 3 tries of up to 10 min each
}

mailReport('HFN regression', status, list, html);

// ---------- weekly e-mail: once every night of the week has run (normally Friday night) ----------
if (weekDone) {
    const week = readWeek();
    const WEEK_DIR = path.join(LOG_DIR, `summary-week-${ymd(monday)}`);
    fs.rmSync(WEEK_DIR, { recursive: true, force: true });
    fs.mkdirSync(WEEK_DIR, { recursive: true });
    // newest night first: its result for a suite (e.g. in-en, which runs every night) wins
    const dirs = [...new Set(Object.keys(week.nights).sort((a, b) => b - a).map((n) => week.nights[n]))];
    const suites = [];
    for (const dn of dirs) {
        const dir = path.join(LOG_DIR, dn);
        if (!fs.existsSync(dir)) continue;
        for (const f of fs.readdirSync(dir).filter((x) => /^summary-.+\.json$/.test(x))) {
            const to = path.join(WEEK_DIR, f);
            if (fs.existsSync(to)) continue;
            fs.copyFileSync(path.join(dir, f), to);
            suites.push(f.replace(/^summary-|\.json$/g, ''));
        }
    }
    const order = [...DAILY, ...Object.values(NIGHTLY).flat()];
    suites.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const weekHtml = path.join(WEEK_DIR, 'mail.html');
    const weekNote = `Weekly regression ${ymd(monday)} - combined results of the Monday-Friday nightly runs (${dirs.join(', ')}) on ${process.env.COMPUTERNAME || 'this PC'}. in-en: latest night.`;
    const wr = spawnSync('node', ['scripts/Heartfulness.org/ci-summary.js', 'email', WEEK_DIR, weekNote, weekHtml], { cwd: ROOT, encoding: 'utf8' });
    const weekStatus = (wr.stdout || '').trim().split(/\s+/).pop() || 'FAILED';
    log(`Weekly (${suites.length} suites): ${weekStatus}`);
    if (mailReport('HFN WEEKLY regression', weekStatus, suites, weekHtml) === 0) {
        week.weeklyMailed = path.basename(WEEK_DIR);
        fs.writeFileSync(WEEK_FILE, JSON.stringify(week, null, 2));
    }
}
