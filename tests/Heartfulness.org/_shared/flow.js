// Screen-suite runner: every scenario of a screen runs as a STEP of ONE Playwright test,
// in ONE browser session, one after another (a "flow").
//
// Usage in a spec file:
//     const test = require('./helpers/flow').createFlow('HFN in-en | Header');
//     test.describe('About menu', () => {
//         test.beforeEach(async ({ page }) => { ... });          // runs before every scenario in this group
//         test('HFN-HDR-003 | About menu lists ...', async ({ page }) => { ... });
//     });
//     base.test.use(test.options); base.test(test.title, test.body);   // registers the single flow test
//
// Behaviour
//  * Each scenario is shown as a named step in the report (pass / fail).
//  * A failing scenario does NOT stop the flow: it is marked failed (soft assertion + screenshot),
//    the browser recovers (extra tabs closed, fresh page if the step hung) and the next scenario runs.
//  * H.knownDefect(test, 'DEF-xxx', ...) inside a scenario marks it as a known site defect:
//    failing = "known defect" (not a failure); passing = flagged "defect appears fixed" (soft failure).
//  * test.skip(condition, reason) skips just that scenario.
//  * Every scenario result is written as a 'scenario' annotation {id, status, title, error}
//    (used by scripts/Heartfulness.org/build_hfn_in_en_scenarios.py and scripts/Heartfulness.org/run-hfn-suites.js).
//  * Worker crash recovery: if the worker process dies mid-part (Windows 0xC0000409 / out of memory, seen on
//    random pages when the PC is short of RAM), Playwright's retry (--retries=1) runs the part again in a fresh
//    worker. A part that FINISHED (even with failures) is not run again: its retry replays the stored results.
const fs = require('fs');
const os = require('os');
const path = require('path');
const base = require('@playwright/test');
const { takeScreenshot } = require('../../../utils/CommonClass');

const DEFAULT_STEP_TIMEOUT = 90000;

/** Results of a part that ran to the end, kept so a Playwright retry can tell "finished" from "worker crashed". */
const DONE_DIR = path.join(os.tmpdir(), 'hfn-flow-done');
const doneFile = (testInfo) => path.join(DONE_DIR, `${testInfo.testId}.json`);

class SkipScenario extends Error {}

function createFlow(suiteName) {
    const root = { name: '', parent: null, beforeEach: [], isolate: false };
    let group = root;
    const scenarios = [];
    let testInfoRef = null;
    let state = null; // per-scenario state while running

    const flow = function scenario(title, fn) {
        scenarios.push({ title, fn, group });
    };

    flow.describe = (name, cb) => {
        const parent = group;
        group = { name, parent, beforeEach: [], isolate: parent.isolate };
        cb();
        group = parent;
    };
    flow.describe.configure = () => {};
    flow.beforeEach = (fn) => { group.beforeEach.push(fn); };
    flow.afterEach = () => {}; // failure screenshots are handled by the runner
    flow.use = (options) => {
        // storageState => every scenario starts logged-out (cookies + storage cleared)
        if (options && options.storageState) group.isolate = true;
        base.test.use(options);
    };
    flow.skip = (condition, reason) => {
        if (condition === undefined || condition === true) throw new SkipScenario(reason || 'skipped');
        if (typeof condition === 'string') throw new SkipScenario(condition);
    };
    flow.fail = (condition, description) => { if (condition && state) state.knownDefect = description || 'known defect'; };
    flow.info = () => testInfoRef;
    // On a re-run (after a failure) every scenario gets 50% more time: the PC was busy on the first attempt.
    flow.setTimeout = (ms) => { if (state) state.timeout = state.rerun ? Math.round(ms * 1.5) : ms; };
    flow.slow = () => { if (state) state.timeout = DEFAULT_STEP_TIMEOUT * 3; };
    flow.step = base.test.step;

    // The spec file registers the test itself (so reports point at the spec file):
    //     base.test.use(test.options); base.test(test.title, test.body);
    flow.title = suiteName;
    flow.options = { actionTimeout: 20000, navigationTimeout: 60000 };
    // Runs the given scenarios one after another in ONE browser page (a "part" of the screen suite).
    const makeBody = (list, label) => async ({ page, context, request, browserName }, testInfo) => {
            testInfoRef = testInfo;
            testInfo.setTimeout(0); // the flow controls time per scenario
            if (testInfo.retry === 0) fs.rmSync(doneFile(testInfo), { force: true });
            else if (fs.existsSync(doneFile(testInfo))) {
                // This part already ran to the end on the first attempt (its failures are real, each scenario was
                // re-run once already): report the same results again instead of running it a third time.
                const stored = JSON.parse(fs.readFileSync(doneFile(testInfo), 'utf8'));
                console.log(`${label}: finished on the first attempt - results reported again, not re-run`);
                for (const rec of stored) {
                    testInfo.annotations.push({ type: 'scenario', description: JSON.stringify(rec) });
                    if (rec.status === 'fail' || rec.status === 'defect-fixed') base.expect.soft(rec.status, `${rec.title}: ${rec.error}`).toBe('pass');
                }
                return;
            } else console.log(`${label}: the worker crashed on the first attempt - running this part again in a fresh worker`);
            // Lighter pages: block analytics / ad trackers (not under test; they cost CPU and bandwidth when
            // many browsers run in parallel). reCAPTCHA, Google Maps and YouTube are NOT blocked.
            await context.route(TRACKERS, (route) => route.abort()).catch(() => {});
            await addConsentCookie(context);
            let current = page;
            const results = [];
            let networkSuspect = false; // set after a network error; the next scenario waits for the connection

            for (const sc of list) {
                const id = sc.title.split('|')[0].trim();
                state = { knownDefect: null, timeout: DEFAULT_STEP_TIMEOUT };
                const errorsBefore = testInfo.errors.length;
                let status = 'pass';
                let error = '';
                let timedOut = false;
                let rerunError = ''; // error of the first attempt when the scenario was re-run once
                let actual = ''; // the real assertion message behind a known defect (to re-verify inherited defects)

                await base.test.step(sc.title, async () => {
                    const chain = [];
                    for (let g = sc.group; g; g = g.parent) chain.unshift(g);
                    for (let attempt = 1; ; attempt++) {
                    // After a network problem, never start a scenario while the PC is offline - wait for the connection first.
                    if (networkSuspect) { await waitForNetwork(id); networkSuspect = false; }
                    const fixtures = { page: current, context, request, browserName };
                    let networkFail = false;
                    try {
                        if (chain.some((g) => g.isolate)) await resetSession(context, current);
                        const work = (async () => {
                            for (const g of chain) for (const hook of g.beforeEach) await hook(fixtures, testInfo);
                            await sc.fn(fixtures, testInfo);
                        })();
                        await withTimeout(work, () => state.timeout, () => { timedOut = true; });
                        if (testInfo.errors.length > errorsBefore) throw new Error(testInfo.errors[testInfo.errors.length - 1].message || 'soft assertion failed');
                        status = state.knownDefect ? 'defect-fixed' : 'pass';
                    } catch (e) {
                        if (e instanceof SkipScenario) { status = 'skipped'; error = e.message; }
                        else if (isNetworkError(e.message) || testInfo.errors.slice(errorsBefore).some((x) => isNetworkError(x.message))
                                 || !(await isOnline())) {
                            // The PC / DNS lost the connection - not a site defect and not a known defect.
                            networkFail = true;
                            networkSuspect = true;
                            status = 'fail';
                            error = '[NETWORK - internet connection lost, not a site defect] ' + clean(e.message);
                        } else if (state.knownDefect) {
                            status = 'known-defect';
                            error = state.knownDefect;
                            actual = clean(e.message);
                            testInfo.errors.splice(errorsBefore); // a known defect is not a suite failure
                            await saveDefectEvidence(current, testInfo, state.knownDefect);
                        } else { status = 'fail'; error = clean(e.message); }
                    }
                    // A genuine failure (not network, not a known defect) gets ONE re-run: a real site
                    // defect fails again and is reported; a one-off timing hiccup (slow external host, carousel moving,
                    // lazy content shifting the page) passes and is recorded as "passed on re-run".
                    const flakyRetry = status === 'fail' && !networkFail && !rerunError && attempt < NETWORK_ATTEMPTS;
                    if (!flakyRetry && (!networkFail || attempt >= NETWORK_ATTEMPTS)) break;
                    if (flakyRetry) {
                        rerunError = error;
                        console.log(`   ~ ${id}: failed on attempt ${attempt} (${error.slice(0, 120)}) - re-running once`);
                        // same page as the first attempt (scenarios may build on the page state); a hung page is replaced below
                    } else {
                    // Network drop: discard this attempt, recover the page, wait for the connection and re-run the scenario.
                    console.log(`   ~ ${id}: network error on attempt ${attempt} - waiting for the connection and re-running`);
                    }
                    testInfo.errors.splice(errorsBefore);
                    for (const p of context.pages()) if (p !== current) await p.close().catch(() => {});
                    if (timedOut || current.isClosed()) {
                        const fresh = await context.newPage();
                        await current.close().catch(() => {});
                        current = fresh;
                    }
                    state = rerunError
                        ? { knownDefect: null, timeout: DEFAULT_STEP_TIMEOUT * 1.5, rerun: true }
                        : { knownDefect: null, timeout: DEFAULT_STEP_TIMEOUT };
                    status = 'pass'; error = ''; timedOut = false;
                    if (rerunError) await new Promise((r) => setTimeout(r, 5000)); // let the busy moment pass
                    }
                    if (status === 'fail' || status === 'defect-fixed') {
                        if (!current.isClosed()) await takeScreenshot(current, `${id}_failed`).catch(() => {});
                        if (testInfo.errors.length === errorsBefore) {
                            base.expect.soft(status, status === 'defect-fixed'
                                ? `${sc.title}: ${state.knownDefect} - now PASSES, the defect looks fixed (remove knownDefect)`
                                : `${sc.title}: ${error}`).toBe('pass');
                        }
                    }
                });

                // Recovery so the next scenario starts clean: close extra tabs; replace a hung page.
                for (const p of context.pages()) if (p !== current) await p.close().catch(() => {});
                if (timedOut || current.isClosed()) {
                    const fresh = await context.newPage();
                    await current.close().catch(() => {});
                    current = fresh;
                }
                const rec = { id, status, title: sc.title, error };
                if (rerunError && status === 'pass') rec.passedOnRerun = rerunError; // flaky once, passed on the re-run
                if (actual) rec.actual = actual.slice(0, 600);
                results.push(rec);
                testInfo.annotations.push({ type: 'scenario', description: JSON.stringify(rec) });
            }

            const count = (s) => results.filter((r) => r.status === s).length;
            const reruns = results.filter((r) => r.passedOnRerun);
            const line = `${label}: ${results.length} scenarios - pass ${count('pass')}${reruns.length ? ` (${reruns.length} on re-run)` : ''}, known-defect ${count('known-defect')}, skipped ${count('skipped')}, FAIL ${count('fail')}, defect-fixed ${count('defect-fixed')}`;
            console.log(line);
            for (const r of reruns) console.log(`   ~ ${r.title} -> passed on re-run (first attempt: ${r.passedOnRerun.slice(0, 160)})`);
            for (const r of results.filter((x) => x.status === 'fail' || x.status === 'defect-fixed')) console.log(`   x ${r.title} -> ${r.error.slice(0, 200)}`);
            await testInfo.attach('scenario-results.json', { body: JSON.stringify(results, null, 1), contentType: 'application/json' });
            try { fs.mkdirSync(DONE_DIR, { recursive: true }); fs.writeFileSync(doneFile(testInfo), JSON.stringify(results)); } catch (e) { /* crash recovery only */ }
    };
    // Whole screen as ONE test (kept for compatibility: base.test(test.title, test.body)).
    flow.body = (fixtures, testInfo) => makeBody(scenarios, suiteName)(fixtures, testInfo);

    /**
     * Register the screen suite as PARTS that Playwright runs in parallel on different workers (much faster
     * with --workers=4/8 than one long test per screen):
     *  - one part per top-level test.describe section;
     *  - a section whose scenarios are independent (it has a beforeEach that opens the page) is split further
     *    into chunks of at most PART_SIZE scenarios;
     *  - a section without beforeEach stays whole and in order (its scenarios may build on each other).
     * Every scenario still runs exactly once, with the same id / title / annotations.
     */
    // `define` must be called FROM the spec file (Playwright takes the test's file/line from the caller):
    //     test.register((title, body) => base.test(title, body));
    flow.register = (define) => {
        base.test.use(flow.options);
        const sections = [];
        for (const sc of scenarios) {
            let top = sc.group;
            while (top.parent && top.parent !== root) top = top.parent;
            let sec = sections.find((x) => x.group === top);
            if (!sec) sections.push(sec = { group: top, list: [] });
            sec.list.push(sc);
        }
        const parts = [];
        for (const sec of sections) {
            const independent = sec.group !== root && sec.group.beforeEach.length > 0;
            const size = independent ? PART_SIZE : sec.list.length;
            const chunks = Math.ceil(sec.list.length / size);
            for (let i = 0; i < chunks; i++) {
                const name = (sec.group.name || 'scenarios') + (chunks > 1 ? ` (${i + 1}/${chunks})` : '');
                parts.push({ name, list: sec.list.slice(i * size, (i + 1) * size) });
            }
        }
        if (parts.length <= 1) { define(suiteName, makeBody(scenarios, suiteName)); return; }
        base.test.describe.configure({ mode: 'parallel' });
        for (const p of parts) define(`${suiteName} > ${p.name}`, makeBody(p.list, `${suiteName} > ${p.name}`));
    };

    return flow;
}

/** Third-party analytics / advertising hosts blocked in test browsers. */
const TRACKERS = /^https?:\/\/([^/]*\.)?(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googleadservices\.com|googlesyndication\.com|facebook\.net|connect\.facebook\.com|hotjar\.com|clarity\.ms|mixpanel\.com|segment\.(io|com)|linkedin\.com\/(px|li)\/|snap\.licdn\.com|bat\.bing\.com)\//i;

/** Largest number of independent scenarios run in one part (see flow.register). */
const PART_SIZE = 12;

/**
 * Evidence for the Issue Log: when a scenario hits a known defect, save a screenshot of the page with a red banner
 * (defect ID + description) as docs/Heartfulness.org/<locale>/Defect_Evidence/<DEF-ID>.png. An existing file is
 * kept (hand-made evidence from scripts/Heartfulness.org/capture_*_defect_evidence.js wins), so this only fills gaps.
 */
async function saveDefectEvidence(page, testInfo, knownDefect) {
    try {
        const fs = require('fs');
        const path = require('path');
        const id = (String(knownDefect).match(/^DEF-[A-Z0-9-]+/) || [])[0];
        const file_ = testInfo.file.replace(/\\/g, '/');
        const locale = (file_.match(/Heartfulness\.org\/([^/]+)\//) || [])[1];
        // other application suites that use this flow (tests/HFN_Books, tests/HFN_Schools, ...) -> docs/<project>/Defect_Evidence
        const project = locale ? null : (file_.match(/\/tests\/([^/]+)\//) || [])[1];
        if (!id || !(locale || project) || !page || page.isClosed()) return;
        const dir = locale
            ? path.join(__dirname, '..', '..', '..', 'docs', 'Heartfulness.org', locale, 'Defect_Evidence')
            : path.join(__dirname, '..', '..', '..', 'docs', project, 'Defect_Evidence');
        const file = path.join(dir, `${id}.png`);
        if (fs.existsSync(file)) return;
        fs.mkdirSync(dir, { recursive: true });
        await page.evaluate((t) => {
            const d = document.createElement('div');
            d.id = '__qa_banner';
            d.textContent = t;
            Object.assign(d.style, { position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: 2147483647, background: '#b00020', color: '#fff',
                font: '600 14px Arial, sans-serif', padding: '10px 14px', whiteSpace: 'pre-wrap' });
            document.body.appendChild(d);
        }, `${knownDefect}`.slice(0, 400)).catch(() => {});
        await page.screenshot({ path: file, timeout: 10000 }).catch(() => {});
        await page.evaluate(() => document.getElementById('__qa_banner')?.remove()).catch(() => {});
    } catch (e) { /* evidence is best effort - never fail a scenario because of it */ }
}

/** How many times a scenario is run when it fails only because the internet connection dropped. */
const NETWORK_ATTEMPTS = 3;
/** Longest time to wait for the connection to come back before running a scenario anyway. */
const NETWORK_WAIT_MS = 5 * 60 * 1000;

const NETWORK_ERROR = /ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ERR_NAME_RESOLUTION_FAILED|ERR_NETWORK_CHANGED|ERR_NETWORK_IO_SUSPENDED|ERR_NETWORK_ACCESS_DENIED|ERR_ADDRESS_UNREACHABLE|ERR_CONNECTION_(RESET|CLOSED|REFUSED|ABORTED|FAILED|TIMED_OUT)|ERR_PROXY_CONNECTION_FAILED|ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ENETUNREACH|ENETDOWN|EHOSTUNREACH|socket hang up/i;
const isNetworkError = (msg = '') => NETWORK_ERROR.test(msg);

/** True when heartfulness.org answers at all (any HTTP status). */
async function isOnline() {
    try {
        await fetch('https://heartfulness.org/in-en/', { method: 'HEAD', signal: AbortSignal.timeout(15000) });
        return true;
    } catch (e) { return false; }
}

/** Block until the connection is back (or NETWORK_WAIT_MS passes). Returns immediately when online. */
async function waitForNetwork(id) {
    if (await isOnline()) return;
    const started = Date.now();
    console.log(`   ~ ${id}: no internet connection - waiting for it to come back`);
    while (Date.now() - started < NETWORK_WAIT_MS) {
        await new Promise((r) => setTimeout(r, 5000));
        if (await isOnline()) {
            console.log(`   ~ ${id}: connection restored after ${Math.round((Date.now() - started) / 1000)}s`);
            return;
        }
    }
    console.log(`   ~ ${id}: still offline after ${NETWORK_WAIT_MS / 60000} min - running anyway`);
}

/**
 * Cookie banner ("We value your privacy" - Accept All / Essential Cookies / Manage Cookies, added to the site
 * 2026-12-15). It covers the bottom half of the phone screen and the desktop footer and swallows clicks there,
 * so every browser starts with the consent the site stores after "Essential Cookies" (cookie hfn_consent,
 * action reject_all = only necessary cookies, so test visits are not counted in analytics).
 * If the site changes the banner text (bannerTextHash) the banner can show again: hfn.dismissOverlays()
 * then clicks "Essential Cookies" itself.
 */
const CONSENT = {
    policyVersion: '1.0',
    bannerTextHash: '3a4cf1c7c96fe86318bff134341926bd308f1c62435ef42e01c5785b98fe0c1c',
    action: 'reject_all',
    categories: { necessary: true, functional: false, analytics: false, marketing: false },
    domain: 'heartfulness.org',
};
async function addConsentCookie(context) {
    const value = encodeURIComponent(JSON.stringify({
        consentId: 'hfn-automation', ...CONSENT, locale: 'in-en', timestamp: new Date().toISOString(),
    }));
    await context.addCookies([{
        name: 'hfn_consent', value, domain: 'heartfulness.org', path: '/',
        expires: Math.floor(Date.now() / 1000) + 30 * 86400, secure: true, sameSite: 'Lax',
    }]).catch(() => {});
}

/** Logged-out start: clear cookies and web storage for heartfulness.org (the cookie-banner consent is kept). */
async function resetSession(context, page) {
    await context.clearCookies();
    await addConsentCookie(context);
    try {
        await page.goto('https://heartfulness.org/in-en/', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    } catch (e) { /* best effort */ }
}

/** Race a scenario against its (adjustable) timeout. */
function withTimeout(promise, getTimeout, onTimeout) {
    const started = Date.now();
    let timer;
    const guard = new Promise((_, reject) => {
        timer = setInterval(() => {
            if (Date.now() - started > getTimeout()) {
                clearInterval(timer);
                onTimeout();
                reject(new Error(`Scenario timed out after ${Math.round(getTimeout() / 1000)}s`));
            }
        }, 500);
    });
    promise.catch(() => {}); // a timed-out scenario may reject later; ignore
    return Promise.race([promise, guard]).finally(() => clearInterval(timer));
}

const clean = (msg = '') => msg.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => l.trim()).slice(0, 3).join(' | ').slice(0, 400);

module.exports = { createFlow };
