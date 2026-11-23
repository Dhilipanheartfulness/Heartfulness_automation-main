# Heartfulness in-hi (Hindi) regression suite

Playwright suite for https://heartfulness.org/in-hi/ (31 pages crawled). It **mirrors the in-en suite**
(`tests/Heartfulness.org/in-en/`): same screens, same scenarios, same flow engine – adapted to the Hindi
labels and to what actually exists on the Hindi site. **Sign-in is out of scope** for in-hi.

* Scenario IDs: `HFN-HI-XXX-nnn` mirrors in-en `HFN-XXX-nnn` (e.g. `HFN-HI-HDR-004` ↔ `HFN-HDR-004`).
* Known site defects: `[DEF-HI-xxx]` (see `HFN_in-hi_Issue_Log.xlsx`).
* Scenario catalogue: `HFN_in-hi_Test_Scenarios.xlsx` (incl. the **in-en Coverage Map** sheet: which in-en
  scenarios are mirrored and why the others do not apply to in-hi).

## Structure: one suite per screen

| Suite | Screen / scope |
|---|---|
| 01_Header | Logo, हमारे बारे में / जानिए / परिज्ञान menus, आयोजन, दान, Search, Sign In button, language selector (18 locales) |
| 02_Home | Hero, "नया क्या है?" panel, stories, video playback, trainers, initiatives, app badges, volunteer, FAQ |
| 03_Footer | Social, उपयोगी लिंक, परिज्ञान, legal links |
| 05_About | Who We Are, four guide pages, वापस / पिछला / अगला |
| 06_ConnectWithUs | सामान्य + तकनीकी forms: per-field mandatory checks, formats, contact links |
| 07_Volunteer | Volunteer form validations |
| 08_Masterclass | Registration + question forms, 26 language video lists, links |
| 09_Practices | **Audio and video actually play** for the 4 practices, Universal Prayer, find-a-trainer |
| 10_Heartspots | Location search, radius, unit, result tabs, cards, "एक संदेश भेजो" pop-up validations |
| 11_Initiatives | All 13 initiative cards, images, "और जानें" links, link audit |
| 12_Events | Location / language / type / status filters, Clear Filters, VIEW DETAILS |
| 13_Blogs | Listing, Hindi search, post detail, in-content links |
| 14_ContentPages | One Beautiful Thought, Bhandara Messages, Wellness Retreats, Kaushalam, Legal |
| 15_SiteHealth_Links | HTTP 200 / title / heading on all in-hi pages, 404 page, HTTPS, SEO, broken-link audit |
| 16_Mobile | iPhone 13: every page fits the screen, every menu link (incl. Books), search, language icon, Sign In, footer links, all forms (empty-submit validation, nothing sent), Heartspots pop-up, Events filters, Masterclass language list, audio + video playback, icon accessibility. Shared logic in `../_shared/mobile.js`; daily content (thoughts, events) is read from the page, never hardcoded |

There is no `04` – that number is the Sign-In suite in in-en (out of scope here), so the file numbers stay
aligned with in-en.

## Helpers

* `../_shared/flow.js` – re-exports the in-en flow engine (one test per screen, scenarios as steps, a failing
  scenario never stops the suite, known-defect handling, recovery after a dropped internet connection).
* `helpers/hfn.js` – re-exports every in-en helper and overrides only what is locale specific: `BASE_URL`,
  `openPage` (waits for the Hindi header), Hindi validation messages (`MSG`), Hindi labels (`L`) and
  `hiText()` – matches Hindi text whatever Unicode spelling of nukta letters the page uses (the site mixes
  'ड़' and 'ड' + '़').
* Buttons often keep an English accessible name (e.g. submit buttons: `aria-label="Submit"`), so specs
  match them by visible text or by type rather than by Hindi role name.

## Run

```bash
# all in-hi suites
npx playwright test tests/Heartfulness.org/in-hi --project=chromium
npx playwright test tests/Heartfulness.org/in-hi --project=chromium --workers=8 --retries=0   # faster

# one screen suite, visible browser
npx playwright test tests/Heartfulness.org/in-hi/09_Practices.spec.js --project=chromium --headed

# suites one by one with a per-suite summary
node scripts/Heartfulness.org/run-hfn-suites.js --locale in-hi

npx playwright show-report
```

Refresh the Excel files:

```bash
# PowerShell: $env:PLAYWRIGHT_JSON_OUTPUT_NAME="data/Heartfulness.org/in-hi/results.json"
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/in-hi/results.json npx playwright test tests/Heartfulness.org/in-hi --project=chromium --reporter=line,json,html
python scripts/Heartfulness.org/build_hfn_in_hi_scenarios.py data/Heartfulness.org/in-hi/results.json data/Heartfulness.org/in-hi/crawl.json
node scripts/Heartfulness.org/capture_hfn_in_hi_defect_evidence.js && python scripts/Heartfulness.org/build_hfn_in_hi_issue_log.py
```

## Conventions (same as in-en)

* **New tabs** – validate the new tab's URL with `verifyNewTab()`, close it, continue on the in-hi page.
* **Media** – playback time must advance; video checks are scoped to the section's own player.
* **No production submissions** – `blockSubmissions()` aborts every POST/PUT/PATCH/DELETE; forms are
  exercised for validations only.
