# Heartfulness jp (Japanese) regression suite

Playwright suite for https://heartfulness.org/jp/ (28 URLs in `data/Heartfulness.org/jp/crawl.json`).
Scaffolded from the in-mr suite (`npm run hfn:new-locale -- jp --from in-mr`) and adapted to the live Japanese
site. It mirrors the in-en suite: same screens, same scenarios (`HFN-JP-XXX-nnn` <-> in-en `HFN-XXX-nnn`).
Sign-in is out of scope (no 04 suite), as for in-hi / in-mr / in-tl.

* Known site defects: `[DEF-JP-xxx]` - 29 logged, see `docs/Heartfulness.org/jp/HFN_jp_Issue_Log.xlsx`.
* Scenario catalogue: `docs/Heartfulness.org/jp/HFN_jp_Test_Scenarios.xlsx`.

## jp specifics (verified on the live site, 20-Nov-2026)

* Header: はじめに / 体験 / その他活動 / イベント (top-level) / ご寄付 (-> /jp/donations, not contributions).
  "Heartfulness Research (英語)" points to the STAGING server [DEF-JP-HDR-3]. Search finds nothing for Japanese
  words [DEF-JP-HDR-2], so the working search is checked with "meditation".
* Connect With Us: ONE form (first/last name, email, phone, postcode + reCAPTCHA mandatory) - `06_ConnectWithUs`
  is jp-specific.
* Volunteer page and the Masterclass "質問" section render NO form [DEF-JP-VOL-1, DEF-JP-MC-2]: every form scenario
  detects this and reports the known defect (they validate the forms normally once the site shows them).
* Heartspots is fully Japanese (`10_Heartspots` built from the in-en suite with the Japanese texts).
* Events: no active events [DEF-JP-EVT-1]; archived events' VIEW DETAILS open a 404 [DEF-JP-EVT-3].
* One Beautiful Thought has no Japanese (English default) [DEF-JP-OBT-1]; dates render as "金, 11月 20, 2026".
* No celebrations / retreat / refund-policy pages on jp (404, not linked) - those in-en scenarios are not mirrored.
* Daily / changing content is read from the page, never hardcoded: thoughts (OBT search word, dates), blog posts,
  home featured posts, trainers / centres, events, years.

## Run

```bash
npm run test:hfn-jp                      # all jp suites (use --workers=2 or 3 on a busy PC)
npm run test:hfn-jp:one-by-one           # suites one by one with a per-suite summary
```

Refresh the Excel files (defect screenshots are saved automatically into `docs/Heartfulness.org/jp/Defect_Evidence/`):

```bash
# PowerShell: $env:PLAYWRIGHT_JSON_OUTPUT_NAME="data/Heartfulness.org/jp/results.json"
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/jp/results.json npx playwright test tests/Heartfulness.org/jp --project=chromium --workers=3 --reporter=list,json
npm run report:hfn-jp
```
