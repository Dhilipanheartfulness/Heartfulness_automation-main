"""
Builds HFN_in-hi_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/in-hi/ (Hindi).

Usage:
    npx playwright test tests/Heartfulness.org/in-hi --project=chromium --reporter=json > hfn-in-hi-results.json
    python scripts/Heartfulness.org/build_hfn_in_hi_scenarios.py hfn-in-hi-results.json[,rerun.json...] [in-hi-crawl.json]

The scenario list comes from the in-hi suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each in-hi scenario mirrors an in-en scenario (HFN-HI-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to in-hi. Sign-in is out of scope for in-hi.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'in-hi', 'HFN_in-hi_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/in-hi/'
SPEC_DIR = 'tests/Heartfulness.org/in-hi/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for in-hi)'

# Hindi validation messages (in-en -> in-hi).
HI_MSG = {
    'This field is required': 'यह फ़ील्ड आवश्यक है',
    'Please enter a valid email id': 'कृपया एक मान्य ईमेल आईडी दर्ज करें',
}

# --------------------------------------------------------------------------------------------
# in-hi defects (verified on the live site). Filled from the in-hi suite's [DEF-HI-...] scenarios.
# (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
# --------------------------------------------------------------------------------------------
DEFECTS = [
    ('DEF-HI-HDR-1', 'Medium', 'Header / Language selector', BASE, 'Language selector option "HR" opens https://heartfulness.org/hr which is a 404 page ("Oops! That page can\'t be found"); /hr/ is also 404',
     '1. Open /in-hi/\n2. Click IN-HI language selector\n3. Choose HR', 'Croatian site opens', '404 page', 'HFN-HI-LANG-019'),
    ('DEF-HI-BLG-1', 'Medium', 'Blogs', BASE + 'getting-better-sleep/', 'Blog post "बेहतर नींद आना" has the wrong <title> and og:title: "भारत में वैलनेस रिट्रीट्स | Wellness Retreats in India" (copied from the Wellness Retreats page)',
     '1. Open /in-hi/getting-better-sleep/\n2. Check browser tab title / og:title', 'Title = post title "बेहतर नींद आना"', 'Title = Wellness Retreats page title', 'HFN-HI-BLG-016'),
    ('DEF-HI-CP-1', 'Medium', 'Content pages / Legal', BASE + 'terms/', 'Terms of Use page on the Hindi site is entirely in English (heading "Terms of Use" and all sections); Privacy and Refund policies are in Hindi',
     '1. Open /in-hi/terms/', 'Page content in Hindi like the other in-hi legal pages', 'English content', 'HFN-HI-LGL-004'),
    ('DEF-HI-SMK-1', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /in-hi/ (same as in-en DEF-014); the 404 page itself is English',
     '1. Open an unknown /in-hi/ URL\n2. Click Go Home', 'Returns to /in-hi/', 'Goes to /en/', 'HFN-HI-SMK-003'),
    ('DEF-HI-SMK-2', 'Low', 'Page health / SEO / Accessibility', BASE, 'Every /in-hi/ page declares <html lang="en"> although the content is Hindi (all 31 crawled pages) - wrong language for screen readers, search engines and hyphenation',
     '1. Open any /in-hi/ page\n2. Inspect <html lang>', 'lang="hi"', 'lang="en"', 'HFN-HI-SMK-006'),
    ('DEF-HI-SMK-3', 'Low', 'Page health / Accessibility', BASE + 'meditate-online/', 'Meditate Online page has no H1/H2 heading at all - the title "ऑनलाइन ध्यान करें" is plain text (the in-en page has proper headings)',
     '1. Open /in-hi/meditate-online/\n2. Inspect headings', 'Page title rendered as a heading', 'No h1/h2 on the page', 'HFN-HI-SMK-001 (meditate-online)'),
    ('DEF-HI-HS-1', 'Low', 'Heartspots', BASE + 'heartspots/', 'Send-a-message pop-up text typo: "आपका संदेश हियरस्पॉट्स टीम द्वारा सत्यापन के बाद भेजा जाएगा।" - "हियरस्पॉट्स" should be "हार्टस्पॉट्स" (Hindi counterpart of in-en DEF-020)',
     '1. Search a city\n2. Click "एक संदेश भेजो" on a card\n3. Read the note', '"हार्टस्पॉट्स टीम"', '"हियरस्पॉट्स टीम"', 'HFN-HI-HS-034'),
    ('DEF-HI-INI-1', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'The in-hi Initiatives page never received the in-en redesign: no section navigation, offerings search, FAQ, card videos, "Explore all offerings" / "Plan your visit" / "Send an enquiry" - only 13 old cards (in-en has 33 offerings)',
     '1. Open /in-hi/heartfulness-initiatives/\n2. Compare with /in-en/heartfulness-initiatives/', 'Same sections and features as in-en (translated)', 'Old 13-card layout', 'HFN-HI-INI-002'),
    ('DEF-HI-HOM-1', 'Low', 'Home', BASE, 'Home "stories" section heading is an empty <h2> (in-en shows "Heartfulness stories")',
     '1. Open /in-hi/\n2. Scroll to the stories cards\n3. Inspect the section heading', 'Hindi heading for the stories section', 'Empty <h2>', 'HFN-HI-HOME-001b'),
    ('DEF-HI-HOM-2', 'Medium', 'Home', BASE, 'Home FAQ question 2 is in Marathi, not Hindi: "ध्यान का आणि कोणी करावे?"',
     '1. Open /in-hi/\n2. Scroll to the FAQ', 'Question in Hindi (e.g. "ध्यान क्यों और किसे करना चाहिए?")', 'Marathi text', 'HFN-HI-HOME-026b'),
    ('DEF-HI-HOM-3', 'Medium', 'Home', BASE, 'Trainer card "वेरोनिक निकोलाई" shows Marathi text: "गरोदरपणातील योग", "5+ वर्षे योग शिक्षक", "1000+ विद्यार्थ्यांना मार्गदर्शन"',
     '1. Open /in-hi/\n2. Scroll to "Meet your trainers"', 'Card text in Hindi', 'Marathi text', 'HFN-HI-HOME-039b'),
    ('DEF-HI-EVT-1', 'High', 'Events', BASE + 'events/', 'Events page shows "कोई घटनाएँ नहीं" (no events) with the default Active filter: the page queries public-events with websites=heartfulness_in-hi which returns 0, while in-en (websites=heartfulness) returns 14 events',
     '1. Open /in-hi/events/', 'Active events listed (as on in-en)', 'No events shown', 'HFN-HI-EVT-001b'),
    ('DEF-HI-EVT-2', 'Low', 'Events', BASE + 'events/', 'Clear Filters leaves the Event Type dropdown blank instead of "All" (same as in-en DEF-016)',
     '1. Change filters\n2. Click "फिल्टर साफ़ करें"', 'Event Type = All', 'Event Type blank', 'HFN-HI-EVT-009b'),
    ('DEF-HI-CWU-1', 'High', 'Connect With Us', BASE + 'connect-with-us/', 'Tab contents are swapped: "सामान्य" (General, default) shows the Address/Comments form, "तकनीकी" (Technical) shows the Country/Gender/consent form - opposite of in-en',
     '1. Open /in-hi/connect-with-us/\n2. Compare the सामान्य / तकनीकी forms with in-en General / Technical', 'General = Country/Gender/Message form; Technical = Address/Comments form', 'Forms are swapped', 'HFN-HI-CWU-001, 002, 003'),
    ('DEF-HI-CWU-2', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Address/Comments form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en Technical form has them)',
     '1. Open the Address/Comments form', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-HI-CWU-040, 051, 052'),
    ('DEF-HI-CWU-3', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Country/Gender form has no optional Message field (in-en General has one)',
     '1. Open the Country/Gender form', 'Optional Message field', 'Missing', 'HFN-HI-CWU-011c'),
    ('DEF-HI-CWU-4', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Consent links point to /en/terms and /en/privacy-policy (redirect to /global/) instead of /in-hi/terms and /in-hi/privacy-policy',
     '1. Inspect consent links', '/in-hi/terms, /in-hi/privacy-policy', '/en/... -> /global/', 'HFN-HI-CWU-033'),
    ('DEF-HI-CWU-5', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'E-mail with consecutive dots in the domain ("abc@domain..com") is accepted (same as in-en DEF-010)',
     '1. Enter abc@domain..com in e-mail\n2. Blur', 'Invalid e-mail message', 'Accepted', 'HFN-HI-CWU-012b'),
    ('DEF-HI-CWU-6', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected (same as in-en DEF-011)',
     '1. Enter Mary-Ann / O\'Neil in name fields', 'Accepted', 'Invalid name message', 'HFN-HI-CWU-016, 046'),
    ('DEF-HI-CWU-7', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Phone accepts a 2-digit number (same as in-en DEF-009)',
     '1. Enter "12" in phone\n2. Blur', 'Invalid phone message', 'Accepted', 'HFN-HI-CWU-017, 047'),
    ('DEF-HI-VOL-1', 'Medium', 'Volunteer', BASE + 'volunteer/', 'Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en form has them)',
     '1. Open /in-hi/volunteer/', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-HI-VOL-001b, 004, 008, 009'),
    ('DEF-HI-MC-1', 'Low', 'Masterclass', BASE + 'masterclass/', 'Invalid-name message is garbled: "कृपया एक मान्य अपना नाम दर्ज करें दर्ज करें।" (placeholder injected, "दर्ज करें" repeated; same as in-en DEF-006)',
     '1. Enter 12345 as name\n2. Blur', '"कृपया एक मान्य नाम दर्ज करें।"', 'Garbled message', 'HFN-HI-MC-018'),
    ('DEF-HI-MC-2', 'Medium', 'Masterclass', BASE + 'masterclass/', 'Contact section: "कृपया मीडिया विज्ञप्ति पढ़ें" is plain text - the press-release PDF link (in-en "read") is missing; no .pdf link on the page',
     '1. Scroll to संपर्क सूचना', 'Link to the press-release PDF', 'Plain text, no link', 'HFN-HI-MC-044'),
    ('DEF-HI-MC-3', 'Medium', 'Masterclass', BASE + 'masterclass/', 'The 3 Italian masterclass videos are unavailable on YouTube (oEmbed 404: 4wpwPdNoYZk, 1VWxKzIEsI0, 203DiTc0VI8) - same as in-en DEF-017',
     '1. Open the Italian language list\n2. Open Day 1-3', 'Videos play', 'Video unavailable', 'HFN-HI-MC-050'),
    ('DEF-HI-RSP-1', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - screen readers announce just "button" (same as in-en DEF-022)',
     '1. iPhone 13 viewport\n2. Inspect the header icon buttons', 'Buttons have an accessible name', 'No accessible name', 'HFN-HI-RSP-016'),
    ('DEF-HI-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "फिल्टर" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)',
     '1. iPhone 13 viewport\n2. Open events, inspect the फिल्टर toggle', 'Accessible name फिल्टर / FILTERS', 'Accessible name SEARCH', 'HFN-HI-RSP-036'),
    ('DEF-HI-RSP-3', 'High', 'Responsive / Masterclass', BASE + 'masterclass/', 'Masterclass on mobile: the schedule section is empty - the 3-day schedule with the language video lists is desktop-only and has no mobile version, so phone users cannot open any masterclass video (in-en / in-mr show it on mobile)',
     '1. iPhone 13 viewport\n2. Open /in-hi/masterclass/\n3. Scroll to the schedule', 'Schedule with the language video lists', 'Empty section', 'HFN-HI-RSP-037'),
    ('DEF-HI-HOM-4', 'Medium', 'Home / Heartfulness stories', BASE, 'Heartfulness stories: the Guy Shahar and Akshay Nagpal videos are uncompressed ~52 MB .mov files (Guy_Shaher_23cb98806a.mov, Akshay_623ed98f11.mov, served as binary/octet-stream) - very slow to start and keep buffering (Guy: 1.6 s played after 6 s; Akshay: 6.6 s in 20 s). The other 4 story videos are 3-13 MB MP4s and play smoothly. Fix: convert both to compressed MP4 (H.264) in the CMS.',
     '1. Open the home page\n2. Heartfulness stories: go to Guy Shahar (slide 5) / Akshay Nagpal (slide 6)\n3. Play the video', 'The video starts within a few seconds and plays smoothly', 'Long wait before it starts, then keeps buffering', 'HFN-HI-HOME-033 HFN-HI-HOME-034'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix). Used by build_hfn_in_hi_issue_log.py.
EXTRA = {
    'DEF-HI-RSP-3': ('Masterclass schedule and language videos missing on mobile', 'P1', 'Responsive', 'Add the mobile version of the schedule (as on in-en / in-mr)'),
    'DEF-HI-RSP-1': ('Mobile header icon buttons have no accessible name', 'P3', 'Accessibility', 'Add aria-label to the language and search icon buttons'),
    'DEF-HI-RSP-2': ('Mobile Events filter toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set the toggle aria-label to its visible text'),
    'DEF-HI-HDR-1': ('Language selector "HR" option opens a 404 page', 'P2', 'Broken link', 'Point HR to the live Croatian site or remove the option until it exists (also check the in-en selector)'),
    'DEF-HI-BLG-1': ('Blog post "बेहतर नींद आना" shows the Wellness Retreats page title', 'P2', 'Content / SEO', 'Set <title> and og:title of /in-hi/getting-better-sleep/ to the post title'),
    'DEF-HI-CP-1': ('Hindi Terms of Use page is in English', 'P2', 'Content / Translation', 'Publish the Hindi translation of Terms of Use on /in-hi/terms/'),
    'DEF-HI-SMK-1': ('404 page "Go Home" goes to /en/ instead of /in-hi/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware (link and text)'),
    'DEF-HI-SMK-2': ('All in-hi pages declare lang="en"', 'P3', 'SEO / Accessibility', 'Render <html lang="hi"> on /in-hi/ pages'),
    'DEF-HI-SMK-3': ('Meditate Online page has no heading', 'P3', 'Accessibility', 'Render the page title "ऑनलाइन ध्यान करें" as an <h1>'),
    'DEF-HI-HS-1': ('Heartspots pop-up typo "हियरस्पॉट्स"', 'P3', 'Content', 'Change "हियरस्पॉट्स" to "हार्टस्पॉट्स" in the send-a-message note'),
    'DEF-HI-HOM-1': ('Home stories section heading is empty', 'P3', 'Content', 'Add the Hindi heading text to the stories section <h2>'),
    'DEF-HI-HOM-2': ('Home FAQ question shown in Marathi', 'P2', 'Content / Translation', 'Replace the Marathi FAQ question with the Hindi translation'),
    'DEF-HI-HOM-3': ('Home trainer card shown in Marathi', 'P2', 'Content / Translation', 'Translate the वेरोनिक निकोलाई card texts to Hindi'),
    'DEF-HI-EVT-1': ('Events page lists no events (wrong website filter heartfulness_in-hi)', 'P1', 'Functional', 'Query public-events with the same website key as in-en (or tag events for heartfulness_in-hi)'),
    'DEF-HI-EVT-2': ('Events "Clear Filters" leaves Event Type blank', 'P3', 'Functional', 'Reset Event Type select value to "All" on Clear Filters'),
    'DEF-HI-CWU-1': ('Connect With Us: General / Technical tab contents swapped', 'P1', 'Functional', 'Swap the forms so सामान्य = General enquiry and तकनीकी = Technical, as on in-en'),
    'DEF-HI-CWU-2': ('Connect With Us Address/Comments form missing consent + legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links'),
    'DEF-HI-CWU-3': ('Connect With Us Country/Gender form missing Message field', 'P3', 'Functional', 'Add the optional Message field'),
    'DEF-HI-CWU-4': ('Consent links leave the in-hi locale (/en/ -> /global/)', 'P3', 'Navigation / Locale', 'Use /in-hi/terms and /in-hi/privacy-policy'),
    'DEF-HI-CWU-5': ('E-mail validation accepts consecutive dots in domain', 'P3', 'Field validation', 'Tighten e-mail regex (reject "..")'),
    'DEF-HI-CWU-6': ('Valid names with hyphen / apostrophe are rejected', 'P2', 'Field validation', "Allow letters, spaces, hyphen and apostrophe"),
    'DEF-HI-CWU-7': ('Phone accepts 2-digit numbers', 'P2', 'Field validation', 'Validate phone length per country (libphonenumber)'),
    'DEF-HI-VOL-1': ('Volunteer form missing consent checkbox and legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links (as on in-en)'),
    'DEF-HI-MC-1': ('Masterclass invalid-name message garbled', 'P3', 'Content / Validation message', 'Use "कृपया एक मान्य नाम दर्ज करें।"'),
    'DEF-HI-MC-2': ('Masterclass press-release link missing', 'P2', 'Content parity', 'Link "मीडिया विज्ञप्ति" to the press-release PDF as on in-en'),
    'DEF-HI-MC-3': ('Masterclass Italian videos unavailable', 'P2', 'Broken media', 'Re-publish the Italian videos or update the links'),
    'DEF-HI-INI-1': ('Initiatives page missing the in-en redesign (sections, search, FAQ, videos)', 'P2', 'Content parity', 'Port the redesigned Initiatives page (33 offerings, search, FAQ, videos, enquiry links) to in-hi'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {
    'DEF-HI-HDR-1': ('2026-11-20', 'Pass', 'https://heartfulness.org/hr now serves the Croatian site (DOŽIVITE MEDITACIJU); HFN-HI-LANG-019 passes'),
}

# in-en scenarios intentionally NOT mirrored on in-hi: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-HDR-011': 'in-hi Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-013': 'in-hi Insights menu has no "Daaji\'s Messages"',
    'HFN-HDR-017': 'Sign-in out of scope for in-hi (HFN-HI-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'in-hi Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'in-hi Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'in-hi Insights menu has no Books submenu',
    'HFN-HDR-03': 'in-hi Insights menu has no Books submenu',
    'HFN-FTR-012': 'in-hi footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'in-hi footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'in-hi footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'in-hi footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'in-hi footer has no Subscriptions section / this link',
    'HFN-BLG-002': 'in-hi blog listing has 5 posts on one page - no pagination (coverage guard HFN-HI-BLG-030 flags it if pages appear)',
    'HFN-BLG-003': 'in-hi blog listing has 5 posts on one page - no pagination',
    'HFN-BLG-023': 'in-hi blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'in-hi blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/in-hi/celebrations/ does not exist (404) and is not linked from in-hi',
    'HFN-RET-002': '/in-hi/retreat/ does not exist; /in-hi/wellness-retreats/ has no AGENDA/FAQ accordions (registration "coming soon")',
    'HFN-RET-003': '/in-hi/retreat/ does not exist; /in-hi/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old in-hi Initiatives page (DEF-HI-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old in-hi Initiatives page (DEF-HI-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old in-hi Initiatives page (DEF-HI-INI-1)',
    'HFN-INI-5': 'No card videos on the old in-hi Initiatives page (DEF-HI-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for in-hi',
    'HFN-HOME-002': 'in-hi home has one static hero banner - no carousel dots',
    'HFN-HOME-003': 'in-hi hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'in-hi hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'in-hi hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'in-hi home has no Guinness World Record banner',
    'HFN-HOME-008': 'in-hi home has no WATCH NOW banner',
    'HFN-HOME-009b': '"नया क्या है?" panel has no tabs to switch (only the Thought entry)',
    'HFN-HOME-015': '"नया क्या है?" panel has no Articles / Events links',
    'HFN-HOME-016': '"नया क्या है?" panel has no Articles / Events links',
    'HFN-HOME-018': 'in-hi hero has no ‹ › arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on in-hi',
    'HFN-HOME-037': 'No "Popular in Past" tab on in-hi',
    'HFN-HOME-038': 'No "Popular in Past" tab on in-hi',
    'HFN-CWU-032': 'in-hi Connect With Us has no WhatsApp numbers block (only +91 78710 77888 as tel: link)',
    'HFN-PRC-':'Not on in-hi: 5th practice "Explore the art of letting go" absent; Personal Trainer (logged in) needs sign-in',
}


def to_hi(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/in-hi/').replace('in-en', 'in-hi')
    for en, hi in HI_MSG.items():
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
                            if not x['id'].startswith('HFN-HI-'):  # reports may hold several locales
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
        for m in re.finditer(r"test\(\s*[`'\"](HFN-HI-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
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
        en_id = tc.replace('HFN-HI-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-HI-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
        defect_ids.update(defs)
        module = MODULE_BY_SPEC.get(x['spec'].replace('.spec.js', ''), en[1] if en else '')
        status = {'pass': 'Pass', 'known-defect': 'Known defect', 'skipped': 'Skipped', 'fail': 'Fail', 'defect-fixed': 'Fail', '': ''}.get(x.get('status', ''), 'Fail')
        auto = AK if defs else A
        if en:
            url = to_hi(en[2])
            feature, steps, data, expected, typ, pri = en[3], to_hi(en[6]), to_hi(en[7]), to_hi(en[8]), en[9], en[10]
            mirror = en_id
        else:
            url, feature, steps, data, expected, typ, pri, mirror = BASE, module, '1. ' + title, '-', title, 'Functional', 'P2', ''
        remark = ', '.join(sorted(set(defs)))
        if status == 'Fail' and x.get('error'):
            remark = (remark + ' | ' if remark else '') + 'Last error: ' + x['error'][:200]
        rows.append([tc, module, url, feature, title, PRE, steps, data, expected, typ, pri, auto, SPEC_DIR + x['spec'], mirror, status, remark])

    # Manual in-en scenarios are listed too (same cases apply to in-hi; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-HI-', 1), r[1], to_hi(r[2]), r[3], to_hi(r[4]), PRE, to_hi(r[6]), to_hi(r[7]), to_hi(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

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

    # ---- Field validations (same rules as in-en, Hindi messages)
    wv = wb.create_sheet('Field Validations')
    vals = [[to_hi(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-HI-', v[-1])] for v in EN.VALIDATIONS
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
    hi_by_en = {r[13]: r[0] for r in rows if r[13]}
    cmp_rows = []
    for r in EN.S:
        if r[0] in hi_by_en:
            cmp_rows.append((r[0], r[1], r[4], hi_by_en[r[0]], 'Mirrored'))
        else:
            reason = OMITTED.get(r[0]) or next((v for k, v in OMITTED.items() if r[0].startswith(k)), '')
            if not reason and (r[1] == 'Sign In' or r[0].startswith('HFN-AUTH')):
                reason = 'Sign-in out of scope for in-hi'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'in-hi TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

    # ---- Page inventory
    wp = wb.create_sheet('Page Inventory')
    inv = []
    if crawl and os.path.exists(crawl):
        d = json.load(open(crawl, encoding='utf-8'))
        for p in d['pages']:
            if 'error' in p:
                inv.append((p['url'], 'ERR', '', '', 0, p['error'][:80]))
                continue
            inv.append((p['url'], p.get('status'), p.get('title', ''), ' / '.join(p.get('h1') or p.get('h2', [])[:1])[:80], len(p.get('forms', [])), ''))
    EN.table(wp, ['URL (crawled from https://heartfulness.org/in-hi/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness in-hi (Hindi) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /in-hi/ ({len(inv) or 31} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-HI-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to in-hi.'),
        ('New-tab rule', 'New tabs are outside the in-hi flow: validate the URL, close the tab, continue on the in-hi page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/in-hi --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-HI-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-HI)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-HI-*\")")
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
