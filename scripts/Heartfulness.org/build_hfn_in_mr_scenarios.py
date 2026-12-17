"""
Builds HFN_in-mr_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/in-mr/ (Marathi).

Usage:
    npx playwright test tests/Heartfulness.org/in-mr --project=chromium --reporter=json > hfn-in-mr-results.json
    python scripts/Heartfulness.org/build_hfn_in_mr_scenarios.py hfn-in-mr-results.json[,rerun.json...] [in-mr-crawl.json]

The scenario list comes from the in-mr suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each in-mr scenario mirrors an in-en scenario (HFN-MR-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to in-mr. Sign-in is out of scope for in-mr.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'in-mr', 'HFN_in-mr_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/in-mr/'
SPEC_DIR = 'tests/Heartfulness.org/in-mr/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for in-mr)'

# Marathi messages (in-en -> in-mr).
MR_MSG = {
    'This field is required': 'हे फील्ड आवश्यक आहे',
    'Please enter a valid email id': 'कृपया वैध ईमेल आयडी प्रविष्ट करा',
}

# --------------------------------------------------------------------------------------------
# in-mr defects (verified on the live site). Filled from the in-mr suite's [DEF-MR-...] scenarios.
# (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
# --------------------------------------------------------------------------------------------
DEFECTS = [
    ('DEF-MR-HDR-1', 'Medium', 'Header / Language selector', BASE, 'Language selector option "HR" opens https://heartfulness.org/hr which is a 404 page ("Page Not Found")',
     '1. Open /in-mr/\n2. Click IN-MR language selector\n3. Choose HR', 'Croatian site opens', '404 page', 'HFN-MR-LANG-019'),
    ('DEF-MR-HOM-1', 'Low', 'Home', BASE, 'Home "stories" section heading is an empty <h2> (in-en shows "Heartfulness stories")',
     '1. Open /in-mr/\n2. Scroll to the stories cards\n3. Inspect the section heading', 'Marathi heading for the stories section', 'Empty <h2>', 'HFN-MR-HOME-001b'),
    ('DEF-MR-CWU-1', 'High', 'Connect With Us', BASE + 'connect-with-us/', 'Tab contents are swapped: "सामान्य" (General, default) shows the Address/Comments form, "तंत्रज्ञान" (Technical) shows the Country/Gender form - opposite of in-en',
     '1. Open /in-mr/connect-with-us/\n2. Compare the सामान्य / तंत्रज्ञान forms with in-en General / Technical', 'General = Country/Gender/Message form; Technical = Address/Comments form', 'Forms are swapped', 'HFN-MR-CWU-001, HFN-MR-CWU-002, HFN-MR-CWU-003'),
    ('DEF-MR-CWU-2', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Address/Comments form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en Technical form has them)',
     '1. Open the Address/Comments form', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-MR-CWU-021, HFN-MR-CWU-040, HFN-MR-CWU-051, HFN-MR-CWU-052'),
    ('DEF-MR-CWU-4', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Consent "Terms of Use" link points to /en/terms (redirects to /global/) instead of /in-mr/terms',
     '1. Open the Country/Gender form\n2. Inspect the consent links', '/in-mr/terms and /in-mr/privacy-cookie-policy-het/', '/en/... -> /global/...', 'HFN-MR-CWU-033'),
    ('DEF-MR-CWU-5', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'E-mail with consecutive dots in the domain ("abc@domain..com") is accepted (same as in-en DEF-010)',
     '1. Enter abc@domain..com\n2. Submit', 'Invalid e-mail error', 'Accepted', 'HFN-MR-CWU-012b'),
    ('DEF-MR-CWU-6', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected (same as in-en DEF-011)',
     '1. Enter Mary-Ann O\'Neil as name\n2. Submit', 'Accepted', 'Invalid-name error', 'HFN-MR-CWU-016, HFN-MR-CWU-046'),
    ('DEF-MR-CWU-7', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Phone accepts a 2-digit number without any validation error (same as in-en DEF-009)',
     '1. Enter 12 as phone\n2. Submit', 'Invalid phone error', 'Accepted', 'HFN-MR-CWU-017, HFN-MR-CWU-047'),
    ('DEF-MR-CWU-8', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Newsletter checkbox "हार्टफुलनेस मासिक/वृत्तपत्राची सदस्यता घ्या*" is MANDATORY - the form cannot be sent without subscribing (optional on in-en / in-mr)',
     '1. Fill all fields, leave the newsletter box unchecked\n2. Submit', 'Form is sent (subscription optional)', '"हे फील्ड आवश्यक आहे" under the newsletter box', 'HFN-MR-CWU-010, HFN-MR-CWU-011d'),
    ('DEF-MR-CWU-9', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Consent link "गोपनीयता धोरण" (Privacy Policy) has href "/en/ privacy-policy" (with a space) and opens https://heartfulness.org/global/%20privacy-policy/ = Page not found',
     '1. Open the Country/Gender form\n2. Click "गोपनीयता धोरण"', 'Privacy policy opens', '404 Page not found', 'HFN-MR-CWU-034'),
    ('DEF-MR-VOL-1', 'Medium', 'Volunteer', BASE + 'volunteer/', 'Volunteer form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en form has them)',
     '1. Open /in-mr/volunteer/\n2. Inspect the form', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-MR-VOL-001b, HFN-MR-VOL-003, HFN-MR-VOL-004, HFN-MR-VOL-008, HFN-MR-VOL-009'),
    ('DEF-MR-VOL-2', 'Low', 'Volunteer', BASE + 'volunteer/', 'Age Group (वयोगट) is optional on in-mr (no * and no error on empty submit) - it is mandatory on in-en and in-mr',
     '1. Open /in-mr/volunteer/\n2. Submit with Age Group empty', 'Required error under वयोगट', 'No error', 'HFN-MR-VOL-003, HFN-MR-VOL-004'),
    ('DEF-MR-MC-1', 'Low', 'Masterclass', BASE + 'masterclass/', 'Invalid-name message is garbled: "कृपया वैध आपले नाव प्रविष्ट करा प्रविष्ट करा." ("प्रविष्ट करा" repeated, same as in-en DEF-006)',
     '1. Enter 12345 as name\n2. Submit', '"कृपया वैध नाव प्रविष्ट करा."', 'Garbled message', 'HFN-MR-MC-018'),
    ('DEF-MR-MC-3', 'Medium', 'Masterclass', BASE + 'masterclass/', 'The 3 Malayalam (मल्याळम) masterclass videos are unavailable on YouTube (oEmbed 404: 4wpwPdNoYZk, 1VWxKzIEsI0, 203DiTc0VI8)',
     '1. Open /in-mr/masterclass/\n2. "तुमची भाषा निवडा" > मल्याळम (each day)', 'Malayalam video plays', '"This video is unavailable"', 'HFN-MR-MC-050'),
    ('DEF-MR-MC-4', 'Medium', 'Masterclass', BASE + 'masterclass/', 'Language list: "जर्मन मराठी" is ONE link (opens the German video - the Marathi video is missing on the Marathi site) and "सांकेतिक भाषा" (Sign language) is split into two links',
     '1. Open /in-mr/masterclass/\n2. Click "तुमची भाषा निवडा" (each day)', 'Separate German and Marathi links; one Sign language link', 'Merged / split links', 'HFN-MR-MC-003, HFN-MR-MC-004, HFN-MR-MC-005'),
    ('DEF-MR-MC-5', 'Medium', 'Masterclass', BASE + 'masterclass/', 'Registration: "सध्या हार्टफुलनेस मेडिटेशनचा सराव करत आहे*" (currently practising) is MANDATORY - a person who does not practise yet cannot register (optional on in-mr)',
     '1. Fill Name, Email, consent\n2. Leave "currently practising" unchecked\n3. Submit', 'Registration possible (field optional)', 'Required error', 'HFN-MR-MC-010, HFN-MR-MC-011, HFN-MR-MC-012'),
    ('DEF-MR-MC-6', 'Low', 'Masterclass', BASE + 'masterclass/', '"अधिक वाचा" (Read More) links to #one, but the description section id is "row_one" - the click does not scroll (in-mr links to #row_one correctly)',
     '1. Open /in-mr/masterclass/\n2. Click "अधिक वाचा"', 'Page scrolls to the masterclass description', 'Nothing happens (URL #one)', 'HFN-MR-MC-002'),
    ('DEF-MR-PRC-1', 'Medium', 'Practices', BASE + 'universal-prayer/', 'Universal prayer (वैश्विक प्रार्थना) "ऑडिओ ऐका" plays Guided_Meditation_Marathi...mp3 (the Meditation recording) instead of the prayer',
     '1. Open the universal prayer\n2. Click "ऑडिओ ऐका"', 'Prayer audio plays', 'Meditation audio plays', 'HFN-MR-PRC-007'),
    ('DEF-MR-PRC-2', 'Medium', 'Practices', BASE + 'heartfulness-practices/', 'The live in-mr practices page loads its Marathi audio from https://primary-assets.staging.heartfulness.org/... (staging asset host)',
     '1. Open /in-mr/heartfulness-practices/\n2. Inspect the audio src', 'Production asset host', 'Staging asset host', 'HFN-MR-PRC-008b'),
    ('DEF-MR-HS-1', 'Low', 'Heartspots', BASE + 'heartspots/', 'Send-a-message pop-up text typo: "हियरस्पॉट्स टीमकडून" - should be "हार्टस्पॉट्स टीमकडून" (same typo as in-en DEF-020)',
     '1. Search a city\n2. Click "संदेश पाठवा" on a card\n3. Read the note', '"हार्टस्पॉट्स"', '"हियरस्पॉट्स"', 'HFN-MR-HS-034'),
    ('DEF-MR-INI-1', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'The in-mr Initiatives page never received the in-en redesign: no section navigation, offerings search, FAQ, card videos, "Explore all offerings" / "Plan your visit" / "Send an enquiry" - only 13 legacy cards',
     '1. Open /in-mr/heartfulness-initiatives/\n2. Compare with /in-en/heartfulness-initiatives/', 'Same sections and features as in-en (translated)', 'Old 13-card layout', 'HFN-MR-INI-002'),
    ('DEF-MR-EVT-1', 'High', 'Events', BASE + 'events/', 'Events page shows "कोणतेही कार्यक्रम नाहीत" (no events) with the default Active filter: it queries public-events with websites=heartfulness_in-mr (0 results) while in-en lists 14 active events',
     '1. Open /in-mr/events/', 'Active events listed (as on in-en)', 'No events shown', 'HFN-MR-EVT-001b, HFN-MR-EVT-011'),
    ('DEF-MR-EVT-2', 'Low', 'Events', BASE + 'events/', 'Clear Filters leaves the Event Type dropdown blank instead of "All" (same as in-en DEF-016)',
     '1. Change filters\n2. Click "फिल्टर साफ करा"', 'Event Type = All', 'Event Type blank', 'HFN-MR-EVT-009b'),
    ('DEF-MR-BLG-1', 'Medium', 'Blogs', BASE + 'getting-better-sleep/', 'Blog post "चांगली झोप घेणे" has the wrong <title> and og:title: "भारत में वैलनेस रिट्रीट्स | Wellness Retreats in India" (copied from the Wellness Retreats page)',
     '1. Open /in-mr/getting-better-sleep/\n2. Check browser tab title / og:title', 'Title = post title "चांगली झोप घेणे"', 'Title = Wellness Retreats page title', 'HFN-MR-BLG-016'),
    ('DEF-MR-BLG-2', 'Medium', 'Blogs', BASE + 'youth-are-future/', 'Both "www.heartfulnessmagazine.org" links in the post have href "www.heartfulnessmagazine.org" (no https://) and open /in-mr/youth-are-future/www.heartfulnessmagazine.org - a 404',
     '1. Open /in-mr/youth-are-future/\n2. Click "www.heartfulnessmagazine.org"', 'Heartfulness Magazine opens', '404 page', 'HFN-MR-BLG-014, HFN-MR-BLG-015'),
    ('DEF-MR-BLG-3', 'Low', 'Blogs', BASE + 'getting-better-sleep/', 'Link "कॉलेज त्रिपक्षीय त्रिकोण" goes to a removed thepolypost.com article (HTTP 404)',
     '1. Open /in-mr/getting-better-sleep/\n2. Click "कॉलेज त्रिपक्षीय त्रिकोण"', 'Article opens', '404 on thepolypost.com', 'HFN-MR-BLG-015, HFN-MR-BRK-001'),
    ('DEF-MR-CP-1', 'Medium', 'Content pages / Legal', BASE + 'terms/', 'Terms of Use page on the Marathi site is entirely in English (heading "Terms of Use" and all sections); Privacy and Refund policies are in Marathi',
     '1. Open /in-mr/terms/', 'Page content in Marathi like the other in-mr legal pages', 'English content', 'HFN-MR-LGL-004'),
    ('DEF-MR-SMK-1', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /in-mr/ (same as in-en DEF-014)',
     '1. Open an unknown /in-mr/ URL\n2. Click Go Home', 'Returns to /in-mr/', 'Goes to /en/', 'HFN-MR-SMK-003'),
    ('DEF-MR-SMK-2', 'Low', 'Page health / SEO / Accessibility', BASE, 'Every /in-mr/ page declares <html lang="en"> although the content is Marathi - wrong language for screen readers, search engines and hyphenation',
     '1. Open any /in-mr/ page\n2. Inspect <html lang>', 'lang="mr"', 'lang="en"', 'HFN-MR-SMK-006'),
    ('DEF-MR-RSP-1', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - screen readers announce just "button" (same as in-en DEF-022)',
     '1. iPhone 13 viewport\n2. Inspect the header icon buttons', 'Buttons have an accessible name', 'No accessible name', 'HFN-MR-RSP-016'),
    ('DEF-MR-RSP-3', 'Medium', 'Responsive / Content pages', BASE + 'kaushalam/', 'Kaushalam testimonials (प्रशस्तिपत्र) on mobile: the quote is a single line that does not wrap, so the text is cut off on both sides of the screen (in-en wraps it correctly)',
     '1. iPhone 13 viewport\n2. Open /in-mr/kaushalam/\n3. Scroll to प्रशस्तिपत्र', 'Quote wraps inside the screen', 'Quote cut off left and right', 'HFN-MR-RSP-003 (kaushalam)'),
    ('DEF-MR-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "फिल्टर" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button (same as in-en DEF-023)',
     '1. iPhone 13 viewport\n2. Open events, inspect the फिल्टर toggle', 'Accessible name फिल्टर / FILTERS', 'Accessible name SEARCH', 'HFN-MR-RSP-036'),
    ('DEF-MR-HOM-2', 'Medium', 'Home / Heartfulness stories', BASE, 'Heartfulness stories: the Guy Shahar and Akshay Nagpal videos are uncompressed ~52 MB .mov files (Guy_Shaher_23cb98806a.mov, Akshay_623ed98f11.mov, served as binary/octet-stream) - very slow to start and keep buffering (Guy: 1.6 s played after 6 s; Akshay: 6.6 s in 20 s). The other 4 story videos are 3-13 MB MP4s and play smoothly. Fix: convert both to compressed MP4 (H.264) in the CMS.',
     '1. Open the home page\n2. Heartfulness stories: go to Guy Shahar (slide 5) / Akshay Nagpal (slide 6)\n3. Play the video', 'The video starts within a few seconds and plays smoothly', 'Long wait before it starts, then keeps buffering', 'HFN-MR-HOME-033 HFN-MR-HOME-034'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix).
EXTRA = {
    'DEF-MR-RSP-3': ('Kaushalam testimonials cut off on mobile', 'P2', 'Responsive', 'Let the testimonial text wrap (max-width: 100%, white-space: normal) as on in-en'),
    'DEF-MR-RSP-1': ('Mobile header icon buttons have no accessible name', 'P3', 'Accessibility', 'Add aria-label to the language and search icon buttons'),
    'DEF-MR-RSP-2': ('Mobile Events filter toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set the toggle aria-label to its visible text'),
    'DEF-MR-HDR-1': ('Language selector "HR" option opens a 404 page', 'P2', 'Broken link', 'Point HR to the live Croatian site or remove the option until it exists'),
    'DEF-MR-HOM-1': ('Home stories section heading is empty', 'P3', 'Content', 'Add the Marathi heading text to the stories section <h2>'),
    'DEF-MR-CWU-1': ('Connect With Us: General / Technical tab contents swapped', 'P1', 'Functional', 'Swap the forms so सामान्य = General enquiry and तंत्रज्ञान = Technical, as on in-en'),
    'DEF-MR-CWU-2': ('Connect With Us Address/Comments form missing consent + legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links'),
    'DEF-MR-CWU-4': ('Consent links leave the in-mr locale (/en/ -> /global/)', 'P3', 'Navigation / Locale', 'Use /in-mr/terms and /in-mr/privacy-cookie-policy-het/'),
    'DEF-MR-CWU-5': ('E-mail validation accepts consecutive dots in domain', 'P3', 'Field validation', 'Tighten e-mail regex (reject "..")'),
    'DEF-MR-CWU-6': ('Valid names with hyphen / apostrophe are rejected', 'P2', 'Field validation', 'Allow letters, spaces, hyphen and apostrophe'),
    'DEF-MR-CWU-7': ('Phone accepts 2-digit numbers', 'P2', 'Field validation', 'Validate phone length per country (libphonenumber)'),
    'DEF-MR-CWU-8': ('Connect With Us newsletter subscription is mandatory', 'P2', 'Functional / Compliance', 'Make the newsletter checkbox optional (as on in-en / in-mr)'),
    'DEF-MR-CWU-9': ('Connect With Us Privacy Policy link broken (space in href)', 'P2', 'Broken link', 'Fix href to /in-mr/privacy-cookie-policy-het/ (no space)'),
    'DEF-MR-VOL-1': ('Volunteer form missing consent checkbox and legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links (as on in-en)'),
    'DEF-MR-VOL-2': ('Volunteer Age Group not mandatory on in-mr', 'P3', 'Field validation', 'Make वयोगट required as on in-en / in-mr'),
    'DEF-MR-MC-1': ('Masterclass invalid-name message garbled', 'P3', 'Content / Validation message', 'Use "कृपया वैध नाव प्रविष्ट करा."'),
    'DEF-MR-MC-3': ('Masterclass Malayalam videos unavailable', 'P2', 'Broken media', 'Re-publish the Malayalam videos or update the links'),
    'DEF-MR-MC-4': ('Masterclass language list: German+Marathi merged, Sign language split', 'P2', 'Content / Functional', 'Add a separate Marathi video link and make "सांकेतिक भाषा" one link'),
    'DEF-MR-MC-5': ('Masterclass registration forces "currently practising"', 'P2', 'Functional', 'Make the "currently practising" checkbox optional'),
    'DEF-MR-MC-6': ('Masterclass "अधिक वाचा" anchor broken (#one vs row_one)', 'P3', 'Navigation', 'Link "अधिक वाचा" to #row_one'),
    'DEF-MR-PRC-1': ('Universal prayer audio plays the meditation recording', 'P2', 'Content / Media', 'Point "ऑडिओ ऐका" to the Marathi prayer recording'),
    'DEF-MR-PRC-2': ('Practices audio served from the staging asset host', 'P2', 'Configuration', 'Serve audio from the production asset host'),
    'DEF-MR-HS-1': ('Heartspots pop-up typo "हियरस्पॉट्स"', 'P3', 'Content', 'Change "हियरस्पॉट्स" to "हार्टस्पॉट्स"'),
    'DEF-MR-INI-1': ('Initiatives page missing the in-en redesign (sections, search, FAQ, videos)', 'P2', 'Content parity', 'Port the redesigned Initiatives page (offerings, search, FAQ, videos, enquiry) to in-mr'),
    'DEF-MR-EVT-1': ('Events page lists no events (wrong website filter heartfulness_in-mr)', 'P1', 'Functional', 'Query public-events with the same website key as in-en (or tag events for heartfulness_in-mr)'),
    'DEF-MR-EVT-2': ('Events "Clear Filters" leaves Event Type blank', 'P3', 'Functional', 'Reset Event Type select value to "All" on Clear Filters'),
    'DEF-MR-BLG-1': ('Blog post "चांगली झोप घेणे" shows the Wellness Retreats page title', 'P2', 'Content / SEO', 'Set <title> and og:title of /in-mr/getting-better-sleep/ to the post title'),
    'DEF-MR-BLG-2': ('Blog magazine links are relative and open a 404', 'P2', 'Broken link', 'Use https://www.heartfulnessmagazine.org as href'),
    'DEF-MR-BLG-3': ('Blog link to removed thepolypost.com article', 'P3', 'Broken link', 'Remove the link or point it to an archived copy'),
    'DEF-MR-CP-1': ('Marathi Terms of Use page is in English', 'P2', 'Content / Translation', 'Publish the Marathi translation of Terms of Use on /in-mr/terms/'),
    'DEF-MR-SMK-1': ('404 page "Go Home" goes to /en/ instead of /in-mr/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware (link and text)'),
    'DEF-MR-SMK-2': ('All in-mr pages declare lang="en"', 'P3', 'SEO / Accessibility', 'Render <html lang="mr"> on /in-mr/ pages'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {
    'DEF-MR-HDR-1': ('2026-11-20', 'Pass', 'https://heartfulness.org/hr now serves the Croatian site (DOŽIVITE MEDITACIJU); HFN-MR-LANG-019 passes'),
}

# in-en scenarios intentionally NOT mirrored on in-mr: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-HDR-011': 'in-mr Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-013': 'in-mr Insights menu has no "Daaji\'s Messages"',
    'HFN-HDR-017': 'Sign-in out of scope for in-mr (HFN-MR-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'in-mr Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'in-mr Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'in-mr Insights menu has no Books submenu',
    'HFN-HDR-03': 'in-mr Insights menu has no Books submenu',
    'HFN-FTR-012': 'in-mr footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'in-mr footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'in-mr footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'in-mr footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'in-mr footer has no Subscriptions section / this link',
    'HFN-BLG-002': 'in-mr blog listing has 5 posts on one page - no pagination (coverage guard HFN-MR-BLG-030 flags it if pages appear)',
    'HFN-BLG-003': 'in-mr blog listing has 5 posts on one page - no pagination',
    'HFN-BLG-023': 'in-mr blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'in-mr blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/in-mr/celebrations/ does not exist (404) and is not linked from in-mr',
    'HFN-RET-002': '/in-mr/retreat/ does not exist; /in-mr/wellness-retreats/ has no AGENDA/FAQ accordions (registration "coming soon")',
    'HFN-RET-003': '/in-mr/retreat/ does not exist; /in-mr/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old in-mr Initiatives page (DEF-MR-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old in-mr Initiatives page (DEF-MR-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old in-mr Initiatives page (DEF-MR-INI-1)',
    'HFN-INI-5': 'No card videos on the old in-mr Initiatives page (DEF-MR-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for in-mr',
    'HFN-HOME-002': 'in-mr home has one static hero banner - no carousel dots',
    'HFN-HOME-003': 'in-mr hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'in-mr hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'in-mr hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'in-mr home has no Guinness World Record banner',
    'HFN-HOME-008': 'in-mr home has no WATCH NOW banner',
    'HFN-HOME-009b': '"नवीन काय आहे" panel has no tabs to switch (only the Thought entry)',
    'HFN-HOME-015': '"नवीन काय आहे" panel has no Articles / Events links',
    'HFN-HOME-016': '"नवीन काय आहे" panel has no Articles / Events links',
    'HFN-HOME-018': 'in-mr hero has no ‹ › arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on in-mr',
    'HFN-HOME-037': 'No "Popular in Past" tab on in-mr',
    'HFN-HOME-038': 'No "Popular in Past" tab on in-mr',
    'HFN-CWU-032': 'in-mr Connect With Us has no WhatsApp numbers block (only +91 78710 77888 as tel: link)',
    'HFN-PRC-':'Not on in-mr: 5th practice "Explore the art of letting go" absent; Personal Trainer (logged in) needs sign-in',
}


def to_mr(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/in-mr/').replace('in-en', 'in-mr')
    for en, hi in MR_MSG.items():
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
                            if not x['id'].startswith('HFN-MR-'):  # reports may hold several locales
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
        for m in re.finditer(r"test\(\s*[`'\"](HFN-MR-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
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
        en_id = tc.replace('HFN-MR-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-MR-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
        defect_ids.update(defs)
        module = MODULE_BY_SPEC.get(x['spec'].replace('.spec.js', ''), en[1] if en else '')
        status = {'pass': 'Pass', 'known-defect': 'Known defect', 'skipped': 'Skipped', 'fail': 'Fail', 'defect-fixed': 'Fail', '': ''}.get(x.get('status', ''), 'Fail')
        auto = AK if defs else A
        if en:
            url = to_mr(en[2])
            feature, steps, data, expected, typ, pri = en[3], to_mr(en[6]), to_mr(en[7]), to_mr(en[8]), en[9], en[10]
            mirror = en_id
        else:
            url, feature, steps, data, expected, typ, pri, mirror = BASE, module, '1. ' + title, '-', title, 'Functional', 'P2', ''
        remark = ', '.join(sorted(set(defs)))
        if status == 'Fail' and x.get('error'):
            remark = (remark + ' | ' if remark else '') + 'Last error: ' + x['error'][:200]
        rows.append([tc, module, url, feature, title, PRE, steps, data, expected, typ, pri, auto, SPEC_DIR + x['spec'], mirror, status, remark])

    # Manual in-en scenarios are listed too (same cases apply to in-mr; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-MR-', 1), r[1], to_mr(r[2]), r[3], to_mr(r[4]), PRE, to_mr(r[6]), to_mr(r[7]), to_mr(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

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

    # ---- Field validations (same rules as in-en, Marathi messages)
    wv = wb.create_sheet('Field Validations')
    vals = [[to_mr(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-MR-', v[-1])] for v in EN.VALIDATIONS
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
    mr_by_en = {r[13]: r[0] for r in rows if r[13]}
    cmp_rows = []
    for r in EN.S:
        if r[0] in mr_by_en:
            cmp_rows.append((r[0], r[1], r[4], mr_by_en[r[0]], 'Mirrored'))
        else:
            reason = OMITTED.get(r[0]) or next((v for k, v in OMITTED.items() if r[0].startswith(k)), '')
            if not reason and (r[1] == 'Sign In' or r[0].startswith('HFN-AUTH')):
                reason = 'Sign-in out of scope for in-mr'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'in-mr TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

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
    EN.table(wp, ['URL (crawled from https://heartfulness.org/in-mr/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness in-mr (Marathi) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /in-mr/ ({len(inv) or 31} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-MR-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to in-mr.'),
        ('New-tab rule', 'New tabs are outside the in-mr flow: validate the URL, close the tab, continue on the in-mr page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/in-mr --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-MR-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-MR)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-MR-*\")")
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
