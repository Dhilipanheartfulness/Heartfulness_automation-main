# Heartfulness sg (Singapore) regression suite

Playwright suite for https://heartfulness.org/sg/ (35 URLs in `data/Heartfulness.org/sg/crawl.json`, 23-Nov-2026).
Scaffolded from the in-en suite (`npm run hfn:new-locale -- sg`) and adapted to the live Singapore site, which is
**English** but has its **own structure**. Scenario ids: `HFN-SG-XXX-nnn` (mirrors in-en `HFN-XXX-nnn` where the
screen exists on both). Sign-in is out of scope (no 04 suite), as for every locale suite.

* Known site defects: `[DEF-SG-xxx]` - see `docs/Heartfulness.org/sg/HFN_sg_Issue_Log.xlsx`.
* Scenario catalogue: `docs/Heartfulness.org/sg/HFN_sg_Test_Scenarios.xlsx`.

## Suites

| File | Screen | Notes |
|---|---|---|
| 01_Header | Header + language selector | About / **Find Us** / Explore (+ **Insights** submenu) / **Events** menus; Donate -> /sg/donate; 18 sites incl. HR, Global |
| 02_Home | Home | sg sections: What's new, What is / Why HFN, Start Your Practice, trainers, Bartley centre, Daaji, Events, FAQ (8), Experiences |
| 03_Footer | Footer | app badges, social, Useful Links, Insights, Subscriptions, Terms, Privacy |
| 05_About | Who We Are + 4 guides | in-en DEF-005 does not occur on sg |
| 06_ContactUs | Contact Us, Singapore centre, Timings & Locations | **sg has no contact form** (replaces in-en 06_ConnectWithUs) |
| 07_Experiences | Experiences testimonials | **sg has no Volunteer page** (replaces in-en 07_Volunteer) |
| 08_Masterclass | Masterclass | same as in-en + **Thai** (26 languages) |
| 09_Practices | /sg/practice/, Universal Prayer, Personal Trainer | |
| 10_Heartspots | Heartspots | same as in-en |
| 11_Initiatives | Initiatives | same page as in-en; Retreat -> /global/retreat |
| 12_Events | What's Next (/sg/events) + **Our Journey So Far** (/sg/event-history + event pages) | |
| 14_ContentPages | One Beautiful Thought, **Donate** (PayNow / recurring), Kaushalam, Terms, Privacy | no Bhandara / Celebrations / Retreat / Refund on sg |
| 15_SiteHealth_Links | every page + broken-link audit | |
| 16_Mobile | iPhone 13 | shared `_shared/mobile.js` (options added for sg: `innerPage`, `practicesPath`, `homeVideo: false`, `forms.volunteer: null`) |

## sg specifics (verified on the live site, 23-Nov-2026)

* Many sg links are `<a target=_blank>` wrapping a `<button>` that routes in the SAME tab - `H.verifyOpens()` accepts either and
  verifies the destination.
* Google-map short links (`maps.app.goo.gl`) do not resolve from every network (e.g. the test PC): the map scenarios check the
  link target and that a new tab opens, and note when Google Maps itself is unreachable.
* Daily / changing content is read from the page, never hardcoded: What's new items, trainers, experiences, event history years,
  event pages, One Beautiful Thought search word.

## Run

```bash
npm run test:hfn-sg                      # all sg suites (4 workers; use --workers=2 or 3 on a busy PC)
npm run test:hfn-sg:one-by-one           # suites one by one with a per-suite summary
```

Refresh the Excel files (defect screenshots are saved automatically into `docs/Heartfulness.org/sg/Defect_Evidence/`):

```bash
# PowerShell: $env:PLAYWRIGHT_JSON_OUTPUT_NAME="data/Heartfulness.org/sg/results.json"
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/sg/results.json npx playwright test tests/Heartfulness.org/sg --project=chromium --workers=4 --reporter=list,json
npm run report:hfn-sg
```
