# Heartfulness si regression suite (Slovenia) — https://heartfulness.org/si/

si is a full Slovenian translation of the heartfulness.org site: 31 pages, including Masterclass, Volunteer, Blogs, the guide pages, Bhandara Messages, Kaushalam and Wellness Retreats.

The suite was scaffolded from the **jp** suite (`npm run hfn:new-locale -- si --from jp`), because si has the same menus and the same contact form as jp. Home, About and Heartspots were rebuilt from **in-en**, because si has the in-en page layout there. Every text and inherited known defect was checked against the live si site on 24-Nov-2026. jp-only defects were removed, and si-only defects were added.

## Run

```bash
npm run test:hfn-si                 # all suites (4 workers; use --workers=1 or 2 when the PC has < 4 GB free)
npm run test:hfn-si:one-by-one      # one suite after another
npx playwright test tests/Heartfulness.org/si/08_Masterclass.spec.js --project=chromium --headed   # one screen
```

To build the Excel files, save a JSON report first:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/si/results.json npx playwright test tests/Heartfulness.org/si --project=chromium --workers=2 --retries=0 --reporter=line,json
npm run report:hfn-si
```

Output files:
- `docs/Heartfulness.org/si/HFN_si_Test_Scenarios.xlsx`
- `docs/Heartfulness.org/si/HFN_si_Issue_Log.xlsx` (screenshots come from `Defect_Evidence/`)

## si specifics

- **Labels** are in `helpers/hfn.js`: the menu labels are O Nas, Razišči, Preglej, Dogodki and Donacije, and the messages are "To polje je obvezno" and "Vnesite veljaven e-poštni naslov".
- **CSS upper-casing:** many button labels are styled upper-case, but the page text is mixed case (for example "Iskanje", "Nazaj" or "Naprej"), so tests match them case-insensitively.
- **Postcode field:** its name is `"postcode "`, with a trailing space. The form helper matches both spellings.
- **Masterclass language list:** it is shifted (DEF-SI-MC-4). HFN-SI-MC-006 compares each si entry's video with in-en's video for the same language.
- **Known defects:** 30 `[DEF-SI-xxx]` scenarios check the *correct* behaviour. They're reported as known defects while the bug exists, and flagged "defect looks fixed" once they pass.
