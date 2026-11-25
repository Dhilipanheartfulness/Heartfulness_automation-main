"""
Builds HFN_lv_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/lv/ (Latvia).

Usage:
    npx playwright test tests/Heartfulness.org/lv --project=chromium --reporter=json > hfn-lv-results.json
    python scripts/Heartfulness.org/build_hfn_sg_scenarios.py hfn-lv-results.json[,rerun.json...] [lv-crawl.json]

The scenario list comes from the lv suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each lv scenario mirrors an in-en scenario (HFN-LV-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to lv. Sign-in is out of scope for lv.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'lv', 'HFN_lv_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/lv/'
SPEC_DIR = 'tests/Heartfulness.org/lv/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for lv)'

# Validation messages (in-en -> lv).
TL_MSG = {
    'This field is required': 'Šis lauks ir obligāts',
    'Please enter a valid email id': 'Lūdzu, ievadiet derīgu e-pasta ID',
}

# --------------------------------------------------------------------------------------------
# lv defects (verified on the live site, 24-Nov-2026). Filled from the lv suite's [DEF-LV-...] scenarios.
# (id, severity, module, page URL, summary, steps, expected, actual, scenario)
DEFECTS = [
    ('DEF-LV-HOME-2', 'High', 'Home / Volunteer', BASE, '"Volunteer at Heartfulness" section is never displayed (0 height) and its "JOIN OUR TEAM" link goes to /lv/volunteer/, a 404 "Page Not Found"',
     '1. Open /lv/\n2. Scroll to the end of the page\n3. Open /lv/volunteer/', 'Volunteer section with JOIN OUR TEAM -> volunteer form', 'Section not shown; /lv/volunteer/ is 404', 'HFN-LV-HOME-025'),
    ('DEF-LV-CWU-5', 'High', 'Connect With Us', BASE + 'connect-with-us/', 'Phone Support shows the Latvian number "+37120701232" but its tel: link dials the Indian toll-free number "1 800 121 3492"',
     '1. Open /lv/connect-with-us/\n2. Tap +37120701232', 'Dials +37120701232', 'Dials 1 800 121 3492', 'HFN-LV-CWU-030'),
    ('DEF-LV-ABT-2', 'Medium', 'About', BASE + 'about-heartfulness/', 'The Four Guides: every "Read More" (Babudži, Čaridži, Daadži too) links to /en/lalaji - the English Lalaji page',
     '1. Open /lv/about-heartfulness/\n2. The Four Guides: Read More on Babudži / Čaridži / Daadži', "Each guide's own page", 'Always /en/lalaji', 'HFN-LV-ABT-005'),
    ('DEF-LV-ABT-1', 'Medium', 'About', BASE + 'about-heartfulness/', 'The Four Guides: all four cards show the same description - Lalaji\'s "Shri Ram Chandra of Fatehgarh..." text, in English',
     '1. Open /lv/about-heartfulness/\n2. Move through the Four Guides carousel', "Each guide's own description", "Lalaji's text on every card", 'HFN-LV-ABT-004'),
    ('DEF-LV-HOME-3', 'Medium', 'Home', BASE, '"Meet your trainers" (trainer Dr. Shree Varma) is in the page but never displayed - the section renders with 0 height on desktop and mobile',
     '1. Open /lv/\n2. Scroll between "Heartfulness pasākumi Latvijā" and "Apgūsti..."', 'Trainer section visible', 'Section hidden', 'HFN-LV-HOME-039'),
    ('DEF-LV-HS-1', 'Medium', 'Heartspots', BASE + 'heartspots/', 'Heartspots search for "Riga, Latvia" (5 km) shows "Meditācijas centri(0)" although the site lists the Riga Heartfulness centre at Ūdens iela 12',
     '1. Open /lv/heartspots/\n2. Search "Riga, Latvia"\n3. Open Meditācijas centri', 'Riga centre listed', '0 centres', 'HFN-LV-HS-041'),
    ('DEF-LV-INI-1', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'Initiative cards translate the brand name "Heartfulness" inconsistently: "Sirsnības joga", "Sirdsmīlības retrīti", "Sirsnība Kanha", "Sirdsapziņas institūts" - menu and other pages keep "Heartfulness"',
     '1. Open /lv/heartfulness-initiatives/\n2. Read the card titles', '"Heartfulness ..." in every title', 'Machine-translated brand name', 'HFN-LV-INI-006'),
    ('DEF-LV-PRC-2', 'Medium', 'Practices', BASE + 'heartfulness-practices/', 'Practices: Vispasaules lūgšana (Universal prayer) "KLAUSĪTIES AUDIO" plays a meditation recording instead of the prayer (same as in-en DEF-018)',
     '1. Open /lv/heartfulness-practices/\n2. Vispasaules lūgšana > KLAUSĪTIES AUDIO', 'Universal prayer audio', 'Meditation audio', 'HFN-LV-PRC-007'),
    ('DEF-LV-FTR-1', 'Medium', 'Footer / Legal', BASE, 'Footer "Privātums" (Privacy) links to the English /en/privacy-policy/ - lv has no privacy page (/lv/privacy-policy/ is 404)',
     '1. Footer > Privātums', 'lv privacy policy', 'English /en/privacy-policy/', 'HFN-LV-FTR-019'),
    ('DEF-LV-CWU-1', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'The consent text mentions "lietošanas noteikumiem un privātuma politiku" (terms of use, privacy policy) but has no links to them',
     '1. Open /lv/connect-with-us/\n2. Read the consent checkbox text', 'Links to Terms and Privacy', 'Plain text', 'HFN-LV-CWU-004'),
    ('DEF-LV-CWU-3', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Valid names with hyphen / apostrophe ("Anna-Marija", "O\'Brien") are rejected with "Lūdzu, ievadiet derīgu Vārds." (same as in-en DEF-011)',
     "1. Vārds = Anna-Marija, Uzvārds = O'Brien\n2. SŪTĪT", 'Accepted', 'Rejected', 'HFN-LV-CWU-020'),
    ('DEF-LV-SMK-2', 'Medium', 'Page health / Accessibility', BASE, 'lv pages declare <html lang="en"> although the content is Latvian (hreflang lists lv-LV) - screen readers use an English voice',
     '1. Open /lv/\n2. Inspect <html lang>', 'lang="lv"', 'lang="en"', 'HFN-LV-SMK-007'),
    ('DEF-LV-HOME-1', 'Low', 'Home', BASE, 'lv home page has a "Component Not Found" heading (h1) - a missing CMS component; the page has no real h1',
     '1. Open /lv/\n2. Inspect the h1', 'Real page heading', '"Component Not Found"', 'HFN-LV-HOME-043'),
    ('DEF-LV-SMK-1', 'Low', 'Page health / Accessibility', BASE, 'Pages without any h1/h2 heading: /lv/heartfulness-center/, /lv/meditate-online/, /lv/heartfulness-joga/',
     '1. Open each page\n2. Inspect headings', 'A page heading', 'No heading', 'HFN-LV-SMK-006'),
    ('DEF-LV-CTR-1', 'Low', 'Centres', BASE + 'heartfulness-center/', 'Heartfulness centri Latvijā page has no headings: "Heartfulness centri Latvijā", "Heartfulness centrs Rīgā / Valmierā" are plain text',
     '1. Open /lv/heartfulness-center/', 'Headings for the page and each centre', 'Plain text', 'HFN-LV-CTR-003'),
    ('DEF-LV-CTR-2', 'Low', 'Centres', BASE + 'heartfulness-center/', 'Valmiera centre contacts (+371 20035345, Facebook "Meditācijas centrs Valmierā", Instagram "meditacija.valmiera") are plain text, not links',
     '1. Open /lv/heartfulness-center/\n2. Valmiera contacts', 'tel: / Facebook / Instagram links', 'Plain text', 'HFN-LV-CTR-004'),
    ('DEF-LV-EVT-1', 'Low', 'Events', BASE + 'events/', 'Events: the city search box placeholder is Latin "Quaerere urbem" instead of Latvian',
     '1. Open /lv/events/', 'Latvian placeholder (e.g. "Meklēt pilsētu")', '"Quaerere urbem"', 'HFN-LV-EVT-012'),
    ('DEF-LV-EVT-2', 'Low', 'Events', BASE + 'events/', 'Events: filter values (All / Active / Archive / Gathering / Workshop / language names) and "VIEW DETAILS" are English',
     '1. Open /lv/events/\n2. Open the filters', 'Latvian values', 'English values', 'HFN-LV-EVT-013'),
    ('DEF-LV-EVT-3', 'Low', 'Events', BASE + 'events/', 'After "Notīrīt filtrus" the Pasākuma kategorija (event type) dropdown is blank instead of "All" (same as in-en DEF-016)',
     '1. Pasākuma kategorija = Workshop\n2. Notīrīt filtrus', '"All"', 'Blank', 'HFN-LV-EVT-009b'),
    ('DEF-LV-INI-2', 'Low', 'Initiatives', BASE + 'heartfulness-initiatives/', 'Initiatives page intro "Check out some of our local initiatives aimed at environmental impact, sustainability and much more." is English',
     '1. Open /lv/heartfulness-initiatives/', 'Latvian intro', 'English intro', 'HFN-LV-INI-007'),
    ('DEF-LV-PRC-1', 'Low', 'Practices', BASE + 'heartfulness-practices/', 'Practices: the 5th practice is still English - heading "Explore the art of letting go" and button "LISTEN AUDIO"',
     '1. Open /lv/heartfulness-practices/', 'Latvian heading and "KLAUSĪTIES AUDIO"', 'English', 'HFN-LV-PRC-008'),
    ('DEF-LV-HS-2', 'Low', 'Heartspots', BASE + 'heartspots/', 'Send a message pop-up says "... pēc Hearspots komandas pārbaudes" (typo for Heartspots, same as in-en DEF-020)',
     '1. Search a location\n2. NOSŪTĪT ZIŅU', '"Heartspots"', '"Hearspots"', 'HFN-LV-HS-034'),
    ('DEF-LV-HS-3', 'Low', 'Heartspots', BASE + 'heartspots/', 'Centre cards: the "visit website" link reads "VIST VIETNE" - "Vist" is not a Latvian word (e.g. "Apmeklēt vietni")',
     '1. Search Chennai\n2. Meditācijas centri', 'Correct Latvian', '"VIST VIETNE"', 'HFN-LV-HS-016'),
    ('DEF-LV-CWU-2', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)',
     '1. E-pasta adrese = abc@domain..com\n2. SŪTĪT', 'Invalid email message', 'Accepted', 'HFN-LV-CWU-016'),
    ('DEF-LV-CWU-4', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Phone (Tālrunis) accepts a 2-digit number without any validation error (same as in-en DEF-009)',
     '1. Tālrunis = 12\n2. SŪTĪT', 'Invalid phone message', 'Accepted', 'HFN-LV-CWU-021'),
    ('DEF-LV-SMK-3', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /lv/ (same as in-en DEF-014); the 404 page is English',
     '1. Open an unknown /lv/ URL\n2. Go Home', '/lv/', '/en/', 'HFN-LV-SMK-003'),
    ('DEF-LV-RSP-1', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name (same as in-en DEF-022)',
     '1. iPhone 13 viewport\n2. Inspect header icon buttons', 'aria-label on both', 'No accessible name', 'HFN-LV-RSP-016'),
    ('DEF-LV-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "Filtri" toggle has aria-label="SEARCH" (same as in-en DEF-023)',
     '1. iPhone 13 viewport, /lv/events/\n2. Inspect Filtri toggle', 'Name "Filtri"', 'Name "SEARCH"', 'HFN-LV-RSP-036'),
]

# Issue-log extras: id -> (short title, priority, category, suggested fix)
EXTRA = {
    'DEF-LV-HOME-2': ('Volunteer section hidden, JOIN OUR TEAM -> 404', 'P1', 'Broken link / Content', 'Publish /lv/volunteer/ (or link to the global volunteer page) and show the section'),
    'DEF-LV-CWU-5': ('Latvian phone number dials an Indian number', 'P1', 'Wrong link', 'Set the tel: link to tel:+37120701232'),
    'DEF-LV-ABT-2': ('Every guide Read More opens English Lalaji', 'P2', 'Wrong link', 'Link each card to its guide page'),
    'DEF-LV-ABT-1': ('Four Guides: same description on every card', 'P2', 'Content', 'Give each guide card its own (Latvian) description'),
    'DEF-LV-HOME-3': ('Meet your trainers section hidden', 'P2', 'Layout / Content', 'Fix the section rendering or remove it'),
    'DEF-LV-HS-1': ('Heartspots: Riga centre not found', 'P2', 'Data', 'Register the Riga (and Valmiera) centre in Heartspots'),
    'DEF-LV-INI-1': ('Brand name "Heartfulness" machine-translated', 'P2', 'Content / Translation', 'Keep "Heartfulness" untranslated in all card titles and texts'),
    'DEF-LV-PRC-2': ('Universal prayer audio plays a meditation recording', 'P2', 'Content / Media', 'Point the button to the universal prayer recording'),
    'DEF-LV-FTR-1': ('No lv privacy page; footer goes to English', 'P2', 'Legal / Locale', 'Publish /lv/privacy-policy/ and link it'),
    'DEF-LV-CWU-1': ('Consent text without Terms / Privacy links', 'P2', 'Legal / Usability', 'Link the terms and privacy words'),
    'DEF-LV-CWU-3': ('Names with hyphen / apostrophe rejected', 'P2', 'Field validation', "Allow - and ' in names"),
    'DEF-LV-SMK-2': ('html lang="en" on Latvian pages', 'P2', 'Accessibility / SEO', 'Set lang="lv" on /lv/ pages'),
    'DEF-LV-HOME-1': ('"Component Not Found" heading on home', 'P3', 'Content / CMS', 'Fix or remove the missing component'),
    'DEF-LV-SMK-1': ('Pages without a heading', 'P3', 'Accessibility / SEO', 'Add an h1 to each page'),
    'DEF-LV-CTR-1': ('Centres page has no headings', 'P3', 'Accessibility / SEO', 'Use headings for the page and centre names'),
    'DEF-LV-CTR-2': ('Valmiera contacts not clickable', 'P3', 'Usability', 'Make phone / Facebook / Instagram links'),
    'DEF-LV-EVT-1': ('Events placeholder in Latin', 'P3', 'Translation', 'Use a Latvian placeholder'),
    'DEF-LV-EVT-2': ('Events filters / VIEW DETAILS in English', 'P3', 'Translation', 'Translate the filter values and button'),
    'DEF-LV-EVT-3': ('Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-LV-INI-2': ('Initiatives intro in English', 'P3', 'Translation', 'Translate the intro'),
    'DEF-LV-PRC-1': ('5th practice untranslated', 'P3', 'Translation', 'Translate heading and button'),
    'DEF-LV-HS-2': ('Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-LV-HS-3': ('"VIST VIETNE" not Latvian', 'P3', 'Translation', 'Use "Apmeklēt vietni"'),
    'DEF-LV-CWU-2': ('Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-LV-CWU-4': ('2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-LV-SMK-3': ('404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-LV-RSP-1': ('Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-LV-RSP-2': ('Mobile Filtri toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
}

# Known defects whose scenarios now pass (filled when a defect is fixed).
FIXED = {}

# in-en scenarios intentionally NOT mirrored on lv: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-HDR-011': 'lv Ieskaties menu has no "Dil Se With Daaji"',
    'HFN-HDR-013': "lv Ieskaties menu has no Daaji's Messages",
    'HFN-HDR-022': 'lv menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'lv menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'lv header has no Books submenu',
    'HFN-HDR-03': 'lv header has no Books submenu',
    'HFN-FTR-01': 'lv footer has no Subscriptions column / Celebrations / Vraj Vaibhav links',
    'HFN-FTR-020': 'No refund policy on lv',
    'HFN-LGL-003': 'No refund policy page on lv',
    'HFN-BHM-': 'No Bhandara Messages page on lv',
    'HFN-CEL-': 'No Celebrations page on lv',
    'HFN-RET-': 'No Retreat page on lv (Initiatives links /en/wellness-retreats/)',
    'HFN-KAU-': 'No Kaushalam page on lv (Initiatives links /en/kaushalam/)',
    'HFN-BLG-': 'No blogs on lv',
    'HFN-MC-': 'No Masterclass page on lv (home / initiatives link /en/masterclass/)',
    'HFN-VOL-': 'lv Volunteer page is 404 (DEF-LV-HOME-2)',
    'HFN-AUTH': 'Sign-in out of scope for lv',
    'HFN-CWU-002': 'lv has one contact form (no General / Technical tabs)',
    'HFN-CWU-003': 'lv has one contact form (no tabs)',
    'HFN-CWU-02': 'lv has one contact form (no Technical tab)',
    'HFN-CWU-04': 'lv has one contact form (no Technical tab)',
    'HFN-CWU-05': 'lv has one contact form (no Technical tab)',
    'HFN-HOME-002': 'lv hero is one static banner (no carousel dots)',
    'HFN-HOME-003': 'lv hero has no book slides',
    'HFN-HOME-004': 'lv hero has no book slides',
    'HFN-HOME-005': 'lv hero has no book slides',
    'HFN-HOME-007': 'lv home has no Guinness World Record banner',
    'HFN-HOME-008': 'lv home has no WATCH NOW banner',
    'HFN-HOME-009b': 'lv hero panel has no tabs',
    'HFN-HOME-015': 'lv Jaunumi panel has only the daily thought',
    'HFN-HOME-016': 'lv Jaunumi panel has only the daily thought',
    'HFN-HOME-018': 'lv hero has no ‹ › arrows',
    'HFN-HOME-026': 'lv home has no FAQ',
    'HFN-HOME-03': 'lv home has no stories carousel / Popular in Past',
    'HFN-HOME-040': 'lv home shows one (hidden) trainer - DEF-LV-HOME-3',
    'HFN-HOME-041': 'lv home shows one (hidden) trainer - DEF-LV-HOME-3',
    'HFN-HOME-042': 'lv volunteer section is hidden - DEF-LV-HOME-2',
    'HFN-ABT-01': 'No guide detail pages on lv (Read More -> /en/lalaji, DEF-LV-ABT-2)',
    'HFN-INI-': 'lv Initiatives page is a different (card grid) page - covered by HFN-LV-INI-0xx / 1xx',
}


def to_tl(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/lv/').replace('in-en', 'lv')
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
                            if not x['id'].startswith('HFN-LV-'):  # reports may hold several locales
                                continue
                            x['spec'] = os.path.basename(sp.get('file') or file)
                            out[x.get('title') or x['id']] = x  # ids repeat (one per page / option): key by title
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
        for m in re.finditer(r"test\(\s*[`'\"](HFN-LV-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
            out[m.group(1)] = {'id': m.group(1), 'title': f'{m.group(1)} | {m.group(2)}', 'status': '', 'error': '', 'spec': f}
    return out


MODULE_BY_SPEC = {
    '01_Header': 'Header', '02_Home': 'Home', '03_Footer': 'Footer', '05_About': 'About', '06_ConnectWithUs': 'Connect With Us',
    '09_Practices': 'Practices', '10_Heartspots': 'Heartspots', '11_Initiatives': 'Initiatives', '12_Events': 'Events',
    '14_ContentPages': 'Content pages', '15_SiteHealth_Links': 'Page health', '16_Mobile': 'Responsive',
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
        en_id = tc.replace('HFN-LV-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-LV-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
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

    # Manual in-en scenarios are listed too (same cases apply to lv; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-LV-', 1), r[1], to_tl(r[2]), r[3], to_tl(r[4]), PRE, to_tl(r[6]), to_tl(r[7]), to_tl(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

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
    vals = [[to_tl(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-LV-', v[-1])] for v in EN.VALIDATIONS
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
                reason = 'Sign-in out of scope for lv'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'lv TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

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
    EN.table(wp, ['URL (crawled from https://heartfulness.org/lv/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness lv (Latvia) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /lv/ ({len(inv) or 15} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-LV-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to lv.'),
        ('New-tab rule', 'New tabs are outside the lv flow: validate the URL, close the tab, continue on the lv page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/lv --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-LV-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-LV)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-LV-*\")")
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
