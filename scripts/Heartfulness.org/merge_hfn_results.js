#!/usr/bin/env node
/*
 * Merges Playwright JSON reports PER SPEC FILE: for every spec file, the LAST report that contains it wins.
 * Use it after re-running some screens, so the Excel builders (which key scenarios by title) see no stale rows.
 *
 *   node scripts/Heartfulness.org/merge_hfn_results.js <out.json> <full-run.json> <rerun.json> [more-reruns.json ...]
 */
const fs = require('fs');

const [out, ...inputs] = process.argv.slice(2);
if (!out || inputs.length < 2) {
    console.log('Usage: node scripts/Heartfulness.org/merge_hfn_results.js <out.json> <full-run.json> <rerun.json> [...]');
    process.exit(1);
}
const reports = inputs.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const base = reports[0];
const byFile = new Map();
reports.forEach((r, i) => {
    for (const s of r.suites || []) byFile.set(s.file, { suite: s, from: inputs[i] });
});
base.suites = [...byFile.values()].map((x) => x.suite);
// Recount the run totals from the merged tests (ci-summary reads stats.unexpected; the full run's
// totals would still count the tests that the re-run fixed).
if (base.stats) {
    const count = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
    const walk = (s) => {
        (s.suites || []).forEach(walk);
        (s.specs || []).forEach((sp) => sp.tests.forEach((t) => { if (t.status in count) count[t.status]++; }));
    };
    base.suites.forEach(walk);
    Object.assign(base.stats, count);
}
fs.writeFileSync(out, JSON.stringify(base, null, 1));
for (const [file, { from }] of byFile) console.log(`${file.padEnd(48)} <- ${from}`);
console.log(`merged ${byFile.size} spec files -> ${out}`);
