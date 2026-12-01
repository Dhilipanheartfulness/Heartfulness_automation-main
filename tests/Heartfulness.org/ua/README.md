# Heartfulness ua regression suite (Ukraine)

Site: https://heartfulness.org/ua/ (Ukrainian) - scaffolded from the `ru` suite, then every screen rewritten against the
live ua site (01-Dec-2026). Status: **automated**.

## Run
- Whole suite: `npm run test:hfn-ua` (4 workers; use `--workers=1` or `2` when the PC has < 4 GB free memory)
- Excel reports: `npm run report:hfn-ua` (reads `data/Heartfulness.org/ua/results.json` + `crawl.json`)
- Re-ran only some screens? Merge per spec file first:
  `node scripts/Heartfulness.org/merge_hfn_results.js data/Heartfulness.org/ua/results.json <full-run.json> <rerun.json>`
- Added / removed a `DEF-UA-...` known defect? Add it to `META` in `scripts/Heartfulness.org/gen_hfn_ua_builders.py`,
  then `python scripts/Heartfulness.org/gen_hfn_ua_builders.py` before the report.

Excel: `docs/Heartfulness.org/ua/HFN_ua_Test_Scenarios.xlsx` and `docs/Heartfulness.org/ua/HFN_ua_Issue_Log.xlsx`
(screenshots in `docs/Heartfulness.org/ua/Defect_Evidence/`).

## ua specifics
- Header: Про Нас / Практика / Інформація menus + Події; language button "UA"; NO Donate in the header (footer "Пожертви",
  which lands on the India in-en contributions portal - DEF-UA-HDR-1); no Books submenu.
- Own masterclass page `masterclasses_ua/` (3 videos via hfn.li -> YouTube, no forms); `masterclass/` is 404 on ua.
- Contact: one form (first / last name, email, phone +380, town, message, reCAPTCHA), no consent; English / mixed
  validation messages; Cyrillic names rejected (DEF-UA-CWU-1..6).
- Volunteer: Ukrainian form and messages, but an English "SUBMIT" button (DEF-UA-VOL-1).
- Practices: audio only (UA_* tracks, production host), no videos, no Find-a-trainer CTA.
- Heartspots: fully Ukrainian (ПОШУК, ТРЕНЕРИ, НАДІСЛАТИ ПОВІДОМЛЕННЯ, ПОДАТИ); phone defaults to +380; "Hearspots" typo (DEF-UA-HS-1).
- Events: labels Ukrainian, dropdown values English (DEF-UA-EVT-1); the listing is currently empty ("Немає подій") -
  the scenarios accept cards or the empty state.
- Initiatives: old 13-card grid, English heading (DEF-UA-INI-1 / -2).
- Blogs: 5 posts; "тестування" browser title (DEF-UA-BLG-1), footnotes pointing to the staging site (DEF-UA-BLG-3).
- Terms / Privacy are English only (DEF-UA-CP-1); every page has `<html lang="en">` (DEF-UA-SMK-2).
- Practices page throws React error #418 on load (DEF-UA-SMK-3).
