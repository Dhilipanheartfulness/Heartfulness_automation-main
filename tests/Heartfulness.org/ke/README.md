# Heartfulness ke regression suite (Kenya)

Site: https://heartfulness.org/ke/ (English) - scaffolded from the `no-en` suite (same platform), then every screen
checked against the live ke site (30-Nov-2026). Status: **automated** - 539 automated scenarios, 26 DEF-KE defects.

## Run
- Whole suite: `npm run test:hfn-ke` (4 workers; use `--workers=2` when the PC has < 4 GB free memory)
- Excel reports: `npm run report:hfn-ke` (reads `data/Heartfulness.org/ke/results.json` + `crawl.json`)
- Re-ran only some screens? Merge per spec file first:
  `node scripts/Heartfulness.org/merge_hfn_results.js data/Heartfulness.org/ke/results.json <full-run.json> <rerun.json>`
- Added / removed a `DEF-KE-...` known defect? Add it to `META` in `scripts/Heartfulness.org/gen_hfn_ke_builders.py`,
  then `python scripts/Heartfulness.org/gen_hfn_ke_builders.py` before the report.

Excel: `docs/Heartfulness.org/ke/HFN_ke_Test_Scenarios.xlsx` and `docs/Heartfulness.org/ke/HFN_ke_Issue_Log.xlsx`
(screenshots in `docs/Heartfulness.org/ke/Defect_Evidence/`).

## ke differences from no-en
- Insights: Research, Magazine, Daaji's Messages (daaji.org -> /wisdom/messages) + 6 books; no Bhandara Messages in the menu
  (the /ke/bhandara-messages/ page still exists).
- Footer: Facebook = HFNKenya page, Trainers -> /ke/heartspots/, extra "Daily Thought" link.
- Contact: General = First / Last / Email / Phone / Address / Comments / consent (8 required errors incl. reCAPTCHA);
  Technical = First / Last / Email / Phone / Country / Gender / Message (optional) / consent - no City picker (8 errors).
  One Kenya phone number and one e-mail address on the page.
- Volunteer: consent checkbox is mandatory (7 required errors).
- Blogs: ~40 posts over 4 listing pages (in-en structure, so 13_Blogs is built from the in-en suite).
- About: heading "What is Heartfulness" (no "?"), no Origins section.
- Phone fields default to India (+91) and consent links / text point to India (DEF-KE-CWU-3, -4, -10).
