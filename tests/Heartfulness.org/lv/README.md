# Heartfulness lv regression suite (Latvia) — https://heartfulness.org/lv/

lv uses the shared heartfulness.org layout but its texts are Latvian, and the site is much smaller than in-en: 15 pages. The suite was scaffolded from in-en (`npm run hfn:new-locale -- lv`). Every screen was then rewritten against the live lv pages on 24-Nov-2026.

## Run

```bash
npm run test:hfn-lv                 # all suites (4 workers; use --workers=2 when the PC has < 4 GB free)
npm run test:hfn-lv:one-by-one      # one suite after another
npx playwright test tests/Heartfulness.org/lv/06_ConnectWithUs.spec.js --project=chromium --headed   # one screen
```

To build the Excel files, save a JSON report first:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/lv/results.json npx playwright test tests/Heartfulness.org/lv --project=chromium --workers=2 --retries=0 --reporter=line,json
npm run report:hfn-lv
```

Output files:
- `docs/Heartfulness.org/lv/HFN_lv_Test_Scenarios.xlsx`: scenarios, field validations, new-tab links, defects, in-en coverage map and page inventory.
- `docs/Heartfulness.org/lv/HFN_lv_Issue_Log.xlsx`: the defect tracker, with screenshots from `Defect_Evidence/`.

## Suites

| Spec | Screen |
|---|---|
| 01_Header | Par Mums / Izmēģini / Ieskaties menus, Pasākumi, Ziedojumi, search, Sign In, language selector (17 sites incl. HR) |
| 02_Home | hero, Jaunumi (daily thought), benefits, KLĀTIENĒ / ATTĀLINĀTI cards, Latvian events + video, programmes, app badges, hidden trainer and volunteer sections |
| 03_Footer | social, Insights, Useful Links, app badges, Noteikumi / Privātums |
| 05_About | Kas ir Heartfulness?, The Four Guides carousel and Read More links |
| 06_ConnectWithUs | single contact form: every field validation. A valid form is **never** submitted, because submission requests are blocked. |
| 09_Practices | 5 practices (audio + video), Vispasaules lūgšana, prayer PDF |
| 10_Heartspots | search (Chennai, Riga), result tabs, trainer and centre cards, NOSŪTĪT ZIŅU pop-up validations |
| 11_Initiatives | 13 initiative cards and links, Meklēt search, empty state |
| 12_Events | filters, Riga search, archived Riga events, VIEW DETAILS |
| 14_ContentPages | Viena skaista doma archive, Ziedojumi (IBAN check), Heartfulness centri Latvijā, Hatha Joga, Terms |
| 15_SiteHealth_Links | HTTP 200 / title / heading / header / footer on every page, 404 page, lang attribute, broken-link audit |
| 16_Mobile | iPhone 13: menu, every page fits, footer, form, Heartspots, events filters, audio and video |

lv has no Sign In suite (out of scope for locales), no Masterclass and no Blogs. Volunteer is not covered either: `/lv/volunteer/` returns 404, which is logged as DEF-LV-HOME-2.

## lv specifics

- **Labels** are in `helpers/hfn.js`: the menu labels (`L`) and the Latvian validation messages (`MSG`: "Šis lauks ir obligāts", "Lūdzu, ievadiet derīgu e-pasta ID").
- **CSS upper-casing:** many button labels are styled upper-case, but the page text is mixed case (for example "Izmēģināt" or "Sākt meditāciju"), so tests match them case-insensitively.
- **Mixed language:** the site mixes Latvian and English, for example "Meet your trainers", "VIEW DETAILS" and "LISTEN AUDIO". Untranslated texts are logged as defects.
- **Known defects:** scenarios tagged `[DEF-LV-xxx]` check the *correct* behaviour. They're reported as known defects while the bug exists, and flagged "defect looks fixed" once they pass.
