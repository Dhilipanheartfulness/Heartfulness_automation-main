# Heartfulness us regression suite (United States)

Site: https://heartfulness.org/us/ (English) - scaffolded from the `ke` suite (same platform), then every failing screen
checked against the live us site (01-Dec-2026). Status: **automated** - 538 automated scenarios, 22 DEF-US defects.

## Run
- Whole suite: `npm run test:hfn-us` (4 workers; use `--workers=2` when the PC has < 4 GB free memory)
- Excel reports: `npm run report:hfn-us` (reads `data/Heartfulness.org/us/results.json` + `crawl.json`)
- Re-ran only some screens? Merge per spec file first:
  `node scripts/Heartfulness.org/merge_hfn_results.js data/Heartfulness.org/us/results.json <full-run.json> <rerun.json>`
- Added / removed a `DEF-US-...` known defect? Add it to `META` in `scripts/Heartfulness.org/gen_hfn_us_builders.py`,
  then `python scripts/Heartfulness.org/gen_hfn_us_builders.py` before the report.

Excel: `docs/Heartfulness.org/us/HFN_us_Test_Scenarios.xlsx` and `docs/Heartfulness.org/us/HFN_us_Issue_Log.xlsx`
(screenshots in `docs/Heartfulness.org/us/Defect_Evidence/`).

## us differences from ke
- Language button "US"; phone fields default to +1 (ke: India +91 - DEF-KE-CWU-4 does not apply).
- Footer: Facebook = facebook.com/practiceheartfulness; no "Daily Thought" link.
- Contact: consent Terms / Privacy links open /us/terms and /us/privacy-policy (correct); the page lists the US toll-free
  numbers, the India number, regional e-mails (info / spain / latin / webmaster) and WhatsApp numbers (no-en layout).
- Volunteer: consent Terms / Privacy still open the India pages /in/terms, /in/privacy-policy (DEF-US-CWU-10).
- Masterclass: "Read more" anchors to #one; consent links /us/privacy/ and /us/terms-of-use/ are 404 (DEF-US-MC-4).
- Initiatives "Explore retreats" -> /us/retreat/ exists on us (DEF-KE-INI-1 does not apply).
- Blogs: magazine links are absolute and the sample posts have no broken links (DEF-KE-BLG-1 / -2 do not apply);
  BLG-013 takes the first related post shown on the page (related posts change).
- Mobile: the blog list carousel arrows stick out of a phone screen (DEF-US-RSP-3).
