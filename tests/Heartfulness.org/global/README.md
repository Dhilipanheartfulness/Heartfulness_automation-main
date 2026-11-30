# Heartfulness global regression suite (Global, English)

Site: https://heartfulness.org/global/ - scaffolded from the `in-en` suite (closest site: hero book slides, Guinness banner,
stories, full Insights menu with 9 books, Events that list events, ~40 blog posts), with `06_ConnectWithUs`,
`07_Volunteer` and `08_Masterclass` taken from the `no-en` suite (same forms, 26 masterclass languages).
Checked against the live site 30-Nov-2026. Status: **automated** - 549 automated scenarios, 23 DEF-GLOBAL defects.
Sign-in (in-en 04_SignIn) is out of scope for locales.

## Run
- Whole suite: `npm run test:hfn-global` (4 workers; use `--workers=2` or `3` when the PC has < 6 GB free memory)
- Excel reports: `npm run report:hfn-global` (reads `data/Heartfulness.org/global/results.json` + `crawl.json`)
- Re-ran only some screens? Merge per spec file first:
  `node scripts/Heartfulness.org/merge_hfn_results.js data/Heartfulness.org/global/results.json <full-run.json> <rerun.json>`
- Added / removed a known defect? Add it to `META` in `scripts/Heartfulness.org/gen_hfn_global_builders.py`, then
  `python scripts/Heartfulness.org/gen_hfn_global_builders.py` before the report (only defects the last run hit are listed).

Excel: `docs/Heartfulness.org/global/HFN_global_Test_Scenarios.xlsx` and `docs/Heartfulness.org/global/HFN_global_Issue_Log.xlsx`.

## Defect IDs
- `DEF-GLOBAL-0nn` - in-en defect DEF-0nn that also occurs on global (e.g. DEF-GLOBAL-021 wrong initiative videos).
- `DEF-GLOBAL-<AREA>-n` - found on global or inherited from no-en (e.g. DEF-GLOBAL-ABT-1, DEF-GLOBAL-CWU-1).

## global differences from in-en
- Language button "GLOBAL"; the selector also lists HR and Global.
- No /global/celebrations/ page (404): Insights and footer "Heartfulness Celebrations" open the in-en page (by design);
  the in-en Celebrations scenarios (HFN-CEL-xxx) are not mirrored. /global/the-importance-of-daily-meditation/ does not exist.
- Contact = no-en layout: General = Address / Comments (no consent), Technical = Country / Gender / "Mesasge" / consent,
  no City picker (8 required errors); consent links /en/terms + /en/privacy-policy redirect to /global/.
- Masterclass "Read more" anchors to #one (in-en / no-en: #row_one).
- Lalaji / Babuji / Chariji BACK / PREVIOUS / NEXT go to /en/ pages (DEF-GLOBAL-ABT-1); Kamlesh D Patel is correct.
- Fixed on global (in-en defects that pass here): DEF-001, DEF-002, DEF-003, DEF-008.
