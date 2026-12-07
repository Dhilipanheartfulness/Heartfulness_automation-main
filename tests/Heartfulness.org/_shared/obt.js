// One Beautiful Thought archive: make sure daily thoughts are listed before a scenario checks them.
// The archive opens on the current month. On the 1st of a month the new month can still be empty in the
// morning (the 1-Dec-2026 10:00 run found no thought yet), so fall back to the previous month (and the
// previous year in January). Month / year are the first two comboboxes; options are in calendar order,
// so this works for every locale without knowing the month names.
const { expect, test } = require('@playwright/test');

async function pick(page, combo, choose) {
    await combo.click();
    const opts = page.getByRole('option');
    await expect(opts.first()).toBeVisible();
    const texts = (await opts.allTextContents()).map((t) => t.trim());
    const selected = ((await page.locator('[role=option][aria-selected=true]').first().textContent()) || '').trim();
    const i = choose(texts, texts.indexOf(selected));
    await opts.nth(i).click();
    return { texts, selected, chosen: texts[i] };
}

async function showThoughts(page, dateRe, timeout = 30000) {
    const first = page.getByText(dateRe).first();
    try {
        await expect(first).toBeVisible({ timeout });
        return;
    } catch {
        // Only the first days of a month can really be empty. Later in the month a missing list means the page
        // loaded slowly (07-Dec-2026: ru fell back to November under load and the "defaults to current month"
        // check failed), so reload once and wait again instead of switching to the previous month.
        if (new Date().getDate() > 2) {
            await page.reload({ waitUntil: 'domcontentloaded' });
            await expect(first, 'the current month should list daily thoughts').toBeVisible({ timeout: timeout * 2 });
            return;
        }
        /* current month has no thoughts yet - use the previous month */
    }
    const combos = page.getByRole('combobox').filter({ visible: true });
    const month = await pick(page, combos.nth(0), (texts, i) => (i > 0 ? i - 1 : texts.length - 1));
    let note = `current month (${month.selected}) had no thoughts yet - checked ${month.chosen}`;
    if (month.texts.indexOf(month.selected) === 0) {
        const year = await pick(page, combos.nth(1), (texts, i) => {
            const prev = texts.indexOf(String(Number(texts[i]) - 1));
            return prev >= 0 ? prev : i;
        });
        note += ` ${year.chosen}`;
    }
    test.info().annotations.push({ type: 'note', description: `One Beautiful Thought archive: ${note}` });
    await expect(first, 'the previous month should list daily thoughts').toBeVisible({ timeout });
}

module.exports = { showThoughts };
