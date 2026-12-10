// HIS Kanha | 03 Curriculum explorer: every grade x subject.
const { expect } = require('@playwright/test');
const X = require('../Heartfulness.org/_shared/his_common');
const C = require('./catalogue');
const { T } = C;
const test = require('../Heartfulness.org/_shared/flow').createFlow('HIS Kanha | 03 Curriculum');
test.use({ actionTimeout: 15000 });

const btn = (page, name) => page.getByRole('button', { name, exact: true });
/** Buttons drawn "selected" (background not transparent) among the given names. */
const selected = (page, names) => page.getByRole('button').evaluateAll((bs, names) => bs.filter((b) => names.includes(b.innerText.trim()) && getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)').map((b) => b.innerText.trim()), names);
/** Text of the map area (everything after the subject buttons, before the footer). */
const mapText = (page) => page.evaluate(() => {
    const t = document.body.innerText.replace(/\s+/g, ' ');
    const f = (document.querySelector('footer') || {}).innerText || '';
    const start = t.lastIndexOf('Drama') + 5;
    const end = f ? t.indexOf(f.replace(/\s+/g, ' ').slice(0, 20)) : t.length;
    return t.slice(start, end > start ? end : undefined).trim();
});

test.describe('Curriculum', () => {
    test(T('HISK-CUR-001'), async ({ page }) => {
        await X.open(page, C.BASE, '/curriculum');
        await expect(page.locator('h1')).toHaveText('A snapshot of the curriculum.');
        await expect(page.getByText(/A curriculum that fuses global rigour with inner wisdom/)).toBeVisible();
        await expect(page.getByText(/HIS KANHA CAMPUS · \d{4} – \d{4}/i)).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Curriculum', exact: true })).toBeVisible();
        for (const n of [...C.GRADES, ...C.SUBJECTS]) await expect(btn(page, n), n).toBeVisible();
    });

    test(T('HISK-CUR-002'), async ({ page }) => {
        await X.open(page, C.BASE, '/curriculum');
        const g = await selected(page, C.GRADES);
        const m = await mapText(page);
        console.log(`   i default: grade ${JSON.stringify(g)} | ${m.slice(0, 90)}`);
        expect(g, 'one grade selected').toHaveLength(1);
        expect(m, 'a progression map is shown').toMatch(/\d+ LEARNING OUTCOMES/);
    });

    test(T('HISK-CUR-003'), async ({ page }) => {
        test.setTimeout(300000);
        await X.open(page, C.BASE, '/curriculum');
        const bad = [];
        const counts = [];
        for (const g of C.GRADES) {
            await btn(page, g).click();
            await expect.poll(() => selected(page, C.GRADES), { message: `${g} highlighted`, timeout: 5000 }).toEqual([g]);
            for (const s of C.SUBJECTS) {
                await btn(page, s).click();
                const french = s === 'French' && C.GRADES.indexOf(g) < C.GRADES.indexOf(C.FRENCH_FROM);
                // map title, e.g. "HIS CAMBRIDGE MATHEMATICS CURRICULUM PROGRESSION MAP ... 46 LEARNING OUTCOMES" / "HIS PRIMARY FRENCH (MFL) CURRICULUM ..."
                const want = french ? /French starts from Grade 3/ : new RegExp(`HIS [A-Z ()]*${X.esc(s.toUpperCase())}[A-Z ()]* CURRICULUM.*?\\b(\\d+) LEARNING OUTCOMES`);
                let text = '';
                await expect.poll(async () => { text = await mapText(page); return want.test(text); }, { timeout: 5000 }).toBe(true).catch(() => {});
                const m = text.match(want);
                if (!m) { bad.push(`${g} / ${s}: "${text.slice(0, 80)}"`); continue; }
                if (!french) {
                    if (!(Number(m[1]) > 0)) bad.push(`${g} / ${s}: ${m[1]} learning outcomes`);
                    else if (!/SKILL \/ TOPIC/i.test(text)) bad.push(`${g} / ${s}: no skill rows`);
                    counts.push(`${g}/${s}=${m[1]}`);
                }
            }
        }
        console.log(`   i ${counts.length} maps: ${counts.join(', ')}`);
        console.log(`   i problems: ${JSON.stringify(bad)}`);
        expect(bad, 'grade / subject combinations without their map').toEqual([]);
    });
});

const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
