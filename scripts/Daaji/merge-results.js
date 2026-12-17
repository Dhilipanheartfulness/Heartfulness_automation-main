// Merge Playwright JSON results of the Daaji suite: the first file is the full run, the next ones are re-runs of some parts
// (e.g. after a crash of the PC). A part (spec) found in a later file replaces the same part of the earlier files.
// Usage: node scripts/Daaji/merge-results.js <out.json> <full-run.json> <re-run.json> [<re-run.json> ...]
const fs = require('fs');

const [out, base, ...later] = process.argv.slice(2);
if (!out || !base) { console.error('usage: merge-results.js <out.json> <full-run.json> <re-run.json>...'); process.exit(1); }
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const key = (file, sp) => `${file}::${sp.title}`;

/** Every spec of a result file: key -> spec. */
function specs(json) {
    const map = new Map();
    const walk = (s, file) => {
        const f = s.file || file;
        for (const sp of s.specs || []) map.set(key(f, sp), sp);
        for (const c of s.suites || []) walk(c, f);
    };
    for (const s of json.suites) walk(s, s.file);
    return map;
}

const merged = read(base);
const replace = new Map();
for (const f of later) for (const [k, sp] of specs(read(f))) replace.set(k, { sp, from: f });

let n = 0;
const walk = (s, file) => {
    const f = s.file || file;
    s.specs = (s.specs || []).map((sp) => { const r = replace.get(key(f, sp)); if (r) { n++; console.log(`  ${sp.title}  <- ${r.from}`); return r.sp; } return sp; });
    for (const c of s.suites || []) walk(c, f);
};
for (const s of merged.suites) walk(s, s.file);
fs.writeFileSync(out, JSON.stringify(merged));
console.log(`${out}: ${n} part(s) taken from the re-runs`);
