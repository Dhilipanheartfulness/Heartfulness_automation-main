"""
Builds HFN_si_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/si/ (Sloveniaese).

Usage:
    npx playwright test tests/Heartfulness.org/si --project=chromium --reporter=json > hfn-si-results.json
    python scripts/Heartfulness.org/build_hfn_in_tl_scenarios.py hfn-si-results.json[,rerun.json...] [si-crawl.json]

The scenario list comes from the si suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each si scenario mirrors an in-en scenario (HFN-SI-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to si. Sign-in is out of scope for si.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'si', 'HFN_si_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/si/'
SPEC_DIR = 'tests/Heartfulness.org/si/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for si)'

# Validation messages (in-en -> si).
TL_MSG = {
    'This field is required': 'To polje je obvezno',
    'Please enter a valid email id': 'Vnesite veljaven e-poštni naslov',
}

# si defects (verified on the live site, 24-Nov-2026). Filled from the si suite's [DEF-SI-...] scenarios.
# (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
DEFECTS = [
    ('DEF-SI-MC-4', 'High', 'Masterclass', BASE + 'masterclass/', 'Masterclass language list is shifted: "Romunščina Ruščina" (Romanian + Russian) is ONE entry, so from "Francoščina" to "Kitajščina" every entry plays the PREVIOUS language’s video (Francoščina -> Russian, Nemščina -> French, ..., Kitajščina -> Malayalam, Portugalščina -> Chinese) and "(Brazilija)" is a separate entry; Hindi is labelled "Hindu" (should be "Hindijščina")',
     '1. Open /si/masterclass/\n2. Run HFN-SI-MC-006 (or check by hand as described)', 'Correct behaviour (see summary)', 'Masterclass language list shifted - languages play the wrong video', 'HFN-SI-MC-006'),
    ('DEF-SI-BRK-1', 'Medium', 'Home / Masterclass', BASE + '', 'Links whose URL was machine-translated into Slovenian go to 404 pages: home links "Povezave", "Podoba", "Podobe" (-> /si/Povezave/, /si/Podoba/, /si/Podobe/) and masterclass links "Obvladati - Biti", "Heartfulness Way" (-> /si/masterclass/Obvladati - Biti/, /si/masterclass/Heartfulness Way/)',
     '1. Open /si/\n2. Run HFN-SI-BRK-002 (or check by hand as described)', 'Correct behaviour (see summary)', 'Machine-translated link URLs go to 404', 'HFN-SI-BRK-002'),
    ('DEF-SI-CP-1', 'Medium', 'Legal', BASE + 'terms/', '/si/terms/ (footer "Pogoji") is not translated: heading "Terms of Use" and all 20 sections are in English, while /si/privacy-policy/ is in Slovenian',
     '1. Open /si/terms/\n2. Run HFN-SI-LGL-004 (or check by hand as described)', 'Correct behaviour (see summary)', 'Terms of Use page not translated', 'HFN-SI-LGL-004'),
    ('DEF-SI-CWU-1', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'The si contact form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en asks for consent before sending personal data)',
     '1. Open /si/connect-with-us/\n2. Run HFN-SI-CWU-004 (or check by hand as described)', 'Correct behaviour (see summary)', 'Contact form has no consent / Terms / Privacy links', 'HFN-SI-CWU-004'),
    ('DEF-SI-CWU-3', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected with "Vnesite veljavno Ime." (same as in-en DEF-011)',
     '1. Open /si/connect-with-us/\n2. Run HFN-SI-CWU-020 (or check by hand as described)', 'Correct behaviour (see summary)', 'Names with hyphen / apostrophe rejected', 'HFN-SI-CWU-020'),
    ('DEF-SI-EVT-1', 'Medium', 'Events', BASE + 'events/', 'si Events page lists no events at all ("Ni dogodkov") - neither Active nor Archive: it queries websites=heartfulness_si (0 results) while in-en lists its active events',
     '1. Open /si/events/\n2. Run HFN-SI-EVT-001b (or check by hand as described)', 'Correct behaviour (see summary)', 'Events page lists no events at all (Active and Archive)', 'HFN-SI-EVT-001b'),
    ('DEF-SI-HDR-1', 'Medium', 'Header / Donate', BASE + '', 'Donacije (Donate) links to donations.heartfulness.org, which lands on the Indian English contributions portal contributions.heartfulness.org/in-en - Slovenian visitors get the India donation page',
     '1. Open /si/\n2. Run HFN-SI-HDR-015 (or check by hand as described)', 'Correct behaviour (see summary)', 'Donate sends Slovenian visitors to the India in-en portal', 'HFN-SI-HDR-015'),
    ('DEF-SI-HS-3', 'Medium', 'Heartspots', BASE + 'heartspots/', 'Heartspots result tab reads "TRENAŽERJI(n)" - in Slovenian "trenažer" is a fitness / training machine; trainers (people) are "Trenerji" as in the menu "Osebni Trenerji" and the footer "Trenerji"',
     '1. Open /si/heartspots/\n2. Run HFN-SI-HS-001c (or check by hand as described)', 'Correct behaviour (see summary)', 'Trainers tab mistranslated as "TRENAŽERJI" (fitness machines)', 'HFN-SI-HS-001c'),
    ('DEF-SI-MC-3', 'Medium', 'Masterclass', BASE + 'masterclass/', 'The Italian masterclass videos of all 3 days (listed under "Malajalamščina" on si, DEF-SI-MC-4) are unavailable on YouTube (removed / private): youtu.be/4wpwPdNoYZk, youtu.be/1VWxKzIEsI0, youtu.be/203DiTc0VI8 (same as in-en DEF-017)',
     '1. Open /si/masterclass/\n2. Run HFN-SI-MC-050 (or check by hand as described)', 'Correct behaviour (see summary)', 'Italian masterclass videos unavailable on YouTube', 'HFN-SI-MC-050'),
    ('DEF-SI-RSP-3', 'Medium', 'Responsive', BASE + 'kaushalam/', 'Kaushalam on a phone: the testimonials section "Odzivi udeležencev" is ~1200 px wide - its heading and the testimonial texts run off both sides of the screen (in-en Kaushalam fits)',
     '1. Open /si/kaushalam/\n2. Run the linked scenario (or check by hand as described)', 'Correct behaviour (see summary)', 'Kaushalam testimonials overflow the phone screen', ''),
    ('DEF-SI-SMK-2', 'Medium', 'Page health / Accessibility', BASE + '', 'Every /si/ page declares <html lang="en"> although the content is Slovenian (wrong language for search engines and screen readers, which read Slovenian with an English voice)',
     '1. Open /si/\n2. Run HFN-SI-SMK-006 (or check by hand as described)', 'Correct behaviour (see summary)', 'html lang="en" on Slovenian pages', 'HFN-SI-SMK-006'),
    ('DEF-SI-VOL-2', 'Medium', 'Volunteer', BASE + 'volunteer/', 'The si Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy link (in-en asks for consent before sending personal data)',
     '1. Open /si/volunteer/\n2. Run HFN-SI-VOL-001b (or check by hand as described)', 'Correct behaviour (see summary)', 'Volunteer form has no consent / Terms / Privacy links', 'HFN-SI-VOL-001b'),
    ('DEF-SI-ABT-1', 'Low', 'About', BASE + 'kamlesh-d-patel/', 'The Daaji guide page /si/kamlesh-d-patel/ has the browser title "kamlesh-d-patel | Heartfulness" (its URL slug) - the other guides show e.g. "Lalaji (1873 - 1931)"',
     '1. Open /si/kamlesh-d-patel/\n2. Run HFN-SI-ABT-017 (or check by hand as described)', 'Correct behaviour (see summary)', 'Daaji page title is its URL slug', 'HFN-SI-ABT-017'),
    ('DEF-SI-BHM-1', 'Low', 'Bhandara Messages', BASE + 'bhandara-messages/', 'Bhandara Messages page heading reads "Sporočila on Bhandarah" - half English ("on"); the menu says "Sporočila Ob Bhandarah"',
     '1. Open /si/bhandara-messages/\n2. Run HFN-SI-BHM-001b (or check by hand as described)', 'Correct behaviour (see summary)', 'Bhandara page heading half English ("on")', 'HFN-SI-BHM-001b'),
    ('DEF-SI-BLG-1', 'Low', 'Blogs', BASE + 'heartfulness-blogs/', 'si blog posts "Heartfulness sugestije" (/si/heartful-suggestions/: "Izkusite meditacijo | Heartfulness") and "Postanite celota" (/si/becoming-whole/: "Doživite meditacijo | Heartfulness") have a generic "experience meditation" <title> instead of their own title - shared links / search results do not show the post',
     '1. Open /si/heartfulness-blogs/\n2. Run HFN-SI-BLG-018 (or check by hand as described)', 'Correct behaviour (see summary)', 'Blog posts with a generic page title', 'HFN-SI-BLG-018'),
    ('DEF-SI-CWU-2', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)',
     '1. Open /si/connect-with-us/\n2. Run HFN-SI-CWU-016 (or check by hand as described)', 'Correct behaviour (see summary)', 'Email "abc@domain..com" accepted', 'HFN-SI-CWU-016'),
    ('DEF-SI-CWU-4', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Phone (Telefonska številka) accepts a 2-digit number without any validation error (same as in-en DEF-009)',
     '1. Open /si/connect-with-us/\n2. Run HFN-SI-CWU-021 (or check by hand as described)', 'Correct behaviour (see summary)', '2-digit phone accepted', 'HFN-SI-CWU-021'),
    ('DEF-SI-CWU-5', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Postcode (Poštna številka) accepts any text (e.g. "abc") - there is no format check (a Slovenian postcode is 4 digits, e.g. 1000)',
     '1. Open /si/connect-with-us/\n2. Run HFN-SI-CWU-023 (or check by hand as described)', 'Correct behaviour (see summary)', 'Postcode accepts any text', 'HFN-SI-CWU-023'),
    ('DEF-SI-EVT-2', 'Low', 'Events', BASE + 'events/', 'After Clear Filters the Event Type (Kategorija dogodka) dropdown is blank instead of showing "All" (same as in-en DEF-016)',
     '1. Open /si/events/\n2. Run HFN-SI-EVT-009b (or check by hand as described)', 'Correct behaviour (see summary)', 'Clear filters leaves event type blank', 'HFN-SI-EVT-009b'),
    ('DEF-SI-HDR-2', 'Low', 'Header / Search', BASE + '', 'Site search returns no results for the Slovenian word "Meditacija" (meditation) - only English words (e.g. "meditation") find anything',
     '1. Open /si/\n2. Run HFN-SI-HDR-018b (or check by hand as described)', 'Correct behaviour (see summary)', 'Site search finds nothing for Slovenian words', 'HFN-SI-HDR-018b'),
    ('DEF-SI-HOM-1', 'Low', 'Home', BASE + '', 'Volunteer section: its mobile title is half-translated "Prostovoljec At Heartfulness" ("Volunteer At ...") - should be "Prostovoljstvo pri Heartfulnessu"',
     '1. Open /si/\n2. Run HFN-SI-HOME-001b (or check by hand as described)', 'Correct behaviour (see summary)', 'Volunteer section mobile title half-translated', 'HFN-SI-HOME-001b'),
    ('DEF-SI-HS-1', 'Low', 'Heartspots', BASE + 'heartspots/', 'Heartspots "POŠLJI SPOROČILO" pop-up: the phone field defaults to India (+91) on the Slovenian site - a Slovenian visitor has to change the country code first',
     '1. Open /si/heartspots/\n2. Run HFN-SI-HS-027b (or check by hand as described)', 'Correct behaviour (see summary)', 'Send-a-message phone defaults to India +91', 'HFN-SI-HS-027b'),
    ('DEF-SI-HS-2', 'Low', 'Heartspots', BASE + 'heartspots/', 'Send a message pop-up says "... po preverjanju s strani ekipe Hearspots" (typo for Heartspots, same as in-en DEF-020)',
     '1. Open /si/heartspots/\n2. Run HFN-SI-HS-034 (or check by hand as described)', 'Correct behaviour (see summary)', 'Typo "Hearspots"', 'HFN-SI-HS-034'),
    ('DEF-SI-INI-1', 'Low', 'Initiatives', BASE + 'heartfulness-initiatives/', 'si Initiatives page was not migrated to the in-en redesign: no section navigation (#row_*), no FAQ, no "Explore all offerings" / "Plan your visit" / "Send an enquiry" - only the search box and 13 cards',
     '1. Open /si/heartfulness-initiatives/\n2. Run HFN-SI-INI-002 (or check by hand as described)', 'Correct behaviour (see summary)', 'Initiatives page not migrated to the new layout', 'HFN-SI-INI-002'),
    ('DEF-SI-INI-2', 'Low', 'Initiatives', BASE + 'heartfulness-initiatives/', 'Initiatives page heading reads "Hearrtfulness pobude" (double "r") - should be "Heartfulness pobude" (as in the menu "Heartfulness Pobude")',
     '1. Open /si/heartfulness-initiatives/\n2. Run HFN-SI-INI-001b (or check by hand as described)', 'Correct behaviour (see summary)', 'Typo "Hearrtfulness" in the page heading', 'HFN-SI-INI-001b'),
    ('DEF-SI-MC-1', 'Low', 'Masterclass', BASE + 'masterclass/', 'Name validation reads "Vnesite veljavno Vnesite svoje ime." (the field placeholder "Vnesite svoje ime" is injected into the message, same as in-en DEF-006)',
     '1. Open /si/masterclass/\n2. Run HFN-SI-MC-018 (or check by hand as described)', 'Correct behaviour (see summary)', 'Garbled invalid-name message', 'HFN-SI-MC-018'),
    ('DEF-SI-OBT-1', 'Low', 'One Beautiful Thought', BASE + 'one-beautiful-thought-archive/', 'One Beautiful Thought archive (Ena lepa misel) on si opens in English and its language filter has no Slovenian (English, Hindi, Telugu, Malyalam, Kannada, Tamil, Marathi, Bengali) - Slovenian visitors get no thought in their language',
     '1. Open /si/one-beautiful-thought-archive/\n2. Run HFN-SI-OBT-001c (or check by hand as described)', 'Correct behaviour (see summary)', 'No Slovenian daily thoughts', 'HFN-SI-OBT-001c'),
    ('DEF-SI-RSP-1', 'Low', 'Responsive / Accessibility', BASE + '', 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button" (same as in-en DEF-022)',
     '1. Open /si/\n2. Run the linked scenario (or check by hand as described)', 'Correct behaviour (see summary)', 'Mobile header icons without accessible name', ''),
    ('DEF-SI-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "Filtri" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)',
     '1. Open /si/events/\n2. Run the linked scenario (or check by hand as described)', 'Correct behaviour (see summary)', 'Mobile Filtri toggle announced as "SEARCH"', ''),
    ('DEF-SI-SMK-1', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page under /si/ "Go Home" links to /en/ instead of /si/ (same as in-en DEF-014)',
     '1. Open /si/this-page-does-not-exist-qa/\n2. Run HFN-SI-SMK-003 (or check by hand as described)', 'Correct behaviour (see summary)', '404 "Go Home" goes to /en/', 'HFN-SI-SMK-003'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix).
EXTRA = {
    'DEF-SI-MC-4': ('Masterclass language list shifted - languages play the wrong video', 'P1', 'Content / Media', 'Split "Romunščina" and "Ruščina" into two entries, merge "Portugalščina (Brazilija)", rename "Hindu" to "Hindijščina"'),
    'DEF-SI-BRK-1': ('Machine-translated link URLs go to 404', 'P2', 'Broken link', 'Restore the original (untranslated) link targets'),
    'DEF-SI-CP-1': ('Terms of Use page not translated', 'P2', 'Translation / Legal', 'Publish the Slovenian Terms of Use'),
    'DEF-SI-CWU-1': ('Contact form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-SI-CWU-3': ('Names with hyphen / apostrophe rejected', 'P2', 'Field validation', "Allow - and ' in names"),
    'DEF-SI-EVT-1': ('Events page lists no events at all (Active and Archive)', 'P2', 'Data / Configuration', 'Publish si events or show the regional / global events'),
    'DEF-SI-HDR-1': ('Donate sends Slovenian visitors to the India in-en portal', 'P2', 'Wrong link / Locale', 'Link Donacije to a Slovenia / Europe donation page'),
    'DEF-SI-HS-3': ('Trainers tab mistranslated as "TRENAŽERJI" (fitness machines)', 'P2', 'Translation', 'Rename the tab to "Trenerji"'),
    'DEF-SI-MC-3': ('Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-SI-RSP-3': ('Kaushalam testimonials overflow the phone screen', 'P2', 'Layout / Responsive', 'Constrain the testimonials carousel to the screen width'),
    'DEF-SI-SMK-2': ('html lang="en" on Slovenian pages', 'P2', 'Accessibility / SEO', 'Set lang="sl" on /si/ pages'),
    'DEF-SI-VOL-2': ('Volunteer form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-SI-ABT-1': ('Daaji page title is its URL slug', 'P3', 'Content / SEO', 'Give the page a real title'),
    'DEF-SI-BHM-1': ('Bhandara page heading half English ("on")', 'P3', 'Translation', 'Use "Sporočila ob Bhandarah"'),
    'DEF-SI-BLG-1': ('Blog posts with a generic page title', 'P3', 'Content / SEO', 'Give each post its own title'),
    'DEF-SI-CWU-2': ('Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-SI-CWU-4': ('2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-SI-CWU-5': ('Postcode accepts any text', 'P3', 'Field validation', 'Validate a 4-digit Slovenian postcode'),
    'DEF-SI-EVT-2': ('Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-SI-HDR-2': ('Site search finds nothing for Slovenian words', 'P3', 'Search', 'Index the Slovenian pages in the site search'),
    'DEF-SI-HOM-1': ('Volunteer section mobile title half-translated', 'P3', 'Translation', 'Use "Prostovoljstvo pri Heartfulnessu"'),
    'DEF-SI-HS-1': ('Send-a-message phone defaults to India +91', 'P3', 'Usability', 'Default the dial code to +386'),
    'DEF-SI-HS-2': ('Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-SI-INI-1': ('Initiatives page not migrated to the new layout', 'P3', 'Content / Layout', 'Migrate to the in-en Initiatives layout'),
    'DEF-SI-INI-2': ('Typo "Hearrtfulness" in the page heading', 'P3', 'Content', 'Change to "Heartfulness pobude"'),
    'DEF-SI-MC-1': ('Garbled invalid-name message', 'P3', 'Content / Validation message', 'Use "Vnesite veljavno ime"'),
    'DEF-SI-OBT-1': ('No Slovenian daily thoughts', 'P3', 'Content / Translation', 'Add Slovenian thoughts or default to the closest language'),
    'DEF-SI-RSP-1': ('Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-SI-RSP-2': ('Mobile Filtri toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
    'DEF-SI-SMK-1': ('404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {
    'DEF-SI-HDR-1': ('2026-12-15', 'Pass', 'Donacije (Donate) now opens a donation page for Slovenia; HFN-SI-HDR-015 passes (regression 15-Dec-2026)'),
}

# in-en scenarios intentionally NOT mirrored on si: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-HDR-011': 'si Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-013': 'si Insights menu has no "Daaji\'s Messages"',
    'HFN-HDR-017': 'Sign-in out of scope for si (HFN-SI-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'si Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'si Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'si Insights menu has no Books submenu',
    'HFN-HDR-03': 'si Insights menu has no Books submenu',
    'HFN-FTR-012': 'si footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'si footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'si footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'si footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'si footer has no Subscriptions section / this link',
    'HFN-FTR-020': 'si footer has no Refund policy link (/si/refund-policy/ is 404)',
    'HFN-LGL-003': '/si/refund-policy/ does not exist (404) and is not linked',
    'HFN-BLG-023': 'si blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'si blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/si/celebrations/ does not exist (404) and is not linked from si',
    'HFN-RET-002': '/si/retreat/ does not exist; /si/wellness-retreats/ has no AGENDA/FAQ accordions',
    'HFN-RET-003': '/si/retreat/ does not exist; /si/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old si Initiatives page (DEF-SI-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old si Initiatives page (DEF-SI-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old si Initiatives page (DEF-SI-INI-1)',
    'HFN-INI-5': 'No card videos on the old si Initiatives page (DEF-SI-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for si',
    'HFN-HOME-002': 'si home hero carousel is hidden - one static banner',
    'HFN-HOME-003': 'si hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'si hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'si hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'si home has no Guinness World Record banner',
    'HFN-HOME-008': 'si home has no WATCH NOW banner',
    'HFN-HOME-009b': '"最新の搭載" panel is empty (DEF-SI-HOM-3) - no tabs to switch',
    'HFN-HOME-015': '"最新の搭載" panel has no Articles / Events links (DEF-SI-HOM-3)',
    'HFN-HOME-016': '"最新の搭載" panel has no Articles / Events links (DEF-SI-HOM-3)',
    'HFN-HOME-018': 'si hero has no ‹ › arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on si',
    'HFN-HOME-037': 'No "Popular in Past" tab on si',
    'HFN-HOME-038': 'No "Popular in Past" tab on si',
    'HFN-CWU-0': 'si has ONE contact form (first/last name, email, phone, postcode, city, message, interests) - covered by the si-specific HFN-SI-CWU scenarios',
    'HFN-CWU-1': 'si has ONE contact form - covered by the si-specific HFN-SI-CWU scenarios',
    'HFN-PRC-': 'Not on si: 5th practice "Explore the art of letting go" absent; Personal Trainer (logged in) needs sign-in',
}


def to_tl(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/si/').replace('in-en', 'si')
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
                            if not x['id'].startswith('HFN-SI-'):  # reports may hold several locales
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
        for m in re.finditer(r"test\(\s*[`'\"](HFN-SI-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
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
        en_id = tc.replace('HFN-SI-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-SI-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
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

    # Manual in-en scenarios are listed too (same cases apply to si; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-SI-', 1), r[1], to_tl(r[2]), r[3], to_tl(r[4]), PRE, to_tl(r[6]), to_tl(r[7]), to_tl(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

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

    # ---- Field validations (same rules as in-en, Sloveniaese messages)
    wv = wb.create_sheet('Field Validations')
    vals = [[to_tl(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-SI-', v[-1])] for v in EN.VALIDATIONS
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
                reason = 'Sign-in out of scope for si'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'si TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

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
    EN.table(wp, ['URL (crawled from https://heartfulness.org/si/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness si (Sloveniaese) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /si/ ({len(inv) or 28} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-SI-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to si.'),
        ('New-tab rule', 'New tabs are outside the si flow: validate the URL, close the tab, continue on the si page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/si --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-SI-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-SI)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-SI-*\")")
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
