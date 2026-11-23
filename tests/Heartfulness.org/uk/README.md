# Heartfulness UK suite — https://www.heartfulness.uk/

The UK site is its own **Wix** site, not the heartfulness.org WordPress layout. That's why this suite is UK-specific rather than generated from in-en. `https://heartfulness.org/uk/` forwards to it.

## Run

```bash
npm run test:hfn-uk                 # all suites (2 workers - this PC runs out of memory with more)
npm run test:hfn-uk:one-by-one      # one suite after another
npx playwright test tests/Heartfulness.org/uk/06_ConnectWithUs.spec.js --project=chromium --headed   # one screen
```

To build the Excel files, save a JSON report first:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=data/Heartfulness.org/uk/results.json npx playwright test tests/Heartfulness.org/uk --project=chromium --workers=2 --reporter=line,json
npm run report:hfn-uk
```

Output files:
- `docs/Heartfulness.org/uk/HFN_uk_Test_Scenarios.xlsx`: scenarios, field validations, new-tab links, defects and page inventory.
- `docs/Heartfulness.org/uk/HFN_uk_Issue_Log.xlsx`: the defect tracker, with screenshots from `Defect_Evidence/`.

## Suites

| Spec | Screen |
|---|---|
| 01_Header | ABOUT / EXPLORE / INSIGHTS menus, EVENTS, DONATE, search |
| 02_Home | hero, What's new, practices, initiatives, FAQ, app links |
| 03_Footer | every footer link |
| 05_About | Who We Are, Four Guides, initiatives |
| 06_ConnectWithUs | contact form: field validations only; a valid form is **never** submitted, because submission requests are blocked |
| 09_Practices | practices, Personal Trainer (meditate-online), Heartspots |
| 12_Events | event list, Eventbrite Book Now, location search, date range |
| 13_Blogs | listing, Daaji category, every post, outgoing links |
| 14_ContentPages | FAQ, Donate, Masterclass, Terms, Privacy, Policies PDFs |
| 15_SiteHealth_Links | HTTP 200 / title / header / footer on every page, 404 page, redirects, broken-link audit |
| 16_Mobile | iPhone 13: hamburger menu, every page fits, form, events, footer |

## Wix specifics (see `helpers/hfn.js`)

- **Header:** the header is a plain `<header>`. Its dropdowns open from the `More ABOUT|EXPLORE|INSIGHTS pages` buttons.
- **Cookie banner:** the Usercentrics banner is dismissed with "Accept All".
- **Clicks before load:** clicks and typing are ignored until Wix finishes loading the page, so the tests retry them.
  - The contact form waits until typing in the Message box sticks.
  - It also re-checks its error messages, because the form can redraw itself just after loading.
- **Lazy lists:** the country-code picker shows a flag, not "+44", and its list loads lazily.
- **heartfulness.org/uk links:** many links point to `heartfulness.org/uk/...` and redirect to `www.heartfulness.uk/...`. Several of those targets are 404s; they're listed in `KNOWN_BROKEN`.
- **Known defects:** scenarios tagged `[DEF-UK-xxx]` check the *correct* behaviour. They're reported as known defects while the bug exists, and flagged "defect looks fixed" once it passes.
