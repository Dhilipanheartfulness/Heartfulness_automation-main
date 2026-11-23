# Heartfulness in-tl (Telugu) regression suite

Playwright suite for https://heartfulness.org/in-tl/ (43 pages in `data/Heartfulness.org/in-tl/crawl.json`).
Scaffolded from the in-mr suite (`npm run hfn:new-locale -- in-tl --from in-mr`) and adapted to the live Telugu
site. It mirrors the in-en suite: same screens, same scenarios (`HFN-TL-XXX-nnn` <-> in-en `HFN-XXX-nnn`).
Sign-in is out of scope (no 04 suite), as for in-hi / in-mr.

* Known site defects: `[DEF-TL-xxx]` - 28 logged, see `docs/Heartfulness.org/in-tl/HFN_in-tl_Issue_Log.xlsx`.
* Scenario catalogue: `docs/Heartfulness.org/in-tl/HFN_in-tl_Test_Scenarios.xlsx`.

## in-tl specifics (verified on the live site, 20-Nov-2026)

* Header: no top-level Events link - Events ("కార్యకలాపాలు") is the 5th Explore item; Insights = Research,
  Magazine, Daaji's Messages. No Bhandara Messages page.
* Connect With Us: the "సాంకేతిక" (Technical) tab CRASHES the page [DEF-TL-CWU-10]; every scenario that needs that
  form detects the crash and reports the known defect (it runs normally again once the site is fixed).
* Heartspots is in English (only the heading is Telugu) [DEF-TL-HS-2]: `10_Heartspots` is built from the in-en suite.
* Daily / changing content is read from the page, never hardcoded: thoughts (OBT search word), blog posts (all
  listing pages), home featured posts and trainers, events.

## Run

```bash
npm run test:hfn-in-tl                      # all in-tl suites (use --workers=3 on a busy PC)
npm run test:hfn-in-tl:one-by-one           # suites one by one with a per-suite summary
```

Refresh the Excel files (defect screenshots are saved automatically into `docs/Heartfulness.org/in-tl/Defect_Evidence/`):

```bash
# PowerShell: $env:PLAYWRIGHT_JSON_OUTPUT_NAME="data/Heartfulness.org/in-tl/results.json"
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/in-tl/results.json npx playwright test tests/Heartfulness.org/in-tl --project=chromium --workers=3 --reporter=list,json
npm run report:hfn-in-tl
```
