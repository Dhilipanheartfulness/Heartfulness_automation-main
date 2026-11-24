#!/usr/bin/env node
/**
 * CI helper for the scheduled GitHub Actions run (.github/workflows/hfn-regression.yml).
 *
 *   node scripts/Heartfulness.org/ci-summary.js locale <code> <results.json> <out-dir>
 *       -> <out-dir>/summary-<code>.json : scenario counts + failing / known-defect ids of ONE locale
 *   node scripts/Heartfulness.org/ci-summary.js email <dir-with-summaries> <run-url|note> <out.html>
 *       -> one HTML e-mail body for all locales of the run; prints the overall status (PASSED / FAILED)
 *
 * Scenario results come from the 'scenario' annotations written by tests/Heartfulness.org/_shared/flow.js.
 */
const fs = require('fs');
const path = require('path');

function scenarios(resultsPath) {
    const out = {};
    if (!fs.existsSync(resultsPath)) return out;
    const raw = fs.readFileSync(resultsPath, 'utf8');
    const data = JSON.parse(raw.slice(raw.indexOf('{')));
    const walk = (s) => {
        (s.suites || []).forEach(walk);
        for (const sp of s.specs || []) {
            for (const t of sp.tests || []) {
                const res = (t.results || []).slice(-1)[0] || {};
                for (const a of [...(res.annotations || []), ...(t.annotations || [])]) {
                    if (a.type !== 'scenario') continue;
                    try { const x = JSON.parse(a.description); out[x.title || x.id] = x; /* ids repeat per page, titles do not */ } catch (e) { /* not a scenario record */ }
                }
            }
        }
    };
    (data.suites || []).forEach(walk);
    return { list: Object.values(out), crashed: (data.errors || []).length, stats: data.stats || {} };
}

function locale(code, resultsPath, outDir) {
    const { list = [], crashed = 0, stats = {} } = scenarios(resultsPath);
    const count = (st) => list.filter((x) => x.status === st).length;
    const short = (x) => `${x.id} | ${(x.title || '').split(' | ').slice(1).join(' | ').slice(0, 110)}${x.error ? ' -> ' + String(x.error).slice(0, 160) : ''}`;
    const summary = {
        locale: code,
        total: list.length,
        pass: count('pass'),
        knownDefect: count('known-defect'),
        skipped: count('skipped'),
        fail: count('fail'),
        defectFixed: count('defect-fixed'),
        // a test that crashed before its scenarios ran (e.g. browser crash) leaves Playwright "unexpected" results
        unexpected: stats.unexpected || 0,
        crashed,
        failures: list.filter((x) => x.status === 'fail').map(short),
        fixed: list.filter((x) => x.status === 'defect-fixed').map(short),
        noReport: !fs.existsSync(resultsPath),
    };
    summary.status = (summary.noReport || summary.fail || summary.defectFixed || summary.crashed || (summary.unexpected && !summary.fail)) ? 'FAILED' : 'PASSED';
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, `summary-${code}.json`), JSON.stringify(summary, null, 2));
    console.log(`${code}: ${summary.status} - ${summary.total} scenarios, pass ${summary.pass}, known-defect ${summary.knownDefect}, FAIL ${summary.fail}, defect-fixed ${summary.defectFixed}`);
}

function email(dir, runUrl, outHtml) {
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^summary-.+\.json$/.test(f)) : [];
    const all = files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((a, b) => a.locale.localeCompare(b.locale));
    const overall = !all.length || all.some((s) => s.status !== 'PASSED') ? 'FAILED' : 'PASSED';
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const colour = (st) => (st === 'PASSED' ? '#1a7f37' : '#cf222e');
    const rows = all.map((s) => `<tr><td><b>${s.locale}</b></td><td style="color:${colour(s.status)}"><b>${s.status}</b></td><td>${s.total}</td><td>${s.pass}</td><td>${s.knownDefect}</td><td>${s.fail}</td><td>${s.defectFixed}</td><td>${s.skipped}</td></tr>`).join('');
    const details = all.filter((s) => s.failures.length || s.fixed.length || s.noReport || s.crashed).map((s) => `
        <h3>${s.locale}</h3>
        ${s.noReport ? '<p style="color:#cf222e">No test report - the run did not complete (see the workflow log).</p>' : ''}
        ${s.crashed ? `<p style="color:#cf222e">${s.crashed} runner error(s) (e.g. a browser crash) - see the workflow log.</p>` : ''}
        ${s.failures.length ? `<p><b>Failed scenarios</b></p><ul>${s.failures.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${s.fixed.length ? `<p><b>Known defects that now PASS (looks fixed - remove the knownDefect)</b></p><ul>${s.fixed.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`).join('');
    const html = `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px">
        <h2 style="color:${colour(overall)}">Heartfulness regression: ${overall}</h2>
        ${/^https?:/.test(runUrl)
            ? `<p>Run: <a href="${runUrl}">${runUrl}</a> (reports, Excel files and screenshots are attached to the run as artifacts)</p>`
            : `<p>${esc(runUrl)}</p>`}
        <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
            <tr style="background:#f6f8fa"><th>Locale</th><th>Status</th><th>Scenarios</th><th>Pass</th><th>Known defect</th><th>FAIL</th><th>Defect fixed</th><th>Skipped</th></tr>
            ${rows || '<tr><td colspan="8">No locale produced a summary - see the workflow log.</td></tr>'}
        </table>
        ${details}
        <p style="color:#57606a">"Known defect" = a logged site bug that still exists (expected). FAIL = a new problem to look at.</p></div>`;
    fs.writeFileSync(outHtml, html);
    console.log(overall);
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'locale') locale(...args);
else if (mode === 'email') email(...args);
else { console.error('usage: ci-summary.js locale <code> <results.json> <out-dir> | email <dir> <run-url> <out.html>'); process.exit(1); }
