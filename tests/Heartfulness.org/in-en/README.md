# Heartfulness in-en regression suite

Playwright suite covering every page, button, form-field validation, link and media player on
https://heartfulness.org/in-en/ (63 pages crawled). The scenario catalogue (steps, data, expected
results, automation mapping) is `HFN_in-en_Test_Scenarios.xlsx`; defects are in `HFN_in-en_Issue_Log.xlsx`
(in docs/Heartfulness.org/in-en/).

## Structure: one suite per screen

Each screen is **one suite = one test**. All scenarios of that screen run as **steps of a single flow**
in one browser session (engine: `../_shared/flow.js`). In the HTML report every scenario appears as a
named step (e.g. `HFN-HDR-004 | About > Who We Are opens About Heartfulness page`) with its own result.

* A failing scenario does **not** stop the suite – it is marked failed (with a screenshot), the browser
  recovers and the next scenario runs. The suite is red if any scenario failed.
* Scenarios tagged `[DEF-xxx]` check a logged site defect: while the bug exists they are reported as
  **known defect** (not a failure); when the bug is fixed they are flagged "defect looks fixed" –
  then delete that `H.knownDefect(...)` line.
* Sign-in suite starts every scenario logged-out (cookies + storage cleared).

| Suite | Screen / scope |
|---|---|
| 01_Header | Logo, About / Explore / Insights menus, Events, Donate, Search, Sign In panel, language selector (16 locales) |
| 02_Home | Hero carousel + CTAs, stories, video playback, events, trainers, initiatives, app badges, volunteer, FAQ |
| 03_Footer | Social, Useful Links, Insights, Subscriptions, legal links |
| 04_SignIn | E-mail / phone / Google / Apple, Forgot password, Sign Up, validations, valid login |
| 05_About | Who We Are, four guide pages, BACK / PREVIOUS / NEXT |
| 06_ConnectWithUs | General + Technical forms: per-field mandatory checks, formats, contact links |
| 07_Volunteer | Volunteer form validations |
| 08_Masterclass | Registration + question forms, language buttons, links |
| 09_Practices | **Audio and video actually play** for all 4 practices, Universal Prayer, Personal Trainer (logged in) |
| 10_Heartspots | Location search, radius, unit, result tabs |
| 11_Initiatives | Category tabs, search, video playback, FAQ, offering links |
| 12_Events | City / language / type / status filters, Clear Filters, VIEW DETAILS |
| 13_Blogs | Listing, search, pagination, post detail, in-content links |
| 14_ContentPages | One Beautiful Thought, Bhandara Messages, Celebrations, Retreat, Kaushalam, Legal |
| 15_SiteHealth_Links | HTTP 200 / title / heading on all pages, 404 page, HTTPS, SEO, broken-link audit |
| 16_Mobile | iPhone 13: every page fits the screen, every menu link (incl. Books), search, language icon, Sign In, footer links, all forms (empty-submit validation, nothing sent), Heartspots pop-up, Events filters, Masterclass language list, audio + video playback, icon accessibility. Shared logic in `../_shared/mobile.js`; daily content (thoughts, events) is read from the page, never hardcoded |

## Run

```bash
# all 16 suites (parallel, 4 at a time)
npx playwright test tests/Heartfulness.org/in-en --project=chromium

# one screen suite, visible browser
npx playwright test tests/Heartfulness.org/in-en/09_Practices.spec.js --project=chromium --headed

# suites ONE BY ONE (headed, single browser) with a per-suite summary
npm run test:hfn-in-en:one-by-one
node scripts/Heartfulness.org/run-hfn-suites.js --pause --slowmo     # pause before each suite, slower clicks
node scripts/Heartfulness.org/run-hfn-suites.js --only 06,09         # selected suites

npx playwright show-report                           # report: each scenario is a step
```

Refresh the Excel files:

```bash
npx playwright test tests/Heartfulness.org/in-en --project=chromium --reporter=json > data/Heartfulness.org/in-en/results.json
python scripts/Heartfulness.org/build_hfn_in_en_scenarios.py data/Heartfulness.org/in-en/results.json
node scripts/Heartfulness.org/capture_hfn_defect_evidence.js && python scripts/Heartfulness.org/build_hfn_issue_log.py
```

## Conventions

* **Scenario IDs** – every step title starts with its TC ID (e.g. `HFN-CWU-011`), matching the Excel.
* **New tabs** – a click that opens a new tab is outside the in-en flow: `verifyNewTab()` validates the
  new tab's URL, closes it and the flow continues on the in-en page.
* **Media** – `expectAudioPlays()` / `expectYouTubePlays()` press Play and require the playback time to
  advance; video checks are scoped to the section's own player.
* **Sign-in** – re-uses the Keycloak-safe login from `tests/Heartfulness.org/Sign_in.spec.js`
  (`H.performLogin` / `H.submitKeycloakLogin`) with `HFN_EMAIL` / `HFN_PASSWORD` from `.env`.
* **No production submissions** – forms are reCAPTCHA-protected, so positive submissions are manual
  test cases; the suite exercises validations only.
* The previous one-test-per-scenario version is kept in `Backup_tests/` (outside `tests/`).
