# Heartfulness in-mr (Marathi) regression suite

Playwright suite for https://heartfulness.org/in-mr/ (pages listed in `data/Heartfulness.org/in-mr/crawl.json`).
It **mirrors the in-en suite** (`tests/Heartfulness.org/in-en/`) and was scaffolded from the in-hi suite:
same screens, same scenarios, same flow engine, adapted to the Marathi labels and to what exists on the
Marathi site. **Sign-in is out of scope** for in-mr (sign-in is the same for every locale and is covered by in-en).

* Scenario IDs: `HFN-MR-XXX-nnn` mirrors in-en `HFN-XXX-nnn` (e.g. `HFN-MR-HDR-004` <-> `HFN-HDR-004`).
* Known site defects: `[DEF-MR-xxx]` (29 logged, see `docs/Heartfulness.org/in-mr/HFN_in-mr_Issue_Log.xlsx`).
* Scenario catalogue: `docs/Heartfulness.org/in-mr/HFN_in-mr_Test_Scenarios.xlsx` (incl. the **in-en Coverage Map** sheet).

## Structure: one suite per screen

| Suite | Screen / scope |
|---|---|
| 01_Header | Logo, आमच्या बद्दल / सविस्तर पहा / अंतर्दृष्टी menus, कार्यक्रम, देणगी, Search, Sign In button, language selector |
| 02_Home | Hero, stories, video playback, trainers, initiatives, app badges, volunteer, FAQ |
| 03_Footer | Social, useful links, legal links |
| 05_About | Who We Are, four guide pages, back / previous / next |
| 06_ConnectWithUs | सामान्य + तंत्रज्ञान forms: per-field mandatory checks, formats, contact links |
| 07_Volunteer | Volunteer form validations |
| 08_Masterclass | Registration + question forms, 26 language video lists, links |
| 09_Practices | Audio and video actually play, Universal Prayer, find-a-trainer |
| 10_Heartspots | Location search, radius, unit, result tabs, cards, "संदेश पाठवा" pop-up validations |
| 11_Initiatives | Initiative cards, images, "अधिक जाणून घ्या" links, link audit |
| 12_Events | Location / language / type / status filters, Clear Filters, VIEW DETAILS |
| 13_Blogs | Listing, Marathi search, post detail, in-content links |
| 14_ContentPages | One Beautiful Thought, Bhandara Messages, Wellness Retreats, Kaushalam, Legal |
| 15_SiteHealth_Links | HTTP 200 / title / heading on all in-mr pages, 404 page, HTTPS, SEO, broken-link audit |
| 16_Mobile | iPhone 13: every page fits the screen, every menu link (incl. Books), search, language icon, Sign In, footer links, all forms (empty-submit validation, nothing sent), Heartspots pop-up, Events filters, Masterclass language list, audio + video playback, icon accessibility. Shared logic in `../_shared/mobile.js`; daily content (thoughts, events) is read from the page, never hardcoded |

There is no `04`: that number is the Sign-In suite in in-en, so the file numbers stay aligned with in-en.

## Run

```bash
npm run test:hfn-in-mr                      # all in-mr suites, 4 workers
npm run test:hfn-in-mr:one-by-one           # suites one by one with a per-suite summary
npx playwright test tests/Heartfulness.org/in-mr/09_Practices.spec.js --project=chromium --headed
```

Refresh the Excel files (defect screenshots are saved automatically by the run into `docs/Heartfulness.org/in-mr/Defect_Evidence/`):

```bash
# PowerShell: $env:PLAYWRIGHT_JSON_OUTPUT_NAME="data/Heartfulness.org/in-mr/results.json"
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/in-mr/results.json npx playwright test tests/Heartfulness.org/in-mr --project=chromium --workers=4 --reporter=list,json
npm run report:hfn-in-mr
```

## Conventions (same as in-en)

* **New tabs**: validate the new tab's URL, close it, continue on the in-mr page.
* **Media**: playback time must advance; video checks are scoped to the section's own player.
* **No production submissions**: every POST/PUT/PATCH/DELETE is blocked; forms are exercised for validations only.
* **Known defects**: a `[DEF-MR-xxx]` scenario asserts the CORRECT behaviour; it is reported as "known defect"
  while the bug exists and flagged "defect looks fixed" once the site is fixed.
