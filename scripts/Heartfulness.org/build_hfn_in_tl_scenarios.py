"""
Builds HFN_in-tl_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/in-tl/ (Telugu).

Usage:
    npx playwright test tests/Heartfulness.org/in-tl --project=chromium --reporter=json > hfn-in-tl-results.json
    python scripts/Heartfulness.org/build_hfn_in_tl_scenarios.py hfn-in-tl-results.json[,rerun.json...] [in-tl-crawl.json]

The scenario list comes from the in-tl suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each in-tl scenario mirrors an in-en scenario (HFN-TL-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to in-tl. Sign-in is out of scope for in-tl.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'in-tl', 'HFN_in-tl_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/in-tl/'
SPEC_DIR = 'tests/Heartfulness.org/in-tl/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for in-tl)'

# Validation messages (in-en -> in-tl). Connect With Us keeps the English messages (DEF-TL-CWU-11); the Volunteer form is Telugu.
TL_MSG = {
    'This field is required': 'ఈ ఫీల్డ్ అవసరం',
    'Please enter a valid email id': 'దయచేసి సరైన ఈమెయిల్ నమోదు చేయండి',
}

# --------------------------------------------------------------------------------------------
# in-tl defects (verified on the live site, 20-Nov-2026). Filled from the in-tl suite's [DEF-TL-...] scenarios.
# (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
# --------------------------------------------------------------------------------------------
DEFECTS = [
    ('DEF-TL-CWU-10', 'High', 'Connect With Us', BASE + 'connect-with-us/', 'Clicking the "సాంకేతిక" (Technical) tab crashes the page: "Something went wrong! Cannot read properties of null (reading \'map\')" - the Country/Gender form cannot be reached at all on in-tl (works on in-tl / in-hi)',
     '1. Open /in-tl/connect-with-us/\n2. Click the "సాంకేతిక" tab', 'The second contact form is shown', 'Error screen "Something went wrong!"', 'HFN-TL-CWU-002..008, 010..018, 033, 034, HFN-TL-RSP-030'),
    ('DEF-TL-HDR-2', 'Medium', 'Header / Search', BASE, 'Site search finds nothing for common Telugu words: "ధ్యానం" (meditation) and "హార్ట్‌ఫుల్‌నెస్" return "Your search did not match any results" (the Hindi word "ध्यान" returns 20 results)',
     '1. Click "Type here to search"\n2. Search ధ్యానం', 'Results for Telugu content', 'No results', 'HFN-TL-HDR-018b'),
    ('DEF-TL-HOM-1', 'Low', 'Home', BASE, 'Home "stories" section heading is an empty <h2> (in-en shows "Heartfulness stories")',
     '1. Open /in-tl/\n2. Inspect the stories section heading', 'Telugu heading for the stories section', 'Empty <h2>', 'HFN-TL-HOME-001b'),
    ('DEF-TL-CWU-1', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'The default "జనరల్" (General) tab shows the Address/Comments form (the in-en Technical form) instead of the Country/Gender form',
     '1. Open /in-tl/connect-with-us/', 'General = Country/Gender/Message form', 'Address/Comments form', 'HFN-TL-CWU-001'),
    ('DEF-TL-CWU-2', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Address/Comments form has no consent checkbox and no Terms of Use / Privacy Policy links',
     '1. Open the Address/Comments form', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-TL-CWU-040, 051, 052'),
    ('DEF-TL-CWU-6', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected (same as in-en DEF-011)',
     '1. Enter Mary-Ann O\'Neil\n2. Submit', 'Accepted', '"Please enter a valid పేరు."', 'HFN-TL-CWU-046'),
    ('DEF-TL-CWU-7', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Phone accepts a 2-digit number without any validation error (same as in-en DEF-009)',
     '1. Enter 12 as phone\n2. Submit', 'Invalid phone error', 'Accepted', 'HFN-TL-CWU-047'),
    ('DEF-TL-CWU-11', 'Low', 'Connect With Us / Translation', BASE + 'connect-with-us/', 'Connect With Us validation messages are in English ("This field is required", "Please enter a valid email id", "Please enter a valid పేరు.") - the Volunteer and Masterclass forms show Telugu messages',
     '1. Submit the Connect With Us form empty', 'Telugu messages (e.g. "ఈ ఫీల్డ్ అవసరం")', 'English messages', 'HFN-TL-CWU-001c'),
    ('DEF-TL-VOL-1', 'Medium', 'Volunteer', BASE + 'volunteer/', 'Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en form has them)',
     '1. Open /in-tl/volunteer/', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-TL-VOL-001b, 004, 008, 009'),
    ('DEF-TL-MC-1', 'Low', 'Masterclass', BASE + 'masterclass/', 'Invalid-name message is garbled: "దయచేసి సరైన మీ పేరును నమోదు చేయండి నమోదు చేయండి." ("నమోదు చేయండి" repeated, same as in-en DEF-006)',
     '1. Enter 12@@ as name\n2. Submit', '"దయచేసి సరైన పేరు నమోదు చేయండి."', 'Garbled message', 'HFN-TL-MC-018'),
    ('DEF-TL-MC-3', 'Medium', 'Masterclass', BASE + 'masterclass/', 'The 3 Italian masterclass videos are unavailable on YouTube (4wpwPdNoYZk, 1VWxKzIEsI0, 203DiTc0VI8) - same as in-en DEF-017',
     '1. "మీ భాషను ఎంచుకోండి" > Italian (each day)', 'Video plays', '"This video is unavailable"', 'HFN-TL-MC-050'),
    ('DEF-TL-MC-7', 'Medium', 'Masterclass', BASE + 'masterclass/', 'Consent links "ఉపయోగ నిబంధనలు" (Terms of Use) and "గోప్యతా విధానం" (Privacy Policy) of both masterclass forms go to /in-tl/terms-of-use/ and /in-tl/privacy/ - both 404 (the in-tl pages are /in-tl/terms/ and /in-tl/privacy-policy/)',
     '1. Open /in-tl/masterclass/\n2. Click ఉపయోగ నిబంధనలు / గోప్యతా విధానం', 'Terms / Privacy pages open', '404 Page Not Found', 'HFN-TL-MC-020, 038'),
    ('DEF-TL-PRC-1', 'Medium', 'Practices', BASE + 'heartfulness-practices/', 'Universal prayer (విశ్వప్రార్థన) "ఆడియో వినండి" plays the Meditation recording (Heartfulness_Meditation_English_….mp3) instead of the prayer',
     '1. Open practices\n2. Universal prayer > ఆడియో వినండి', 'Prayer audio', 'Meditation audio', 'HFN-TL-PRC-007'),
    ('DEF-TL-PRC-3', 'Low', 'Practices / Translation', BASE + 'heartfulness-practices/', 'The 4 daily-practice "ఆడియో వినండి" buttons play the ENGLISH recordings (Heartfulness_<Practice>_English.mp3) - in-hi / in-tl play recordings in their own language',
     '1. Open practices\n2. Click ఆడియో వినండి on Relaxation', 'Telugu audio', 'English audio', 'HFN-TL-PRC-002b'),
    ('DEF-TL-HS-2', 'Medium', 'Heartspots / Translation', BASE + 'heartspots/', 'Heartspots page is untranslated except its heading: "Search Location", "SEARCH", "TRAINERS(n)", "MEDITATION CENTERS(n)", "SEND A MESSAGE" and the whole pop-up are English',
     '1. Open /in-tl/heartspots/', 'Telugu UI', 'English UI', 'HFN-TL-HS-001b'),
    ('DEF-TL-HS-1', 'Low', 'Heartspots', BASE + 'heartspots/', 'SEND A MESSAGE pop-up says "verification by Hearspots team" (typo for Heartspots, same as in-en DEF-020)',
     '1. Search a city\n2. SEND A MESSAGE', '"Heartspots team"', '"Hearspots team"', 'HFN-TL-HS-034'),
    ('DEF-TL-HS-3', 'Medium', 'Heartspots', BASE + 'heartspots/', 'SEND A MESSAGE pop-up: with the consent ticked, empty Name* / Email* give no error - SUBMIT silently does nothing (same as in-en DEF-019)',
     '1. Open the pop-up\n2. Tick consent\n3. SUBMIT with empty fields', 'Required errors', 'No error', 'HFN-TL-HS-025'),
    ('DEF-TL-EVT-1', 'High', 'Events', BASE + 'events/', 'Events page shows "కార్యక్రమాలు లేవు" (no events) for the default Active filter and for Archive - no events at all on in-tl, while in-en lists active and past events',
     '1. Open /in-tl/events/', 'Active events listed', 'No events', 'HFN-TL-EVT-001b, 007, 011'),
    ('DEF-TL-EVT-2', 'Low', 'Events', BASE + 'events/', 'Clear Filters leaves the Event Type dropdown blank instead of "All" (same as in-en DEF-016)',
     '1. Change filters\n2. Click "ఫిల్టర్లను క్లియర్ చేయండి"', 'Event Type = All', 'Blank', 'HFN-TL-EVT-009b'),
    ('DEF-TL-BLG-1', 'Medium', 'Blogs / SEO', BASE + 'heartfulness-blogs/', '6 of the 9 blog posts (ఉగాది శుభాకాంక్షలు, హోలీ, కాన్హా వైద్య కేంద్రము, ధరిత్రి…, బుద్ధుని వ్యవసాయం, బాబూజీ గురించి) have the <title> / og:title of the "యువతే భవిష్యత్తు" post: "Empowering Youth: The Future of Heartfulness"',
     '1. Open each blog post\n2. Check the browser tab title / og:title', 'Each post has its own title', 'Copied title', 'HFN-TL-BLG-016'),
    ('DEF-TL-OBT-1', 'Low', 'One Beautiful Thought', BASE + 'one-beautiful-thought-archive/', 'The archive opens with language "ఆంగ్లం" (English) and English thoughts - Telugu thoughts exist (తెలుగు in the filter) but are not the default (in-hi / in-tl open in their own language)',
     '1. Open /in-tl/one-beautiful-thought-archive/', 'Language = తెలుగు', 'Language = ఆంగ్లం', 'HFN-TL-OBT-001b'),
    ('DEF-TL-CP-1', 'Medium', 'Content pages / Legal', BASE + 'terms/', 'Terms of Use page is entirely in English (heading "Terms of Use" and all sections); Privacy and Refund policies are in Telugu',
     '1. Open /in-tl/terms/', 'Telugu content', 'English content', 'HFN-TL-LGL-004'),
    ('DEF-TL-INI-1', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'The in-tl Initiatives page never received the in-en redesign: no section navigation, offerings search, FAQ, card videos - only 13 legacy cards',
     '1. Open /in-tl/heartfulness-initiatives/\n2. Compare with in-en', 'Same features as in-en', 'Old 13-card layout', 'HFN-TL-INI-002'),
    ('DEF-TL-SMK-1', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /in-tl/ (same as in-en DEF-014)',
     '1. Open an unknown /in-tl/ URL\n2. Click Go Home', 'Returns to /in-tl/', 'Goes to /en/', 'HFN-TL-SMK-003'),
    ('DEF-TL-SMK-2', 'Low', 'Page health / SEO / Accessibility', BASE, 'Every /in-tl/ page declares <html lang="en"> although the content is Telugu',
     '1. Inspect <html lang>', 'lang="te"', 'lang="en"', 'HFN-TL-SMK-006'),
    ('DEF-TL-SMK-3', 'Low', 'Page health / SEO / Accessibility', BASE + 'jan-24/', 'Monthly Daaji-talk pages (jan-24, february-23, march-2023, july-23, august-23 - linked from every in-tl page) have no H1/H2 heading (only h3/h4, each shown twice) and an empty page title " | Heartfulness" (also april-23, june-23, september-2003; the slug "september-2003" looks like a typo for 2023)',
     '1. Open /in-tl/jan-24/\n2. Check the tab title and headings', 'A page title and an H1', 'Empty title, no H1/H2', 'HFN-TL-SMK-001 (monthly pages)'),
    ('DEF-TL-RSP-1', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name (same as in-en DEF-022)',
     '1. iPhone 13 viewport\n2. Inspect the header icon buttons', 'Buttons have an accessible name', 'No accessible name', 'HFN-TL-RSP-016'),
    ('DEF-TL-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "ఫిల్టర్లు" toggle has aria-label="SEARCH" (same as in-en DEF-023)',
     '1. iPhone 13 viewport\n2. Open events, inspect the ఫిల్టర్లు toggle', 'Accessible name ఫిల్టర్లు / FILTERS', 'Accessible name SEARCH', 'HFN-TL-RSP-036'),
    ('DEF-TL-HOM-2', 'Medium', 'Home / Heartfulness stories', BASE, 'Heartfulness stories: the Guy Shahar and Akshay Nagpal videos are uncompressed ~52 MB .mov files (Guy_Shaher_23cb98806a.mov, Akshay_623ed98f11.mov, served as binary/octet-stream) - very slow to start and keep buffering (Guy: 1.6 s played after 6 s; Akshay: 6.6 s in 20 s). The other 4 story videos are 3-13 MB MP4s and play smoothly. Fix: convert both to compressed MP4 (H.264) in the CMS.',
     '1. Open the home page\n2. Heartfulness stories: go to Guy Shahar (slide 5) / Akshay Nagpal (slide 6)\n3. Play the video', 'The video starts within a few seconds and plays smoothly', 'Long wait before it starts, then keeps buffering', 'HFN-TL-HOME-033 HFN-TL-HOME-034'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix).
EXTRA = {
    'DEF-TL-CWU-10': ('Connect With Us: Technical tab crashes the page', 'P1', 'Functional / Crash', 'Fix the null data (map over null) of the Technical tab component; show the Country/Gender form'),
    'DEF-TL-HDR-2': ('Site search finds nothing for Telugu words', 'P2', 'Search', 'Index the Telugu pages / magazine in the site search (Google CSE)'),
    'DEF-TL-HOM-1': ('Home stories section heading is empty', 'P3', 'Content', 'Add the Telugu heading to the stories section <h2>'),
    'DEF-TL-CWU-1': ('Connect With Us: General tab shows the Address/Comments form', 'P2', 'Functional', 'Show the Country/Gender form under జనరల్ as on in-en'),
    'DEF-TL-CWU-2': ('Connect With Us Address/Comments form missing consent + legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links'),
    'DEF-TL-CWU-6': ('Valid names with hyphen / apostrophe are rejected', 'P2', 'Field validation', 'Allow letters, spaces, hyphen and apostrophe'),
    'DEF-TL-CWU-7': ('Phone accepts 2-digit numbers', 'P2', 'Field validation', 'Validate phone length per country'),
    'DEF-TL-CWU-11': ('Connect With Us validation messages in English', 'P3', 'Translation', 'Translate the validation messages (as on the Volunteer form)'),
    'DEF-TL-VOL-1': ('Volunteer form missing consent checkbox and legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links'),
    'DEF-TL-MC-1': ('Masterclass invalid-name message garbled', 'P3', 'Content / Validation message', 'Use "దయచేసి సరైన పేరు నమోదు చేయండి."'),
    'DEF-TL-MC-3': ('Masterclass Italian videos unavailable', 'P2', 'Broken media', 'Re-publish the Italian videos or update the links'),
    'DEF-TL-MC-7': ('Masterclass consent links lead to 404 pages', 'P2', 'Broken link', 'Link to /in-tl/terms/ and /in-tl/privacy-policy/'),
    'DEF-TL-PRC-1': ('Universal prayer audio plays the meditation recording', 'P2', 'Content / Media', 'Point "ఆడియో వినండి" to the universal prayer recording'),
    'DEF-TL-PRC-3': ('Daily-practice audio is English on the Telugu site', 'P3', 'Translation / Media', 'Publish and link Telugu recordings of the 4 practices'),
    'DEF-TL-HS-2': ('Heartspots page untranslated', 'P2', 'Translation', 'Translate the search, tabs, cards and pop-up texts'),
    'DEF-TL-HS-1': ('Heartspots pop-up typo "Hearspots"', 'P3', 'Content', 'Change "Hearspots" to "Heartspots"'),
    'DEF-TL-HS-3': ('Heartspots pop-up: empty Name/Email give no error', 'P2', 'Field validation', 'Validate Name/Email before the consent / reCAPTCHA step'),
    'DEF-TL-EVT-1': ('Events page lists no events', 'P1', 'Functional', 'Query / tag events for the in-tl site so active events are listed'),
    'DEF-TL-EVT-2': ('Events "Clear Filters" leaves Event Type blank', 'P3', 'Functional', 'Reset Event Type to "All" on Clear Filters'),
    'DEF-TL-BLG-1': ('Blog posts reuse another post\'s page title', 'P2', 'SEO', 'Give each post its own <title> and og:title'),
    'DEF-TL-OBT-1': ('One Beautiful Thought archive defaults to English', 'P3', 'Localisation', 'Default the archive language to తెలుగు on in-tl'),
    'DEF-TL-CP-1': ('Telugu Terms of Use page is in English', 'P2', 'Content / Translation', 'Publish the Telugu Terms of Use'),
    'DEF-TL-INI-1': ('Initiatives page missing the in-en redesign', 'P2', 'Content parity', 'Port the redesigned Initiatives page to in-tl'),
    'DEF-TL-SMK-1': ('404 page "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-TL-SMK-2': ('All in-tl pages declare lang="en"', 'P3', 'SEO / Accessibility', 'Render <html lang="te"> on /in-tl/ pages'),
    'DEF-TL-SMK-3': ('Monthly Daaji-talk pages: no page title and no H1/H2', 'P3', 'SEO / Accessibility', 'Give each monthly page a title and an <h1>; remove the duplicated headings'),
    'DEF-TL-RSP-1': ('Mobile header icon buttons have no accessible name', 'P3', 'Accessibility', 'Add aria-label to the language and search icon buttons'),
    'DEF-TL-RSP-2': ('Mobile Events filter toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set the toggle aria-label to its visible text'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {}

# in-en scenarios intentionally NOT mirrored on in-tl: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-BHM-': 'No Bhandara Messages page on in-tl',
    'HFN-HDR-011': 'in-tl Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-013': 'in-tl Insights menu has no "Daaji\'s Messages"',
    'HFN-HDR-017': 'Sign-in out of scope for in-tl (HFN-TL-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'in-tl Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'in-tl Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'in-tl Insights menu has no Books submenu',
    'HFN-HDR-03': 'in-tl Insights menu has no Books submenu',
    'HFN-FTR-012': 'in-tl footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'in-tl footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'in-tl footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'in-tl footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'in-tl footer has no Subscriptions section / this link',
    'HFN-BLG-002': 'in-tl blog listing has 5 posts on one page - no pagination (coverage guard HFN-TL-BLG-030 flags it if pages appear)',
    'HFN-BLG-003': 'in-tl blog listing has 5 posts on one page - no pagination',
    'HFN-BLG-023': 'in-tl blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'in-tl blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/in-tl/celebrations/ does not exist (404) and is not linked from in-tl',
    'HFN-RET-002': '/in-tl/retreat/ does not exist; /in-tl/wellness-retreats/ has no AGENDA/FAQ accordions (registration "coming soon")',
    'HFN-RET-003': '/in-tl/retreat/ does not exist; /in-tl/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old in-tl Initiatives page (DEF-TL-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old in-tl Initiatives page (DEF-TL-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old in-tl Initiatives page (DEF-TL-INI-1)',
    'HFN-INI-5': 'No card videos on the old in-tl Initiatives page (DEF-TL-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for in-tl',
    'HFN-HOME-002': 'in-tl home has one static hero banner - no carousel dots',
    'HFN-HOME-003': 'in-tl hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'in-tl hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'in-tl hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'in-tl home has no Guinness World Record banner',
    'HFN-HOME-008': 'in-tl home has no WATCH NOW banner',
    'HFN-HOME-009b': '"नवीन काय आहे" panel has no tabs to switch (only the Thought entry)',
    'HFN-HOME-015': '"नवीन काय आहे" panel has no Articles / Events links',
    'HFN-HOME-016': '"नवीन काय आहे" panel has no Articles / Events links',
    'HFN-HOME-018': 'in-tl hero has no ‹ › arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on in-tl',
    'HFN-HOME-037': 'No "Popular in Past" tab on in-tl',
    'HFN-HOME-038': 'No "Popular in Past" tab on in-tl',
    'HFN-CWU-032': 'in-tl Connect With Us has no WhatsApp numbers block (only +91 78710 77888 as tel: link)',
    'HFN-PRC-':'Not on in-tl: 5th practice "Explore the art of letting go" absent; Personal Trainer (logged in) needs sign-in',
}


def to_tl(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/in-tl/').replace('in-en', 'in-tl')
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
                            if not x['id'].startswith('HFN-TL-'):  # reports may hold several locales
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
        for m in re.finditer(r"test\(\s*[`'\"](HFN-TL-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
            out[m.group(1)] = {'id': m.group(1), 'title': f'{m.group(1)} | {m.group(2)}', 'status': '', 'error': '', 'spec': f}
    return out


MODULE_BY_SPEC = {
    '01_Header': 'Header', '02_Home': 'Home', '03_Footer': 'Footer', '05_About': 'About', '06_ConnectWithUs': 'Connect With Us',
    '07_Volunteer': 'Volunteer', '08_Masterclass': 'Masterclass', '09_Practices': 'Practices', '10_Heartspots': 'Heartspots',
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
        en_id = tc.replace('HFN-TL-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-TL-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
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

    # Manual in-en scenarios are listed too (same cases apply to in-tl; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-TL-', 1), r[1], to_tl(r[2]), r[3], to_tl(r[4]), PRE, to_tl(r[6]), to_tl(r[7]), to_tl(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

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

    # ---- Field validations (same rules as in-en, Telugu messages)
    wv = wb.create_sheet('Field Validations')
    vals = [[to_tl(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-TL-', v[-1])] for v in EN.VALIDATIONS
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
                reason = 'Sign-in out of scope for in-tl'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'in-tl TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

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
    EN.table(wp, ['URL (crawled from https://heartfulness.org/in-tl/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness in-tl (Telugu) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /in-tl/ ({len(inv) or 31} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-TL-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to in-tl.'),
        ('New-tab rule', 'New tabs are outside the in-tl flow: validate the URL, close the tab, continue on the in-tl page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/in-tl --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-TL-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-TL)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-TL-*\")")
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
