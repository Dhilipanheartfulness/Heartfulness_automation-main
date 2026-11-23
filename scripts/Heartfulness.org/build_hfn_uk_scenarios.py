"""
Builds HFN_uk_Test_Scenarios.xlsx - the test-scenario catalogue for https://www.heartfulness.uk/ (United Kingdom, Wix site).

Usage:
    npx playwright test tests/Heartfulness.org/uk --project=chromium --reporter=json > data/Heartfulness.org/uk/results.json
    python scripts/Heartfulness.org/build_hfn_uk_scenarios.py data/Heartfulness.org/uk/results.json[,rerun.json...] [data/Heartfulness.org/uk/crawl.json]
    (npm run report:hfn-uk does both steps with the default paths)

The scenario list comes from the uk suite itself (the 'scenario' annotations in the JSON report, or the spec files when no
report is given), so the workbook always matches the code. The uk site is a separate Wix site (not the heartfulness.org
WordPress layout), so its scenarios do not mirror in-en one to one; the in-en ID scheme (HFN-UK-XXX-nnn) is kept.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'uk', 'HFN_uk_Test_Scenarios.xlsx')
BASE = 'https://www.heartfulness.uk/'
SPEC_DIR = 'tests/Heartfulness.org/uk/'

# Re-use the in-en workbook styles and constants.
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; https://www.heartfulness.uk/ reachable; cookie banner accepted (Accept All)'

# --------------------------------------------------------------------------------------------
# uk defects (verified on the live site, 23-Nov-2026). (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
# --------------------------------------------------------------------------------------------
DEFECTS = [
    ('DEF-UK-HS-1', 'High', 'Group Sessions / Heartspots', BASE + 'heartspots',
     'Heartspots page is EMPTY: it embeds https://heartfulness.org/uk/heartspots/, which redirects back to https://www.heartfulness.uk/heartspots - the frame shows a copy of the uk site header and no trainer / centre search',
     '1. Open /heartspots (or EXPLORE > Group Sessions)\n2. Look for the trainer / centre search', 'Heartspots search (map, location field, trainers)', 'The page shows its own header inside a frame; no search', 'HFN-UK-HS-002'),
    ('DEF-UK-HDR-1', 'High', 'Header / Home / Footer / About', BASE + 'heartfulness-initiatives',
     '"Heartfulness Initiatives" (header INSIGHTS menu, footer, home "Check all", About "Explore all") links to https://heartfulness.org/uk/heartfulness-initiatives/ -> https://www.heartfulness.uk/heartfulness-initiatives - a 404 page',
     '1. Open the home page\n2. INSIGHTS > Heartfulness Initiatives (or footer / home "Check all")', 'Initiatives page opens', '404 "Page not found"', 'HFN-UK-HDR-010, HFN-UK-HOME-026, HFN-UK-FTR-024, HFN-UK-ABT-017'),
    ('DEF-UK-EVT-1', 'High', 'Events', BASE + 'events',
     'Events lists only PAST events: every card is dated between 25 August and 27 September 2026 (checked 23 November 2026) - the listing is not updated',
     '1. Open /events\n2. Read the event dates', 'Upcoming events (today or later)', 'All events are in the past', 'HFN-UK-EVT-003'),
    ('DEF-UK-ABT-1', 'Medium', 'About', BASE + 'about-heartfulness',
     'Who We Are: the Four Guides "Read More" links (Lalaji, Babuji, Chariji, Daaji) point to https://heartfulness.org/uk/<guide> -> https://www.heartfulness.uk/<guide> - all 404 pages',
     '1. Open /about-heartfulness\n2. Four Guides > Read More on each guide', 'Guide page opens', '404 "Page not found" for all four', 'HFN-UK-ABT-003'),
    ('DEF-UK-HOME-1', 'Medium', 'Home', BASE,
     'Home "What\'s new?" One Beautiful Thought links to https://heartfulness.org/uk/subscribe-to-one-beautiful-thought/ -> https://www.heartfulness.uk/subscribe-to-one-beautiful-thought - a 404 page',
     '1. Open the home page\n2. What\'s new? > One Beautiful Thought', 'Subscription page opens', '404 "Page not found"', 'HFN-UK-HOME-011'),
    ('DEF-UK-HOME-2', 'Medium', 'Home', BASE,
     'Home "What\'s new?" event links to https://heartfulness.org/uk/events/detail?eid=... -> https://www.heartfulness.uk/events/detail - a 404 page',
     '1. Open the home page\n2. What\'s new? > click an event', 'Event detail page opens', '404 "Page not found"', 'HFN-UK-HOME-012'),
    ('DEF-UK-PRC-1', 'Medium', 'Practices', BASE + 'heartfulness-practices',
     'Practices: Universal prayer "Read More" links to https://heartfulness.org/uk/universal-prayer/ -> https://www.heartfulness.uk/universal-prayer - a 404 page',
     '1. Open /heartfulness-practices\n2. Universal prayer > Read More', 'Universal Prayer page opens', '404 "Page not found"', 'HFN-UK-PRC-004'),
    ('DEF-UK-EVT-2', 'Medium', 'Events', BASE + 'events',
     'Events shows internal / draft entries to the public: "Heartfulness Internal Event Test" and several "Copy of Free Heartfulness Meditation in Amersham" cards',
     '1. Open /events\n2. Read the event titles', 'Only real, published events', 'Test and "Copy of ..." events listed', 'HFN-UK-EVT-004'),
    ('DEF-UK-DON-1', 'Medium', 'Donate', BASE + 'donate',
     'Donate page contains two embedded frames whose address is "https://undefined/" - broken embeds (empty space on the page)',
     '1. Open /donate\n2. Scroll the whole page / inspect the embedded frames', 'Every embed loads', 'Two frames point to https://undefined/', 'HFN-UK-DON-003'),
    ('DEF-UK-MC-1', 'Medium', 'Masterclass', BASE + 'masterclass',
     'Masterclass: the "View masterclass" buttons of Day 1, Day 2 and Day 3 all open the SAME YouTube video (watch?v=-bGeWAKKckc)',
     '1. Open /masterclass\n2. Click View masterclass for Day 1, 2 and 3', 'A different video for each day', 'Same video for all three days', 'HFN-UK-MC-002'),
    ('DEF-UK-HDR-2', 'Medium', 'Header', BASE,
     'INSIGHTS > "Designing Destiny" links to https://www.daaji.org/designing-destiny - a 404 page (heartfulness.org fixed the same link to https://heartfulness.org/books/designing-destiny, in-en DEF-015)',
     '1. Open the home page\n2. INSIGHTS > Designing Destiny', 'Designing Destiny book page', '404 on daaji.org', 'HFN-UK-HDR-030'),
    ('DEF-UK-FTR-1', 'Medium', 'Footer', BASE,
     'Footer "Real life experiences" links to https://heartfulness.org/uk/heartfulness-blogs/, which silently redirects to the uk HOME page instead of the experiences / blog page (the uk blog is /blog)',
     '1. Scroll to the footer\n2. Inspirations > Real life experiences', 'Experiences / blog page', 'Home page', 'HFN-UK-FTR-022'),
    ('DEF-UK-BLG-1', 'Medium', 'Blog', BASE + 'blog',
     'Blog posts link to old heartfulness.org pages that no longer exist (404): https://heartfulness.org/in/what-is-heartfulness/ (post "what-is-heartfulness") and https://heartfulness.org/en/faq/breathing-exercise/ (post "bridging-the-gap-with-yoga")',
     '1. Open /blog\n2. Open the posts "What is Heartfulness" and "Bridging the gap with yoga"\n3. Click the heartfulness.org links in the text', 'Linked pages open', '404 "Page not found"', 'HFN-UK-BLG-011'),
    ('DEF-UK-CWU-4', 'Medium', 'Connect With Us', BASE + 'connect-with-us',
     'Connect With Us: the email "@domain.com" (no name before the @) is accepted as valid - no email error and the field is not flagged',
     '1. Open /connect-with-us\n2. Email = @domain.com\n3. SUBMIT MESSAGE (other fields empty - nothing is sent)', '"Enter an email address like example@mysite.com."', 'No email error; field not flagged', 'HFN-UK-CWU-012'),
    ('DEF-UK-CWU-3', 'Medium', 'Connect With Us', BASE + 'connect-with-us',
     'Connect With Us: "I confirm I am over 18 years old" is not a required field (no required / aria-required, no * and no message on an empty submit) although the form collects personal data and offers trainer contact',
     '1. Open /connect-with-us\n2. Leave the over-18 box unticked\n3. SUBMIT MESSAGE', 'Over-18 confirmation required (*, message)', 'Not required', 'HFN-UK-CWU-020'),
    ('DEF-UK-FAQ-1', 'Medium', 'FAQ', BASE + 'faq',
     'FAQ links to https://heartfulness.org/en/learn-the-basics/ - a 404 page',
     '1. Open /faq\n2. Click the "learn the basics" link', 'Learn-the-basics page opens', '404 "Page not found"', 'HFN-UK-FAQ-003'),
    ('DEF-UK-SMK-1', 'Low', 'SEO / Page health', BASE,
     'Home page has no <meta name="description"> (search engines show a random text snippet) and its og:title is only "EXPERIENCE MEDITATION"',
     '1. Open the home page\n2. View the page source / inspect <head>', 'A meta description of the uk site', 'No meta description', 'HFN-UK-SMK-007'),
    ('DEF-UK-SMK-2', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa',
     'The 404 page is the bare Wix error page ("ERROR: PAGE NOT FOUND ... Go to Homepage") without the site header, menu or footer - the visitor loses all navigation',
     '1. Open any unknown uk URL', 'Branded 404 page with header and footer', 'Bare error page, only "Go to Homepage"', 'HFN-UK-SMK-003'),
    ('DEF-UK-CWU-1', 'Low', 'Connect With Us', BASE + 'connect-with-us',
     'Connect With Us: empty City and Postcode both show "Enter an address." - not a message naming the field (e.g. "Enter a city." / "Enter a postcode.")',
     '1. Open /connect-with-us\n2. SUBMIT MESSAGE with the form empty', '"Enter a city." / "Enter a postcode."', '"Enter an address." for both', 'HFN-UK-CWU-004'),
    ('DEF-UK-DON-2', 'Low', 'Donate', BASE + 'donate',
     'Donate: "Give as You Live" says "You can register and shop online or in-store through Give as You Live" but gives no link to Give as You Live / the Heartfulness UK cause page',
     '1. Open /donate\n2. Give as You Live section', 'A link to register', 'No link', 'HFN-UK-DON-005'),
    ('DEF-UK-CP-1', 'Low', 'Terms of Use', BASE + 'terms',
     'Terms of Use: the YouTube terms link is "https://www.youtube.com/t/terms." (full stop inside the address) - a 404 page',
     '1. Open /terms\n2. Click the YouTube terms link', 'YouTube Terms of Service', '404 (address ends with ".")', 'HFN-UK-LGL-004'),
    ('DEF-UK-EVT-3', 'Low', 'Events', BASE + 'events',
     'Events: the date-range dropdown placeholder reads "Select a size" (Wix template text) instead of e.g. "Select a range"',
     '1. Open /events\n2. Look at the date-range dropdown', '"Select a range"', '"Select a size"', 'HFN-UK-EVT-006'),
    ('DEF-UK-EVT-4', 'Low', 'Events', BASE + 'events',
     'Events: every date is shown with seconds ("25 August 2026 at 23:30:00")',
     '1. Open /events\n2. Read the event dates', '"25 August 2026 at 23:30"', 'Seconds shown', 'HFN-UK-EVT-005'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix).
EXTRA = {
    'DEF-UK-HS-1': ('Heartspots page empty (embeds itself)', 'P1', 'Broken page', 'Embed the Heartspots search (heartspots.heartfulness.org / the global Heartspots app), not heartfulness.org/uk/heartspots'),
    'DEF-UK-HDR-1': ('Heartfulness Initiatives link is a 404 (4 places)', 'P1', 'Broken link', 'Create /heartfulness-initiatives on the uk site or link to https://heartfulness.org/global/heartfulness-initiatives/'),
    'DEF-UK-EVT-1': ('Events page lists only past events', 'P1', 'Content / Data', 'Hide past events and publish the upcoming ones'),
    'DEF-UK-ABT-1': ('Four Guides "Read More" links are 404s', 'P2', 'Broken link', 'Create the guide pages or link to the heartfulness.org guide pages'),
    'DEF-UK-HOME-1': ('One Beautiful Thought subscribe link is a 404', 'P2', 'Broken link', 'Link to a working subscription page'),
    'DEF-UK-HOME-2': ('Home event links are 404s', 'P2', 'Broken link', 'Link the home events to their Eventbrite pages or the uk /events page'),
    'DEF-UK-PRC-1': ('Universal prayer "Read More" is a 404', 'P2', 'Broken link', 'Create /universal-prayer or link to the heartfulness.org page'),
    'DEF-UK-EVT-2': ('Test / draft events published', 'P2', 'Content', 'Unpublish "Internal Event Test" and the "Copy of ..." events'),
    'DEF-UK-DON-1': ('Donate page has two "https://undefined/" embeds', 'P2', 'Broken embed', 'Remove the two empty embeds or set their source'),
    'DEF-UK-MC-1': ('Masterclass: all three days open the same video', 'P2', 'Content / Media', 'Link Day 2 and Day 3 to their own videos'),
    'DEF-UK-HDR-2': ('Designing Destiny link is a 404', 'P2', 'Broken link', 'Use https://heartfulness.org/books/designing-destiny'),
    'DEF-UK-FTR-1': ('Footer "Real life experiences" lands on the home page', 'P2', 'Navigation', 'Link to the uk /blog (or the experiences page)'),
    'DEF-UK-BLG-1': ('Blog posts link to 404 heartfulness.org pages', 'P2', 'Broken link', 'Update the links to https://heartfulness.org/in-en/ equivalents (or remove them)'),
    'DEF-UK-CWU-4': ('Email "@domain.com" accepted', 'P2', 'Field validation', 'Require a name part before the @'),
    'DEF-UK-CWU-3': ('Over-18 confirmation not required', 'P2', 'Field validation', 'Make the over-18 checkbox required with a message'),
    'DEF-UK-FAQ-1': ('FAQ "learn the basics" link is a 404', 'P2', 'Broken link', 'Link to https://heartfulness.org/in-en/ learn-the-basics equivalent'),
    'DEF-UK-SMK-1': ('Home page has no meta description', 'P3', 'SEO', 'Set the SEO description (and a fuller og:title) in the Wix page settings'),
    'DEF-UK-SMK-2': ('404 page has no site header / footer', 'P3', 'Usability', 'Design a custom 404 page in Wix with the site header and footer'),
    'DEF-UK-CWU-1': ('City / Postcode error says "Enter an address."', 'P3', 'Validation message', 'Use "Enter a city." / "Enter a postcode."'),
    'DEF-UK-DON-2': ('Give as You Live has no link', 'P3', 'Content', 'Add the Give as You Live cause-page link'),
    'DEF-UK-CP-1': ('YouTube terms link ends with "."', 'P3', 'Broken link', 'Remove the trailing full stop from the link'),
    'DEF-UK-EVT-3': ('Date-range placeholder "Select a size"', 'P3', 'Content', 'Change the placeholder to "Select a range"'),
    'DEF-UK-EVT-4': ('Event dates shown with seconds', 'P3', 'Content / Format', 'Show times as HH:MM'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {}

MODULE_BY_SPEC = {
    '01_Header': 'Header', '02_Home': 'Home', '03_Footer': 'Footer', '05_About': 'About', '06_ConnectWithUs': 'Connect With Us',
    '09_Practices': 'Practices / Heartspots', '12_Events': 'Events', '13_Blogs': 'Blog', '14_ContentPages': 'Content pages',
    '15_SiteHealth_Links': 'Page health', '16_Mobile': 'Responsive',
}
URL_BY_SPEC = {
    '01_Header': BASE, '02_Home': BASE, '03_Footer': BASE, '05_About': BASE + 'about-heartfulness', '06_ConnectWithUs': BASE + 'connect-with-us',
    '09_Practices': BASE + 'heartfulness-practices', '12_Events': BASE + 'events', '13_Blogs': BASE + 'blog', '14_ContentPages': BASE,
    '15_SiteHealth_Links': BASE, '16_Mobile': BASE,
}
URL_BY_PREFIX = {'FAQ': 'faq', 'DON': 'donate', 'MC': 'masterclass', 'LGL': 'terms', 'HS': 'heartspots', 'PT': 'meditate-online'}
TYPE_BY_PREFIX = {'CWU': 'Field Validation', 'BRK': 'Link Check', 'SMK': 'Smoke', 'RSP': 'Responsive'}
P1 = ('HDR', 'SMK', 'CWU-001', 'CWU-003', 'EVT-001', 'EVT-002', 'DON-001', 'HOME-001')

# Manual cases (cannot be automated safely on production).
MANUAL = [
    ('HFN-UK-CWU-M01', 'Connect With Us', BASE + 'connect-with-us', 'Form submission', 'Submit the form with valid data and receive the confirmation',
     '1. Fill every required field with valid test data\n2. Tick an interest and the over-18 box\n3. SUBMIT MESSAGE', 'Test data agreed with the uk team',
     'Thank-you message shown; the uk team receives the enquiry', 'Functional', 'P1', 'Not automated: the suite never sends a real form to production'),
    ('HFN-UK-DON-M01', 'Content pages', BASE + 'donate', 'Donation (Zeffy)', 'Make a one-off and a monthly donation',
     '1. Open /donate\n2. Complete the Zeffy form (one-off, then monthly)', 'Test card / agreed amount', 'Payment accepted, receipt e-mailed', 'Functional', 'P1', 'Not automated: real payment'),
    ('HFN-UK-EVT-M01', 'Events', BASE + 'events', 'Eventbrite booking', 'Book a free event on Eventbrite',
     '1. Book Now on an upcoming event\n2. Register on Eventbrite', 'Test attendee', 'Booking confirmation e-mail', 'Functional', 'P2', 'Not automated: creates a real booking'),
]

# Connect With Us field rules (as observed on the live form).
VALIDATIONS = [
    ('Connect With Us', 'First name', 'Yes', 'Required', 'Empty', '"Enter a first name."', 'HFN-UK-CWU-003'),
    ('Connect With Us', 'Last name', 'Yes', 'Required', 'Empty', '"Enter a last name."', 'HFN-UK-CWU-003'),
    ('Connect With Us', 'Email', 'Yes', 'Required, valid e-mail format', 'Empty, plainaddress, abc@, @domain.com, abc@@domain.com, "abc def@domain.com"',
     '"Enter an email address." / "Enter an email address like example@mysite.com." (@domain.com accepted - DEF-UK-CWU-4)', 'HFN-UK-CWU-003, HFN-UK-CWU-010..016'),
    ('Connect With Us', 'Phone (+ country code)', 'Yes', 'Required, digits only; country picker (default United Kingdom +44)', 'Empty, "abc"',
     '"Enter a phone number." / "Enter a valid phone number."', 'HFN-UK-CWU-003, HFN-UK-CWU-017, HFN-UK-CWU-018'),
    ('Connect With Us', 'City', 'Yes', 'Required', 'Empty', '"Enter a city." expected - shows "Enter an address." (DEF-UK-CWU-1)', 'HFN-UK-CWU-004'),
    ('Connect With Us', 'Postcode', 'Yes', 'Required', 'Empty', '"Enter a postcode." expected - shows "Enter an address." (DEF-UK-CWU-1)', 'HFN-UK-CWU-004'),
    ('Connect With Us', 'Interest checkboxes (3)', 'No', 'Optional, tick / untick', '-', 'Can be ticked and unticked', 'HFN-UK-CWU-019'),
    ('Connect With Us', 'Message', 'No', 'Optional, multi-line', 'Two lines', 'Multi-line text kept', 'HFN-UK-CWU-021'),
    ('Connect With Us', 'I confirm I am over 18 years old', 'Should be Yes', 'Required (expected)', 'Unticked', 'Should be required - is optional (DEF-UK-CWU-3)', 'HFN-UK-CWU-020'),
]


def scenario_results(report_paths):
    """id -> {status, title, error, spec} from the 'scenario' annotations of one or more JSON reports (later wins)."""
    out = {}
    for path in [p for p in (report_paths or '').split(',') if p and os.path.exists(p)]:
        raw = open(path, encoding='utf-8', errors='replace').read()
        if '{' not in raw:
            continue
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
                            if not x['id'].startswith('HFN-UK-'):
                                continue
                            x['spec'] = os.path.basename(sp.get('file') or file)
                            out[x['title']] = x  # titles are unique (some IDs repeat per page, e.g. HFN-UK-SMK-001)
        for s in data.get('suites', []):
            walk(s)
    return out


def static_scenarios():
    """Scenario titles parsed from the spec files (used when no report is given, and to list scenarios a report misses)."""
    out = {}
    d = os.path.join(ROOT, SPEC_DIR)
    for f in sorted(os.listdir(d)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(d, f), encoding='utf-8').read()
        for m in re.finditer(r"test\(\s*[`'\"](HFN-UK-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*((?:\\.|[^`'\"\\])+)[`'\"]", src):
            title = m.group(2).replace("\\'", "'")
            out[f'{m.group(1)} | {title}'] = {'id': m.group(1), 'title': f'{m.group(1)} | {title}', 'status': '', 'error': '', 'spec': f}
        # table-driven scenarios: ['HFN-UK-HDR-010', 'Heartfulness Initiatives', ...]
        for m in re.finditer(r"\[\s*'(HFN-UK-[A-Z]+-\d+)'\s*,\s*'([^']+)'", src):
            if not any(k.startswith(m.group(1) + ' |') for k in out):
                out[f'{m.group(1)} | {m.group(2)}'] = {'id': m.group(1), 'title': f'{m.group(1)} | {m.group(2)}', 'status': '', 'error': '', 'spec': f}
    return out


def main():
    report = sys.argv[1] if len(sys.argv) > 1 else None
    crawl = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'data', 'Heartfulness.org', 'uk', 'crawl.json')
    scen = scenario_results(report)
    ran = bool(scen)
    if not scen:
        scen = static_scenarios()

    def order(x):
        return (x['spec'], [int(n) if n.isdigit() else n for n in re.split(r'(\d+)', x['id'])], x['title'])

    rows, defect_ids = [], set()
    for x in sorted(scen.values(), key=order):
        tc = x['id']
        spec = x['spec'].replace('.spec.js', '')
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-UK-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
        defect_ids.update(defs)
        module = MODULE_BY_SPEC.get(spec, spec)
        prefix = tc.split('-')[2]
        url = BASE + URL_BY_PREFIX[prefix] if prefix in URL_BY_PREFIX else URL_BY_SPEC.get(spec, BASE)
        m = re.match(r'/(\S*) ', title)
        if m and prefix in ('SMK', 'BRK', 'RSP'):
            url = BASE + m.group(1)
        typ = 'New Tab' if 'new tab' in title.lower() else TYPE_BY_PREFIX.get(prefix, 'Functional')
        pri = 'P1' if any(p in tc for p in P1) or defs and DEFECTS and any(d[0] in defs and d[1] == 'High' for d in DEFECTS) else 'P2'
        status = {'pass': 'Pass', 'known-defect': 'Known defect', 'skipped': 'Skipped', 'fail': 'Fail', 'defect-fixed': 'Fail', '': 'Not run'}.get(x.get('status', ''), 'Fail')
        steps = f'1. Open {url}\n2. {re.sub(r" \[DEF-UK-[A-Z]+-\d+\]", "", title)}'
        expected = re.sub(r' \[DEF-UK-[A-Z]+-\d+\]', '', title)
        remark = ', '.join(sorted(set(defs)))
        if status == 'Fail' and x.get('error'):
            remark = (remark + ' | ' if remark else '') + 'Last error: ' + x['error'][:200]
        rows.append([tc, module, url, module, title, PRE, steps, '-', expected, typ, pri, AK if defs else A, SPEC_DIR + x['spec'], status, remark])
    for r in MANUAL:
        rows.append([r[0], r[1], r[2], r[3], r[4], PRE, r[5], r[6], r[7], r[8], r[9], M, '', 'Not run', r[10]])

    wb = Workbook()
    ws = wb.active
    ws.title = 'Test Scenarios'
    headers = ['TC ID', 'Module', 'Page URL', 'Feature / Element', 'Scenario', 'Pre-conditions', 'Test Steps', 'Test Data', 'Expected Result',
               'Test Type', 'Priority', 'Automation Status', 'Automation Spec', 'Last Run', 'Defect / Remarks']
    EN.table(ws, headers, rows, [16, 16, 34, 20, 50, 22, 44, 18, 44, 13, 8, 18, 36, 12, 30])
    n = ws.max_row
    for col, opts in (('K', '"P1,P2,P3"'), ('L', f'"{A},{AK},{M}"'), ('N', '"Pass,Fail,Known defect,Skipped,Not run,Blocked"')):
        dv = DataValidation(type='list', formula1=opts, allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f'{col}2:{col}{n}')
    for val, color in (('Pass', 'C6EFCE'), ('Fail', 'FFC7CE'), ('Known defect', 'FFEB9C')):
        ws.conditional_formatting.add(f'N2:N{n}', FormulaRule(formula=[f'$N2="{val}"'], fill=PatternFill('solid', start_color=color)))
    ws.conditional_formatting.add(f'L2:L{n}', FormulaRule(formula=[f'$L2="{M}"'], fill=PatternFill('solid', start_color='DDEBF7')))

    wv = wb.create_sheet('Field Validations')
    EN.table(wv, ['Form', 'Field', 'Mandatory', 'Validation Rule', 'Negative / Boundary Inputs', 'Expected Message / Behaviour', 'Covered by TC'], VALIDATIONS, [20, 30, 12, 34, 44, 54, 30])

    wn = wb.create_sheet('New-Tab Links')
    EN.table(wn, ['TC ID', 'Module', 'Page URL', 'Scenario', 'Expected result'],
             [(r[0], r[1], r[2], r[4], r[8]) for r in rows if r[9] == 'New Tab'], [16, 18, 40, 56, 56])

    wd = wb.create_sheet('Defects')
    drows = list(DEFECTS)
    known = {d[0] for d in drows}
    for d in sorted(defect_ids - known):
        drows.append((d, 'Medium', '', '', 'See linked scenario title', '', '', '', ', '.join(r[0] for r in rows if d in (r[14] or ''))))
    EN.table(wd, ['ID', 'Severity', 'Area', 'URL', 'Summary', 'Steps to Reproduce', 'Expected', 'Actual', 'Linked TC'], drows, [16, 10, 18, 40, 60, 32, 26, 30, 24])
    sev = {'High': 'FFC7CE', 'Medium': 'FFEB9C', 'Low': 'DDEBF7'}
    for r in range(2, wd.max_row + 1):
        c = wd.cell(row=r, column=2)
        if c.value in sev:
            c.fill = PatternFill('solid', start_color=sev[c.value])

    wp = wb.create_sheet('Page Inventory')
    inv = []
    if crawl and os.path.exists(crawl):
        d = json.load(open(crawl, encoding='utf-8'))
        pages = d['pages'] if isinstance(d, dict) and 'pages' in d else d
        if isinstance(pages, dict):
            pages = [dict(v, url=v.get('url', k)) if isinstance(v, dict) else {'url': k, 'status': v} for k, v in pages.items()]
        for p in pages:
            if isinstance(p, str):
                inv.append((p, '', '', '', '', ''))
                continue
            inv.append((p.get('url'), p.get('status'), p.get('title', ''), ' / '.join((p.get('h1') or p.get('h2') or [])[:1])[:80], (p.get('forms') if isinstance(p.get('forms'), int) else len(p.get('forms') or [])), str(p.get('error') or '')[:80]))
    EN.table(wp, ['URL (crawled from https://www.heartfulness.uk/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness UK (www.heartfulness.uk) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE + ' (Wix site; heartfulness.org/uk/ forwards here)'),
        ('Prepared on', date.today().isoformat()),
        ('Last run', 'From the JSON report given to this script' if ran else 'No report given - "Last Run" shows Not run'),
        ('Scope', 'Header menus, home, footer, About, Connect With Us form (validations only), Practices / Personal Trainer / Heartspots, Events, Blog, FAQ, Donate, Masterclass, Terms, Privacy, Policies PDFs, page health, broken links, mobile (iPhone 13).'),
        ('Not automated', 'Real form submission, donations and Eventbrite bookings (listed as Manual) - the suite never sends data to production.'),
        ('New-tab rule', 'New tabs are outside the uk flow: validate the URL, close the tab, continue on the uk page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npm run test:hfn-uk   (report: npm run report:hfn-uk)'),
        ('Known defects', 'Scenarios tagged [DEF-UK-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
        sm.cell(row=i, column=6, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$N:$N,"Pass")')
        sm.cell(row=i, column=7, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$N:$N,"Known defect")')
        sm.cell(row=i, column=8, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$N:$N,"Fail")')
    last = r0 + len(modules)
    tot = last + 1
    sm.cell(row=tot, column=1, value='TOTAL').font = EN.BOLD
    for c in range(2, 9):
        col = get_column_letter(c)
        sm.cell(row=tot, column=c, value=f'=SUM({col}{r0 + 1}:{col}{last})').font = EN.BOLD
    for row in sm.iter_rows(min_row=r0 + 1, max_row=tot, max_col=8):
        for cell in row:
            cell.border = EN.BORDER
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-UK)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-UK-*\")")
    sm.column_dimensions['A'].width = 30
    for c in 'BCDEFGH':
        sm.column_dimensions[c].width = 14

    for w in wb.worksheets:
        w.sheet_view.zoomScale = 90
    from openpyxl.workbook.properties import CalcProperties
    wb.calculation = CalcProperties(fullCalcOnLoad=True)
    out = OUT
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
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
