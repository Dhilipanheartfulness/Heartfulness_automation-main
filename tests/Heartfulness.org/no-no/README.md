# Heartfulness no-no regression suite (Norway, Norwegian)

Site: https://heartfulness.org/no-no/ - scaffolded from the finished `no-en` suite (same platform and 27-page set), texts
translated with the no-en -> no-no text map (`scripts/Heartfulness.org/align_locale_texts.js` +
`apply_locale_text_map.js`) and every screen checked against the live Norwegian site (30-Nov-2026).

## Run
- Whole suite: `npm run test:hfn-no-no` (4 workers; use `--workers=2` when the PC has < 4 GB free memory)
- Excel reports: `npm run report:hfn-no-no` (reads `data/Heartfulness.org/no-no/results.json` + `crawl.json`)
- Re-ran only some screens? Merge per spec file first:
  `node scripts/Heartfulness.org/merge_hfn_results.js data/Heartfulness.org/no-no/results.json <full-run.json> <rerun.json>`
- Added / removed a `DEF-NONO-...` known defect? Add it to `META` in `scripts/Heartfulness.org/gen_hfn_no_no_builders.py`,
  then `python scripts/Heartfulness.org/gen_hfn_no_no_builders.py` before the report.

Excel: `docs/Heartfulness.org/no-no/HFN_no-no_Test_Scenarios.xlsx` and `docs/Heartfulness.org/no-no/HFN_no-no_Issue_Log.xlsx`.

## no-no differences from no-en
- Norwegian UI: Om / Utforske / Innsikt / Arrangementer / Donere, NO-NO language button; validation messages
  "Dette feltet er obligatorisk", "Vennligst skriv inn en gyldig e-post-ID" (helpers/hfn.js accepts English too).
- Many labels are upper-cased by CSS while the DOM text is mixed case - match them case-insensitively (/.../i).
- Submit buttons show "SENDE INN" / "SEND INN" but their accessible name is "Submit": locate `button[type="submit"]`.
- Heartspots search button shows "SØK" but is named "SEARCH"; result tabs TRENERE(n) / MEDITASJONSSENTER(n);
  pop-up "SEND EN MELDING" with Norwegian messages; centre buttons "FÅ RETNINGSLINJER" / "SE DETALJER".
- Connect With Us tabs are the in-en order (no-en has them reversed): General = Country / Gender / Beskjed / consent / City,
  Technical = Adresse / Beskrivelse (no consent).
- Initiatives page is the OLD 13-card layout - 11_Initiatives is built from the ro suite.
- Home shows two story cards; guide pages Babuji / Chariji keep English BACK / PREVIOUS / NEXT (DEF-NONO-ABT-1).
- Thought archive dates read "man, November 30, 2026" (Norwegian weekday, English month).
