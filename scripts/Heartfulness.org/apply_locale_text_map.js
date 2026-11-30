#!/usr/bin/env node
/**
 * Applies a text map built by align_locale_texts.js to a scaffolded language suite.
 *
 *   node scripts/Heartfulness.org/apply_locale_text_map.js <target-locale> <source-locale> [--dry]
 *
 * Replaces every quoted string literal ('...' or "...") in tests/Heartfulness.org/<target>/*.spec.js and
 * helpers/hfn.js whose text is a key of data/Heartfulness.org/<target>/text-map-<source>.json with the mapped text.
 * Lines that declare a scenario / suite title or a known-defect description are left alone (they stay in English),
 * and so are URLs and paths. The map pairs texts by POSITION on the page, so check the report: every replacement
 * is listed in data/Heartfulness.org/<target>/text-map-applied.txt - verify doubtful pairs on the live page.
 */
const fs = require('fs');
const path = require('path');

const [DST, SRC] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const DRY = process.argv.includes('--dry');
if (!DST || !SRC) { console.log('Usage: node apply_locale_text_map.js <target-locale> <source-locale> [--dry]'); process.exit(1); }
const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, 'tests', 'Heartfulness.org', DST);
const mapFile = path.join(ROOT, 'data', 'Heartfulness.org', DST, `text-map-${SRC}.json`);
const MAP = JSON.parse(fs.readFileSync(mapFile, 'utf8')).map;

const SKIP_LINE = /\btest\(\s*[`'"]|describe\(\s*[`'"]|createFlow\(|knownDefect\(|annotations\.push|^\s*\/\/|^\s*\*/;
const LITERAL = /(['"])((?:\\.|(?!\1)[^\\\n])*)\1/g;
const unescape = (s, q) => s.replace(new RegExp('\\\\' + q, 'g'), q).replace(/\\\\/g, '\\');
const escape = (s, q) => s.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q);

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.spec.js')).map((f) => path.join(DIR, f));
files.push(path.join(DIR, 'helpers', 'hfn.js'));
const report = [];
let total = 0;
for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    let n = 0;
    for (let i = 0; i < lines.length; i++) {
        if (SKIP_LINE.test(lines[i])) continue;
        lines[i] = lines[i].replace(LITERAL, (whole, q, body) => {
            const text = unescape(body, q);
            if (/^(https?:|\/|\.|#)/.test(text) || text.length < 2) return whole;
            const to = MAP[text];
            if (to === undefined || to === text) return whole;
            n++;
            report.push(`${path.basename(file)}:${i + 1}  "${text}"  ->  "${to}"`);
            return q + escape(to, q) + q;
        });
    }
    total += n;
    if (n && !DRY) fs.writeFileSync(file, lines.join('\n'));
    console.log(`${String(n).padStart(4)}  ${path.relative(ROOT, file)}`);
}
fs.writeFileSync(path.join(ROOT, 'data', 'Heartfulness.org', DST, 'text-map-applied.txt'), report.join('\n') + '\n');
console.log(`${total} literals ${DRY ? 'would be ' : ''}replaced - list: data/Heartfulness.org/${DST}/text-map-applied.txt`);
