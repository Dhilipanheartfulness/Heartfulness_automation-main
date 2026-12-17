"""
Builds HFN_sg_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/sg/ (Singapore).

Usage:
    npx playwright test tests/Heartfulness.org/sg --project=chromium --reporter=json > hfn-sg-results.json
    python scripts/Heartfulness.org/build_hfn_sg_scenarios.py hfn-sg-results.json[,rerun.json...] [sg-crawl.json]

The scenario list comes from the sg suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each sg scenario mirrors an in-en scenario (HFN-SG-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to sg. Sign-in is out of scope for sg.
"""
import importlib.util
import json
import os
import re
import sys
from datetime import date

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # project root (scripts/Heartfulness.org/..)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'sg', 'HFN_sg_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/sg/'
SPEC_DIR = 'tests/Heartfulness.org/sg/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for sg)'

# Validation messages (in-en -> sg).
TL_MSG = {}  # sg is an English site: the in-en validation messages apply unchanged

# --------------------------------------------------------------------------------------------
# sg defects (verified on the live site, 20-Nov-2026). Filled from the sg suite's [DEF-SG-...] scenarios.
# (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
# --------------------------------------------------------------------------------------------
DEFECTS = [
    ('DEF-SG-CON-1', 'Medium', 'Find Us / Timings', BASE + 'timings-locations/', 'Meditation Timings & Locations: the Wednesday locations Jurong East, Senkang, Kallang, Bedok Reservoir and Yew Tee show an empty "Address" (only the Google map link)',
     '1. Open /sg/timings-locations/\n2. Look at the Wednesday sessions', 'Street address for every location', 'Address empty for 5 locations', 'HFN-SG-CON-023'),
    ('DEF-SG-MC-3', 'Medium', 'Masterclass', BASE + 'masterclass/', 'Masterclass: the Italian videos (3 days) show "This video is unavailable" on YouTube (same as in-en DEF-017)',
     '1. Open /sg/masterclass/\n2. SELECT YOUR LANGUAGE > Italian', 'Video plays', 'Video unavailable', 'HFN-SG-MC-050'),
    ('DEF-SG-HS-1', 'Medium', 'Heartspots', BASE + 'heartspots/', 'Send a message pop-up: empty Name* / Email* (and missing reCAPTCHA) give no error - SUBMIT silently does nothing (same as in-en DEF-019)',
     '1. Search a location\n2. SEND A MESSAGE on a trainer\n3. SUBMIT empty', 'Required-field messages', 'No message, nothing happens', 'HFN-SG-HS-025'),
    ('DEF-SG-INI-1', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'Initiatives: "Retreat Programmes" and "Contemplate Meditate Evolve" play the Kaushalam video instead of their own (same as in-en DEF-021)',
     '1. Open /sg/heartfulness-initiatives/\n2. Play video: Retreat Programmes', 'Retreat video', 'Kaushalam video', 'HFN-SG-INI-5xx (card videos)'),
    ('DEF-SG-PRC-1', 'Medium', 'Practices', BASE + 'practice/', 'Practices: the Universal prayer section "LISTEN AUDIO" plays a meditation recording instead of the universal prayer (same as in-en DEF-018)',
     '1. Open /sg/practice/\n2. Universal prayer > LISTEN AUDIO', 'Universal prayer audio', 'Meditation audio', 'HFN-SG-PRC-007'),
    ('DEF-SG-CON-2', 'Low', 'Find Us / Timings', BASE + 'timings-locations/', 'Meditation Timings & Locations: contact numbers are plain text (no tel: links, unlike Contact Us) and contain hidden Unicode direction marks (U+202A / U+202C), so they cannot be tapped and copy wrongly',
     '1. Open /sg/timings-locations/ on a phone\n2. Tap a contact number', 'Number dials (tel: link)', 'Not a link; hidden characters in the text', 'HFN-SG-CON-024'),
    ('DEF-SG-HOM-1', 'Low', 'Home', BASE, 'Home "Experiences" carousel: one slide (Vignesh) has no READ MORE link - every other slide has one',
     '1. Open /sg/\n2. Experiences carousel: move to Vignesh', 'READ MORE link on every slide', 'No READ MORE on that slide', 'HFN-SG-HOME-044'),
    ('DEF-SG-MC-1', 'Low', 'Masterclass', BASE + 'masterclass/', 'Masterclass registration: invalid name message reads "Please enter a valid Enter your Name." (label text injected into the message; same as in-en DEF-006)',
     '1. Enter 12345 as name\n2. SUBMIT', '"Please enter a valid name"', 'Garbled message', 'HFN-SG-MC-018'),
    ('DEF-SG-MC-2', 'Low', 'Masterclass', BASE + 'masterclass/', 'Masterclass forms: label typo "Enter you Email" (same as in-en DEF-007)',
     '1. Open /sg/masterclass/ forms', '"Enter your Email"', '"Enter you Email"', 'HFN-SG-MC-019'),
    ('DEF-SG-HS-2', 'Low', 'Heartspots', BASE + 'heartspots/', 'Send a message pop-up says "verification by Hearspots team" (typo for Heartspots; same as in-en DEF-020)',
     '1. Open SEND A MESSAGE', '"Heartspots"', '"Hearspots"', 'HFN-SG-HS-034'),
    ('DEF-SG-EVT-1', 'Low', 'Events', BASE + 'events/', 'Events: after CLEAR FILTERS the Event Type dropdown is blank instead of "All" (same as in-en DEF-016)',
     '1. Event type = Workshop\n2. CLEAR FILTERS', 'Event type "All"', 'Blank', 'HFN-SG-EVT-009b'),
    ('DEF-SG-SMK-1', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /sg/ (same as in-en DEF-014)',
     '1. Open an unknown /sg/ URL\n2. Go Home', '/sg/', '/en/', 'HFN-SG-SMK-003'),
    ('DEF-SG-RSP-1', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name (same as in-en DEF-022)',
     '1. iPhone 13 viewport\n2. Inspect header icon buttons', 'aria-label on both', 'No accessible name', 'HFN-SG-RSP-016'),
    ('DEF-SG-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" (same as in-en DEF-023)',
     '1. iPhone 13 viewport, /sg/events/\n2. Inspect FILTERS toggle', 'Name "FILTERS"', 'Name "SEARCH"', 'HFN-SG-RSP-036'),
    ('DEF-SG-HOM-2', 'High', 'Home', BASE, 'Home page section "Bring balance in your life and clarity to your mind" is EMPTY on /sg/: the CMS sends its text but the page does not display it (the same section shows on /lv/ and in-en)',
     '1. Open https://heartfulness.org/sg/\n2. Scroll to the section below the hero', 'Section heading and text are shown', 'Empty block', 'HFN-SG-HOME-001'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix).
EXTRA = {
    'DEF-SG-CON-1': ('Timings page: 5 locations have no address', 'P2', 'Content', 'Add the street address of Jurong East, Senkang, Kallang, Bedok Reservoir and Yew Tee'),
    'DEF-SG-MC-3': ('Masterclass Italian videos unavailable', 'P2', 'Broken media', 'Re-publish the Italian videos or update the links'),
    'DEF-SG-HS-1': ('Send a message: empty required fields give no error', 'P2', 'Field validation', 'Show the required-field messages and a reCAPTCHA prompt'),
    'DEF-SG-INI-1': ('Initiatives: two cards play the Kaushalam video', 'P2', 'Content / Media', 'Link each card to its own video'),
    'DEF-SG-PRC-1': ('Universal prayer audio plays a meditation recording', 'P2', 'Content / Media', 'Point LISTEN AUDIO to the universal prayer recording'),
    'DEF-SG-CON-2': ('Timings page phone numbers not tappable, hidden characters', 'P3', 'Content / Usability', 'Make them tel: links and remove the U+202A/U+202C marks'),
    'DEF-SG-HOM-1': ('Home Experiences: one slide without READ MORE', 'P3', 'Content', 'Add the READ MORE link to the Vignesh slide'),
    'DEF-SG-MC-1': ('Masterclass invalid-name message garbled', 'P3', 'Content / Validation message', 'Use "Please enter a valid name"'),
    'DEF-SG-MC-2': ('Typo "Enter you Email"', 'P3', 'Content', 'Change to "Enter your Email"'),
    'DEF-SG-HS-2': ('Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-SG-EVT-1': ('Events "Clear Filters" leaves Event Type blank', 'P3', 'Functional', 'Reset Event Type to "All" on Clear Filters'),
    'DEF-SG-SMK-1': ('404 page "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-SG-RSP-1': ('Mobile header icon buttons have no accessible name', 'P3', 'Accessibility', 'Add aria-label to the language and search icon buttons'),
    'DEF-SG-RSP-2': ('Mobile Events filter toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set the toggle aria-label to its visible text'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {}

# in-en scenarios intentionally NOT mirrored on sg: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-HDR-011': 'sg header has no "Dil Se With Daaji"',
    'HFN-HDR-022': 'sg header has no Heartfulness Celebrations',
    'HFN-HDR-023': 'sg header has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'sg header has no Books submenu (sg: Explore > Insights submenu, HFN-SG-HDR-021)',
    'HFN-HDR-03': 'sg header has no Books submenu',
    'HFN-FTR-007': 'sg footer has no Kanha link',
    'HFN-FTR-013': 'sg footer has no Heartfulness Celebrations link',
    'HFN-FTR-020': 'sg footer has no Refund policy link',
    'HFN-LGL-003': 'No refund policy page on sg',
    'HFN-BHM-': 'No Bhandara Messages page on sg',
    'HFN-CEL-': 'No Celebrations page on sg',
    'HFN-RET-': 'No Retreat page on sg (Initiatives links /global/retreat)',
    'HFN-BLG-': 'No blogs on sg',
    'HFN-VOL-': 'No Volunteer page on sg (07 = Experiences)',
    'HFN-CWU-': 'No contact form on sg - Contact Us / centre / timings pages covered by HFN-SG-CON scenarios',
    'HFN-AUTH': 'Sign-in out of scope for sg',
    'HFN-HOME-002': 'sg hero is one static banner (no carousel dots)',
    'HFN-HOME-003': 'sg hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'sg hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'sg hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'sg home has no Guinness World Record banner',
    'HFN-HOME-008': 'sg home has no WATCH NOW banner',
    'HFN-HOME-009b': 'sg hero has only "What\'s new" (no tabs to switch)',
    'HFN-HOME-018': 'sg hero has no ‹ › arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on sg',
    'HFN-HOME-037': 'No "Popular in Past" tab on sg',
    'HFN-HOME-038': 'No "Popular in Past" tab on sg',
    'HFN-ABT-014': 'sg About page has no app-store section',
    'HFN-ABT-015': 'sg About page has no app-store section',
}


def to_tl(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/sg/').replace('in-en', 'sg')
    for en, hi in TL_MSG.items():
        text = text.replace(en, f'{hi} ({en})')
    return text


def scenario_results(report_paths):
    """id -> {status, title, error, spec} from the 'scenario' annotations of one or more JSON reports (later wins)."""
    out = {}
    for path in [p for p in (report_paths or '').split(',') if p and os.path.exists(p)]:
        raw = open(path, encoding='utf-8', errors='replace').read()
        raw = raw[raw.index('{'):]  # tolerate console lines before the JSON
        data = json.loads(raw)

        def walk(s, file=''):
            file = s.get('file', file)
            for x in s.get('suites', []):
                walk(x, file)
            for sp in s.get('specs', []):
                for t in sp['tests']:
                    for res in t['results'][-1:]:
                        for a in (res.get('annotations') or []) + (t.get('annotations') or []):
                            if a.get('type') != 'scenario':
                                continue
                            x = json.loads(a['description'])
                            if not x['id'].startswith('HFN-SG-'):  # reports may hold several locales
                                continue
                            x['spec'] = os.path.basename(sp.get('file') or file)
                            out[x['id']] = x
        for s in data.get('suites', []):
            walk(s)
    return out


def static_scenarios():
    """Fallback when no report is given: scenario titles parsed from the spec files."""
    out = {}
    d = os.path.join(ROOT, SPEC_DIR)
    for f in sorted(os.listdir(d)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(d, f), encoding='utf-8').read()
        for m in re.finditer(r"test\(\s*[`'\"](HFN-SG-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
            out[m.group(1)] = {'id': m.group(1), 'title': f'{m.group(1)} | {m.group(2)}', 'status': '', 'error': '', 'spec': f}
    return out


MODULE_BY_SPEC = {
    '01_Header': 'Header', '02_Home': 'Home', '03_Footer': 'Footer', '05_About': 'About', '06_ContactUs': 'Find Us / Contact',
    '07_Experiences': 'Experiences', '08_Masterclass': 'Masterclass', '09_Practices': 'Practices', '10_Heartspots': 'Heartspots',
    '11_Initiatives': 'Initiatives', '12_Events': 'Events', '13_Blogs': 'Blogs', '14_ContentPages': 'Content pages',
    '15_SiteHealth_Links': 'Page health', '16_Mobile': 'Responsive',
}


def main():
    report = sys.argv[1] if len(sys.argv) > 1 else None
    crawl = sys.argv[2] if len(sys.argv) > 2 else None
    scen = scenario_results(report) or static_scenarios()
    en_rows = {r[0]: r for r in EN.S}

    def order(x):
        return (x['spec'], [int(n) if n.isdigit() else n for n in re.split(r'(\d+)', x['id'])])

    rows, defect_ids = [], set()
    for x in sorted(scen.values(), key=order):
        tc = x['id']
        en_id = tc.replace('HFN-SG-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-SG-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
        defect_ids.update(defs)
        module = MODULE_BY_SPEC.get(x['spec'].replace('.spec.js', ''), en[1] if en else '')
        status = {'pass': 'Pass', 'known-defect': 'Known defect', 'skipped': 'Skipped', 'fail': 'Fail', 'defect-fixed': 'Fail', '': ''}.get(x.get('status', ''), 'Fail')
        auto = AK if defs else A
        if en:
            url = to_tl(en[2])
            feature, steps, data, expected, typ, pri = en[3], to_tl(en[6]), to_tl(en[7]), to_tl(en[8]), en[9], en[10]
            mirror = en_id
        else:
            url, feature, steps, data, expected, typ, pri, mirror = BASE, module, '1. ' + title, '-', title, 'Functional', 'P2', ''
        remark = ', '.join(sorted(set(defs)))
        if status == 'Fail' and x.get('error'):
            remark = (remark + ' | ' if remark else '') + 'Last error: ' + x['error'][:200]
        rows.append([tc, module, url, feature, title, PRE, steps, data, expected, typ, pri, auto, SPEC_DIR + x['spec'], mirror, status, remark])

    # Manual in-en scenarios are listed too (same cases apply to sg; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-SG-', 1), r[1], to_tl(r[2]), r[3], to_tl(r[4]), PRE, to_tl(r[6]), to_tl(r[7]), to_tl(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

    wb = Workbook()
    ws = wb.active
    ws.title = 'Test Scenarios'
    headers = ['TC ID', 'Module', 'Page URL', 'Feature / Element', 'Scenario', 'Pre-conditions', 'Test Steps', 'Test Data', 'Expected Result',
               'Test Type', 'Priority', 'Automation Status', 'Automation Spec', 'Mirrors in-en TC', 'Last Run', 'Defect / Remarks']
    EN.table(ws, headers, rows, [16, 16, 34, 26, 44, 22, 40, 24, 40, 13, 8, 18, 36, 14, 12, 30])
    n = ws.max_row
    for col, opts in (('K', '"P1,P2,P3"'), ('L', f'"{A},{AK},{M}"'), ('O', '"Pass,Fail,Known defect,Skipped,Not run,Blocked"')):
        dv = DataValidation(type='list', formula1=opts, allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f'{col}2:{col}{n}')
    for val, color in (('Pass', 'C6EFCE'), ('Fail', 'FFC7CE'), ('Known defect', 'FFEB9C')):
        ws.conditional_formatting.add(f'O2:O{n}', FormulaRule(formula=[f'$O2="{val}"'], fill=PatternFill('solid', start_color=color)))
    ws.conditional_formatting.add(f'L2:L{n}', FormulaRule(formula=[f'$L2="{M}"'], fill=PatternFill('solid', start_color='DDEBF7')))

    # ---- Field validations (same rules as in-en, English messages)
    wv = wb.create_sheet('Field Validations')
    vals = [[to_tl(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-SG-', v[-1])] for v in EN.VALIDATIONS
            if not re.search(r'sign|login|password|auth', str(v[0]), re.I)]
    EN.table(wv, ['Form', 'Field', 'Mandatory', 'Validation Rule', 'Negative / Boundary Inputs', 'Expected Message / Behaviour', 'Covered by TC'], vals, [28, 30, 11, 30, 44, 50, 24])

    # ---- New-tab links
    wn = wb.create_sheet('New-Tab Links')
    EN.table(wn, ['TC ID', 'Module', 'Page URL', 'Scenario', 'Expected new-tab URL / result'],
             [(r[0], r[1], r[2], r[4], r[8]) for r in rows if r[9] == 'New Tab' or 'new tab' in r[4].lower()], [16, 18, 40, 50, 50])

    # ---- Defects
    wd = wb.create_sheet('Defects')
    drows = list(DEFECTS)
    known = {d[0] for d in drows}
    for d in sorted(defect_ids - known):
        linked = ', '.join(r[0] for r in rows if d in (r[15] or ''))
        drows.append((d, 'Medium', '', '', 'See linked scenario title', '', '', '', linked))
    EN.table(wd, ['ID', 'Severity', 'Area', 'URL', 'Summary', 'Steps to Reproduce', 'Expected', 'Actual', 'Linked TC'], drows, [16, 10, 18, 40, 60, 32, 26, 30, 24])
    sev = {'High': 'FFC7CE', 'Medium': 'FFEB9C', 'Low': 'DDEBF7'}
    for r in range(2, wd.max_row + 1):
        c = wd.cell(row=r, column=2)
        if c.value in sev:
            c.fill = PatternFill('solid', start_color=sev[c.value])

    # ---- in-en coverage comparison
    wc = wb.create_sheet('in-en Coverage Map')
    tl_by_en = {r[13]: r[0] for r in rows if r[13]}
    cmp_rows = []
    for r in EN.S:
        if r[0] in tl_by_en:
            cmp_rows.append((r[0], r[1], r[4], tl_by_en[r[0]], 'Mirrored'))
        else:
            reason = OMITTED.get(r[0]) or next((v for k, v in OMITTED.items() if r[0].startswith(k)), '')
            if not reason and (r[1] == 'Sign In' or r[0].startswith('HFN-AUTH')):
                reason = 'Sign-in out of scope for sg'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'sg TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

    # ---- Page inventory
    wp = wb.create_sheet('Page Inventory')
    inv = []
    if crawl and os.path.exists(crawl):
        d = json.load(open(crawl, encoding='utf-8'))
        pages = d['pages']
        if isinstance(pages, dict):  # newer crawl_hfn.js format: {url: page}
            pages = [dict(v, url=v.get('url', k)) if isinstance(v, dict) else {'url': k, 'status': v} for k, v in pages.items()]
        for p in pages:
            if 'error' in p:
                inv.append((p['url'], 'ERR', '', '', 0, p['error'][:80]))
                continue
            inv.append((p['url'], p.get('status'), p.get('title', ''), ' / '.join(p.get('h1') or p.get('h2', [])[:1])[:80], len(p.get('forms', [])), ''))
    EN.table(wp, ['URL (crawled from https://heartfulness.org/sg/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness sg (Singapore) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /sg/ ({len(inv) or 35} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-SG-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to sg.'),
        ('New-tab rule', 'New tabs are outside the sg flow: validate the URL, close the tab, continue on the sg page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/sg --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-SG-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
    ]
    for i, (k, v) in enumerate(info, 3):
        sm.cell(row=i, column=1, value=k).font = EN.BOLD
        c = sm.cell(row=i, column=2, value=v)
        c.font, c.alignment = EN.BODY, EN.WRAP
        sm.merge_cells(start_row=i, start_column=2, end_row=i, end_column=8)
        sm.row_dimensions[i].height = 30
    r0 = 3 + len(info) + 1
    hdrs = ['Module', 'Total', 'Automated', 'Known defect', 'Manual', 'Last run Pass', 'Last run Known defect', 'Last run Fail']
    for c, h in enumerate(hdrs, 1):
        cell = sm.cell(row=r0, column=c, value=h)
        cell.font, cell.fill, cell.border, cell.alignment = EN.HDR_FONT, EN.HDR_FILL, EN.BORDER, Alignment(wrap_text=True)
    modules = []
    for r in rows:
        if r[1] not in modules:
            modules.append(r[1])
    TS = "'Test Scenarios'"
    for i, mod in enumerate(modules, r0 + 1):
        sm.cell(row=i, column=1, value=mod)
        sm.cell(row=i, column=2, value=f'=COUNTIF({TS}!$B:$B,$A{i})')
        sm.cell(row=i, column=3, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{A}")')
        sm.cell(row=i, column=4, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{AK}")')
        sm.cell(row=i, column=5, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{M}")')
        sm.cell(row=i, column=6, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$O:$O,"Pass")')
        sm.cell(row=i, column=7, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$O:$O,"Known defect")')
        sm.cell(row=i, column=8, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$O:$O,"Fail")')
    last = r0 + len(modules)
    tot = last + 1
    sm.cell(row=tot, column=1, value='TOTAL').font = EN.BOLD
    for c in range(2, 9):
        col = get_column_letter(c)
        sm.cell(row=tot, column=c, value=f'=SUM({col}{r0 + 1}:{col}{last})').font = EN.BOLD
    for row in sm.iter_rows(min_row=r0 + 1, max_row=tot, max_col=8):
        for cell in row:
            cell.border = EN.BORDER
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-SG)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-SG-*\")")
    sm.column_dimensions['A'].width = 30
    for c in 'BCDEFGH':
        sm.column_dimensions[c].width = 14

    for w in wb.worksheets:
        w.sheet_view.zoomScale = 90
    from openpyxl.workbook.properties import CalcProperties
    wb.calculation = CalcProperties(fullCalcOnLoad=True)
    out = OUT
    try:
        wb.save(out)
    except PermissionError:
        out = OUT.replace('.xlsx', '_updated.xlsx')
        wb.save(out)
        print(f'NOTE: {OUT} is open/locked - saved to {out} instead')
    auto = sum(1 for r in rows if r[11] != M)
    print(f'Wrote {out}: {len(rows)} scenarios ({auto} automated, {len(rows) - auto} manual), {len(drows)} defects, {len(inv)} pages')


if __name__ == '__main__':
    main()
