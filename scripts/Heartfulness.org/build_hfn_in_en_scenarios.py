"""
Builds HFN_in-en_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/in-en/

Usage:
    python scripts/Heartfulness.org/build_hfn_in_en_scenarios.py [report.json[,rerun.json...]] [crawl.json]

If a Playwright JSON report is given (npx playwright test tests/Heartfulness.org/in-en --reporter=json > run.json),
the "Last Run" column is filled from it. If a crawl.json is given, the Page Inventory sheet is filled from it.
"""
import json
import os
import sys
from datetime import date

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # project root (scripts/Heartfulness.org/..)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'in-en', 'HFN_in-en_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/in-en/'
SPEC_DIR = 'tests/Heartfulness.org/in-en/'

A = 'Automated'
AK = 'Automated - Known defect'
AC = 'Automated - needs credentials'
M = 'Manual'

PRE = 'Browser open; site reachable; logged-out user unless stated'

# --------------------------------------------------------------------------------------------
# Scenarios: (TC ID, Module, Page URL path, Feature/Element, Scenario, Steps, Test data, Expected, Type, Priority, Automation, Spec, Defect/Remarks)
# --------------------------------------------------------------------------------------------
S = []


def add(tc, module, path, feature, scenario, steps, data, expected, typ, pri, auto, spec, remark=''):
    S.append([tc, module, BASE + path if path is not None else '', feature, scenario, PRE, steps, data, expected, typ, pri, auto, (SPEC_DIR + spec) if spec else '', remark])


# ---------------- Header ----------------
H = '01_Header.spec.js'
add('HFN-HDR-001', 'Header', '', 'Header layout', 'Header shows logo and all primary controls', '1. Open home page\n2. Inspect header', '-', 'Logo, About, Explore, Insights, Events, Donate, ENGLISH, Sign In and Search are visible', 'UI', 'P1', A, H)
add('HFN-HDR-002', 'Header', 'events/', 'Logo', 'Logo click from an inner page returns to in-en home', '1. Open Events page\n2. Click Heartfulness logo', '-', 'User lands on https://heartfulness.org/in-en', 'Navigation', 'P1', A, H)
add('HFN-HDR-003', 'Header', '', 'About menu', 'About menu lists its options', '1. Click About', '-', 'Dropdown shows "Who We Are" and "Connect With Us"', 'Functional', 'P1', A, H)
add('HFN-HDR-004', 'Header', '', 'About > Who We Are', 'Who We Are opens About page', '1. Click About\n2. Click Who We Are', '-', 'URL /in-en/about-heartfulness/, heading "What is Heartfulness?"', 'Navigation', 'P1', A, H)
add('HFN-HDR-005', 'Header', '', 'About > Connect With Us', 'Connect With Us opens contact page', '1. Click About\n2. Click Connect With Us', '-', 'URL /in-en/connect-with-us/, heading "Connect with us"', 'Navigation', 'P1', A, H)
add('HFN-HDR-006', 'Header', '', 'Explore menu', 'Explore menu lists its 4 options', '1. Click Explore', '-', 'Individual Practice, Personal Trainer, Group Sessions, Heartfulness Initiatives visible', 'Functional', 'P1', A, H)
add('HFN-HDR-007', 'Header', '', 'Explore > Individual Practice', 'Opens practices page', '1. Explore > Individual Practice', '-', 'URL /in-en/heartfulness-practices/', 'Navigation', 'P1', A, H)
add('HFN-HDR-008', 'Header', '', 'Explore > Personal Trainer', 'Opens meditate-online page', '1. Explore > Personal Trainer', '-', 'URL /in-en/meditate-online/', 'Navigation', 'P1', A, H)
add('HFN-HDR-009', 'Header', '', 'Explore > Group Sessions', 'Group Sessions stays on in-en locale', '1. Explore > Group Sessions', '-', 'Link points to /in-en/heartspots/', 'Navigation', 'P2', AK, H, 'DEF-003')
add('HFN-HDR-010', 'Header', '', 'Explore > Heartfulness Initiatives', 'Opens initiatives page', '1. Explore > Heartfulness Initiatives', '-', 'URL /in-en/heartfulness-initiatives/', 'Navigation', 'P1', A, H)
add('HFN-HDR-011', 'Header', '', 'Insights > Dil Se With Daaji', 'Opens Dil Se in a NEW TAB', '1. Click Insights\n2. Click Dil Se With Daaji\n3. Validate new-tab URL, close tab', '-', 'New tab URL dilse.heartfulness.org; tab closed; user continues on in-en home', 'New Tab', 'P2', A, H)
add('HFN-HDR-012', 'Header', '', 'Insights > Heartfulness Research', 'Opens Research in a NEW TAB', 'Same as HDR-011', '-', 'New tab URL heartfulness.org/research; tab closed', 'New Tab', 'P2', A, H)
add('HFN-HDR-013', 'Header', '', "Insights > Daaji's Messages", "Opens Daaji's Messages in a NEW TAB", 'Same as HDR-011', '-', 'New tab URL daaji.org/daaji-messages; tab closed', 'New Tab', 'P2', A, H)
add('HFN-HDR-014', 'Header', '', 'Events link', 'Events link opens Events page', '1. Click Events', '-', 'URL /in-en/events/, heading "Events"', 'Navigation', 'P1', A, H)
add('HFN-HDR-015', 'Header', '', 'Donate link', 'Donate opens contributions portal', '1. Click Donate', '-', 'contributions.heartfulness.org/in-en (UTM params present)', 'Navigation', 'P1', A, H)
add('HFN-HDR-016', 'Header', '', 'Menus', 'Open dropdown closes on Escape / outside click', '1. Open Explore\n2. Press Escape and click outside', '-', 'Dropdown items are no longer visible', 'UI', 'P3', A, H)
add('HFN-HDR-017', 'Header', '', 'Sign In dropdown', 'Sign In shows Email / Phone options', '1. Click Sign In', '-', '"Signin with Email" and "Signin with Phone" visible', 'Functional', 'P1', A, H)
add('HFN-HDR-018', 'Header', '', 'Search', 'Site search returns results', '1. Click search icon\n2. Type "meditation"\n3. Press Enter', 'meditation', 'Google site-search results are listed', 'Functional', 'P2', A, H)
add('HFN-HDR-019', 'Header', '', 'Search', 'Search with no matches / special characters', '1. Search "zzqqxx" and "<script>"', 'zzqqxx, <script>', 'No results message; no script executes', 'Negative', 'P3', M, '')
add('HFN-HDR-020', 'Header', '', 'Keyboard navigation', 'Header reachable with Tab key; menus open with Enter/Space', '1. Tab through header\n2. Press Enter on About', '-', 'Visible focus ring; menu opens; Escape closes', 'Accessibility', 'P3', M, '')

# ---------------- Home ----------------
F = '02_Home.spec.js'
add('HFN-HOME-001', 'Home', '', 'Page load', 'Home loads (HTTP 200) with title and all sections', '1. Open home page', '-', 'HTTP 200; title contains Heartfulness; all section headings present', 'Smoke', 'P1', A, F)
add('HFN-HOME-001b', 'Home', '', 'Volunteer section', '"Volunteer at Heartfulness" section shows its title on desktop', '1. Open home page (desktop)\n2. Scroll to the volunteer section', '-', 'Section title "Volunteer at Heartfulness" is visible', 'Content', 'P3', AK, F, 'DEF-025')
add('HFN-HOME-002', 'Home', '', 'Hero carousel', 'Pagination dots switch slides', '1. Click "Go to slide 2"', '-', 'Dot 2 becomes active and slide changes', 'Functional', 'P2', A, F)
add('HFN-HOME-003', 'Home', '', 'Hero - DHARMA "GET YOUR COPY"', 'Book CTA opens in NEW TAB', '1. Navigate to slide\n2. Click GET YOUR COPY\n3. Validate URL, close tab', '-', 'heartfulness.org/books/dharma; tab closed', 'New Tab', 'P2', A, F)
add('HFN-HOME-004', 'Home', '', 'Hero - Ashtavakra Mahagita "GET YOUR COPY"', 'Book CTA opens in NEW TAB', 'As HOME-003', '-', 'heartfulness.org/books/ashtavakra-mahagita', 'New Tab', 'P2', A, F)
add('HFN-HOME-005', 'Home', '', 'Hero - Heart of Jainism "GET YOUR COPY"', 'Book CTA opens in NEW TAB', 'As HOME-003', '-', 'heartfulness.org/books/the-heart-of-jainism', 'New Tab', 'P2', A, F)
add('HFN-HOME-006', 'Home', '', 'Hero "EXPERIENCE MEDITATION"', 'Opens practices in NEW TAB', '1. Click EXPERIENCE MEDITATION', '-', '/in-en/heartfulness-practices/; tab closed', 'New Tab', 'P1', A, F)
add('HFN-HOME-007', 'Home', '', 'Guinness World Record banner', 'Opens guinnessworldrecords.com in NEW TAB', '1. Click GWR banner', '-', 'guinnessworldrecords.com record page', 'New Tab', 'P3', A, F)
add('HFN-HOME-008', 'Home', '', '"WATCH NOW" banner', 'Opens ur.life class in NEW TAB', '1. Click WATCH NOW', '-', 'ur.life/class/...', 'New Tab', 'P3', A, F)
add('HFN-HOME-009', 'Home', '', "What's new panel (Events / Articles / Thought)", "What's new / Popular in Past tabs switch the panel content", '1. Inspect hero panel\n2. Click Popular in Past, then What’s new', '-', 'Events, Articles, Thought shown; links change when switching tab', 'Functional', 'P3', A, F)
add('HFN-HOME-009b', 'Home', '', "What's new / Popular in Past tabs", 'Tabs are reachable with the keyboard', '1. Press Tab through the hero panel', '-', 'Each tab receives focus and activates with Enter/Space', 'Accessibility', 'P3', AK, F, 'DEF-012')
add('HFN-HOME-010', 'Home', '', 'Heartfulness stories cards', 'Story card opens blog post', '1. Click "Heartful Suggestions"', '-', '/in-en/heartful-suggestions/', 'Navigation', 'P2', A, F)
add('HFN-HOME-011', 'Home', '', '"Meditate online with a trainer" card', 'Opens Personal Trainer', '1. Click card', '-', '/in-en/meditate-online/', 'Navigation', 'P1', A, F)
add('HFN-HOME-012', 'Home', '', '"Learn the basics with a trainer" card', 'Card stays on in-en locale', '1. Inspect / click card', '-', 'Link points to /in-en/heartspots/', 'Navigation', 'P2', AK, F, 'DEF-003')
add('HFN-HOME-013', 'Home', '', 'Video tiles', 'Video tile opens the player and the video PLAYS', '1. Click "Open video player"\n2. Press Play', '-', 'Video time advances; Escape closes', 'Functional', 'P2', A, F)
add('HFN-HOME-014', 'Home', '', 'Pearls of wisdom - daily thought', 'Opens One Beautiful Thought archive in NEW TAB', '1. Click thought', '-', '/in-en/one-beautiful-thought-archive/', 'New Tab', 'P3', A, F)
add('HFN-HOME-015', 'Home', '', 'Pearls of wisdom - Daaji message', 'Opens daaji.org message in NEW TAB', '1. Click message', '-', 'daaji.org/wisdom/messages/...', 'New Tab', 'P3', A, F)
add('HFN-HOME-016', 'Home', '', 'Featured event', 'Opens event registration in NEW TAB', '1. Click featured event', '-', 'uepreg.heartfulness.org/event-detail?eid=...', 'New Tab', 'P2', A, F)
add('HFN-HOME-017', 'Home', '', '"Explore all events"', 'Opens Events page', '1. Click Explore all events', '-', '/in-en/events/', 'Navigation', 'P1', A, F)
add('HFN-HOME-018', 'Home', '', 'Meet your trainers carousel', 'Previous / Next buttons move carousel', '1. Click Next slide\n2. Click Previous slide', '-', 'Carousel moves; buttons remain enabled', 'Functional', 'P3', A, F)
add('HFN-HOME-019', 'Home', '', '"Start meditating" EXPERIENCE MEDITATION', 'Opens practices in NEW TAB', '1. Click button', '-', '/in-en/heartfulness-practices/', 'New Tab', 'P2', A, F)
add('HFN-HOME-020', 'Home', '', 'Initiatives - Heartfulness Yoga', 'Opens yoga academy', '1. Click card', '-', 'yogaacademy.heartfulness.org', 'Navigation', 'P3', A, F)
add('HFN-HOME-021', 'Home', '', 'Initiatives - Meditation Masterclass', 'Opens masterclass', '1. Click card', '-', '/in-en/masterclass/', 'Navigation', 'P2', A, F)
add('HFN-HOME-022', 'Home', '', 'Initiatives - Learning Platform', 'Opens learning platform', '1. Click card', '-', 'learning.heartfulness.org', 'Navigation', 'P3', A, F)
add('HFN-HOME-023', 'Home', '', 'Initiatives "Check all"', 'Opens Initiatives page', '1. Click Check all', '-', '/in-en/heartfulness-initiatives/', 'Navigation', 'P2', A, F)
add('HFN-HOME-024', 'Home', '', 'App store badges', 'Play Store / App Store badges open app link in NEW TAB', '1. Click each badge', '-', 'heartfulness.app.link (or store page); tab closed', 'New Tab', 'P2', A, F)
add('HFN-HOME-025', 'Home', '', '"JOIN OUR TEAM"', 'Opens Volunteer page', '1. Click JOIN OUR TEAM', '-', '/in-en/volunteer/, heading "Want to be a part of our team?"', 'Navigation', 'P1', A, F)
add('HFN-HOME-026', 'Home', '', 'FAQ accordion', 'Each of the 4 FAQs expands and collapses', '1. Click each question twice', '4 questions', 'aria-expanded toggles false -> true -> false; answer shown', 'Functional', 'P2', A, F)
add('HFN-HOME-027', 'Home', '', 'Cookie banner', 'Cookie banner Accept hides banner and persists', '1. Fresh session\n2. Click Accept\n3. Reload', '-', 'Banner hidden after Accept and after reload', 'Functional', 'P3', M, '')
add('HFN-HOME-028', 'Home', '', 'Performance', 'Home loads within acceptable time', '1. Measure LCP with Lighthouse', '-', 'LCP < 2.5 s (desktop)', 'Non-functional', 'P3', M, '')

# ---------------- Footer ----------------
F = '03_Footer.spec.js'
add('HFN-FTR-000', 'Footer', '', 'Footer sections', 'Footer shows Social, Useful Links, Insights, Subscriptions', '1. Scroll to footer', '-', 'All 4 section headings visible', 'UI', 'P2', A, F)
for i, (n, u) in enumerate([('LinkedIn', 'linkedin.com'), ('Facebook', 'facebook.com'), ('Twitter / X', 'twitter.com / x.com'), ('Instagram', 'instagram.com'), ('Whatsapp', 'whatsapp.com/channel')], 1):
    add(f'HFN-FTR-00{i}', 'Footer', '', f'Social - {n}', f'{n} icon opens in NEW TAB', f'1. Click {n}\n2. Validate URL, close tab', '-', f'{u}; tab closed; continue on in-en', 'New Tab', 'P3', A, F)
for i, (n, u, nt) in enumerate([('Daaji', 'daaji.org', 1), ('Kanha', 'heartfulness.org/kanha', 1), ('Trainers', 'heartspots', 1), ('Donate', 'contributions.heartfulness.org/in-en', 1),
                                ('Heartfulness Research', 'heartfulness.org/research', 1), ('Heartfulness Magazine', 'heartfulnessmagazine.com', 1), ('Vraj Vaibhav Abhiyan', 'vrajvaibhav.org', 1),
                                ('Heartfulness Celebrations', '/in-en/celebrations/', 1), ('Abhyasi Bulletin', 'subscriptions/abhyasi-bulletin', 1), ('One Beautiful Thought', 'subscriptions/one-beautiful-thought', 1),
                                ('Daily Reflection', 'subscriptions/daily-reflections', 1), ('Whispers', 'subscriptions/whispers', 1), ('Terms', '/in-en/terms', 0), ('Privacy', '/in-en/privacy-policy', 0), ('Refund Policy', '/in-en/refund-policy/', 0)], 6):
    add(f'HFN-FTR-{i:03d}', 'Footer', '', f'Footer link - {n}', f'"{n}" ' + ('opens in NEW TAB' if nt else 'opens in same tab'), f'1. Click "{n}"' + ('\n2. Validate URL, close tab' if nt else ''), '-', u + ('; tab closed' if nt else ''), 'New Tab' if nt else 'Navigation', 'P3', A, F)

# ---------------- Language ----------------
F = '01_Header.spec.js'
add('HFN-LANG-001', 'Language selector', '', 'Region dialog', 'Dialog lists Asia Pacific, Europe, Africa, Global and all locales', '1. Click ENGLISH', '-', '4 regions and 16 locale buttons visible', 'UI', 'P2', A, F)
add('HFN-LANG-002', 'Language selector', '', 'Close dialog', 'Escape closes dialog without changing locale', '1. Open dialog\n2. Press Escape', '-', 'Dialog closed; still on /in-en/', 'Functional', 'P3', A, F)
for i, (lbl, url) in enumerate([('English', '/in-en/'), ('हिंदी', '/in-hi/'), ('मराठी', '/in-mr/'), ('JP', '/jp/'), ('SG', '/sg/'), ('తెలుగు', '/in-tl/'), ('UK', 'heartfulness.uk'), ('LV', '/lv/'), ('UA', '/ua/'), ('SI', '/si/'), ('RU', '/ru/'), ('RO', '/ro/'), ('NO-EN', '/no-en/'), ('NO-NO', '/no-no/'), ('KE', '/ke/'), ('US', '/us/')], 3):
    add(f'HFN-LANG-{i:03d}', 'Language selector', '', f'Locale {lbl}', f'Selecting "{lbl}" loads the matching site', f'1. Click ENGLISH\n2. Click "{lbl}"', lbl, f'Destination {url}', 'Navigation', 'P2', A, F)

# ---------------- Sign In ----------------
F = '04_SignIn.spec.js'
add('HFN-AUTH-001', 'Sign In', '', 'Signin with Email', 'Opens auth page with redirect back to in-en', '1. Sign In > Signin with Email', '-', 'hfnauth.heartfulness.org; redirect_uri = /in-en/', 'Navigation', 'P1', A, F)
add('HFN-AUTH-002', 'Sign In', '', 'E-mail sign-in page', 'All controls displayed', '1. Open e-mail sign-in', '-', 'Email ID*, Password, Show password, Forgot Password?, Google, Phone, Apple, Sign Up', 'UI', 'P1', A, F)
add('HFN-AUTH-003', 'Sign In', '', 'Show password', 'Password masked; eye icon reveals it', '1. Type password\n2. Click eye icon', 'Secret@123', 'Field type password -> text', 'Functional', 'P2', A, F, 'OBS-02')
add('HFN-AUTH-004', 'Sign In', '', 'Empty credentials', 'Cannot sign in with empty fields', '1. Click Sign In with blank fields', '(blank)', 'Stays on auth page; validation shown', 'Validation', 'P1', A, F)
add('HFN-AUTH-005', 'Sign In', '', 'Unregistered e-mail', 'Shows invalid credentials error', '1. Enter unknown e-mail + password\n2. Submit', 'no.such.user.hfn.qa@example.com', 'Error "Invalid username or password"; stays on auth page', 'Negative', 'P1', A, F)
add('HFN-AUTH-006', 'Sign In', '', 'Wrong password', 'Registered e-mail + wrong password shows error', '1. Enter valid e-mail + wrong password', 'HFN_EMAIL / wrong password', 'Error shown; not signed in', 'Negative', 'P1', AC, F)
add('HFN-AUTH-007', 'Sign In', '', 'Malformed e-mail', 'Malformed e-mail is not accepted', '1. Enter "abc@"', 'abc@', 'Not signed in', 'Validation', 'P2', A, F)
add('HFN-AUTH-008', 'Sign In', '', 'Valid login', 'Valid credentials sign in and return to in-en', '1. Enter valid credentials\n2. Submit', 'HFN_EMAIL / HFN_PASSWORD (.env)', 'Redirected to /in-en/; Sign In button replaced by profile', 'Functional', 'P1', AC, F)
add('HFN-AUTH-009', 'Sign In', '', 'Forgot Password?', 'Opens reset-password page', '1. Click Forgot Password?', '-', 'Reset page with e-mail field', 'Navigation', 'P2', A, F)
add('HFN-AUTH-010', 'Sign In', '', 'Sign Up', 'Opens registration page', '1. Click Sign Up', '-', 'Registration page', 'Navigation', 'P2', A, F)
add('HFN-AUTH-011', 'Sign In', '', 'Signin with Google', 'Redirects to Google', '1. Click Signin with Google', '-', 'accounts.google.com', 'Navigation', 'P2', A, F)
add('HFN-AUTH-012', 'Sign In', '', 'Signin with Apple', 'Redirects to Apple', '1. Click Signin with Apple', '-', 'appleid.apple.com', 'Navigation', 'P2', A, F)
add('HFN-AUTH-013', 'Sign In', '', 'Signin with Phone', 'Shows phone, country code and OTP fields', '1. Sign In > Signin with Phone', '-', 'Phone number, India +91, Verification code', 'UI', 'P1', A, F)
add('HFN-AUTH-014', 'Sign In', '', 'Switch phone -> e-mail', 'Switching to e-mail sign-in works', '1. On phone page click Signin with Email', '-', 'E-mail form shown', 'Navigation', 'P3', A, F)
add('HFN-AUTH-015', 'Sign In', '', 'Phone field', 'Phone field rejects letters', '1. Type "abc12"', 'abc12', 'Letters not accepted', 'Validation', 'P2', AK, F, 'DEF-013')
add('HFN-AUTH-016', 'Sign In', '', 'Phone OTP', 'Valid phone receives OTP; wrong / expired OTP rejected; resend timer', '1. Enter registered phone\n2. Request OTP\n3. Enter wrong OTP, then correct OTP', 'Registered phone', 'Wrong OTP error; correct OTP signs in', 'Functional', 'P1', M, '', 'Needs real phone')
add('HFN-AUTH-017', 'Sign In', '', 'Sign out', 'Signed-in user can sign out', '1. Sign in\n2. Profile > Sign out', '-', 'Sign In button shown again; session cleared', 'Functional', 'P1', M, '')
add('HFN-AUTH-018', 'Sign In', '', 'Brute force', 'Account locks / throttles after repeated failures', '1. Enter wrong password 5+ times', '-', 'Temporary lock or captcha', 'Security', 'P2', M, '')

# ---------------- Connect With Us ----------------
F = '06_ConnectWithUs.spec.js'
add('HFN-CWU-001', 'Connect With Us', 'connect-with-us/', 'General tab', 'Page loads with General tab and all fields', '1. Open page', '-', 'First/Last Name, Email, Phone, Country, Gender (Male/Female/Others), Message, consent, reCAPTCHA, SUBMIT', 'UI', 'P1', A, F)
add('HFN-CWU-002', 'Connect With Us', 'connect-with-us/', 'Technical tab', 'Technical tab shows Address and Comments', '1. Click Technical', '-', 'First/Last Name, Email, Phone, Address, Comments; no Country/Gender', 'Functional', 'P1', A, F)
add('HFN-CWU-003', 'Connect With Us', 'connect-with-us/', 'Tab switch', 'Switching back to General restores its fields', '1. Technical\n2. General', '-', 'Gender visible again', 'Functional', 'P3', A, F)
add('HFN-CWU-004', 'Connect With Us', 'connect-with-us/', 'Country dropdown', 'Lists >100 countries and selection works', '1. Open Country\n2. Select India', 'India', '166 options; India shown as selected', 'Functional', 'P2', A, F)
add('HFN-CWU-005', 'Connect With Us', 'connect-with-us/', 'Country dropdown', 'Operable with keyboard', '1. Focus Country\n2. ArrowDown, Enter', '-', 'First option (Albania) selected', 'Accessibility', 'P3', A, F)
add('HFN-CWU-006', 'Connect With Us', 'connect-with-us/', 'Phone dial-code picker', 'Changing flag changes dial code', '1. Click flag\n2. Choose United States', 'US', 'Phone value starts with +1', 'Functional', 'P3', A, F)
add('HFN-CWU-007', 'Connect With Us', 'connect-with-us/', 'Gender radios', 'Radios are mutually exclusive', '1. Select Male then Female', '-', 'Only Female checked', 'Functional', 'P3', A, F)
add('HFN-CWU-008', 'Connect With Us', 'connect-with-us/', 'Consent checkbox', 'Checkbox toggles', '1. Check, then uncheck', '-', 'State toggles', 'Functional', 'P3', A, F)
add('HFN-CWU-010', 'Connect With Us', 'connect-with-us/', 'General - empty submit', 'All mandatory fields show "This field is required"', '1. Click SUBMIT on empty form', '(blank)', '8 required errors (First, Last, Email, Phone, Country, Gender, Consent, reCAPTCHA); stays on page', 'Validation', 'P1', A, F)
add('HFN-CWU-011', 'Connect With Us', 'connect-with-us/', 'General - per-field mandatory check', 'Filling ONE field removes exactly its own error (one test per field)', '1. Submit empty\n2. Fill one field\n3. Submit', 'First Name, Last Name, Email, Phone, Country, Gender, Consent', 'Required-error count drops by exactly 1', 'Validation', 'P1', A, F)
add('HFN-CWU-011b', 'Connect With Us', 'connect-with-us/', 'General - all fields but reCAPTCHA', 'Only reCAPTCHA error remains', '1. Fill all fields\n2. Submit without reCAPTCHA', 'valid data', 'Exactly 1 required error (reCAPTCHA)', 'Validation', 'P1', A, F)
add('HFN-CWU-011c', 'Connect With Us', 'connect-with-us/', 'General - Message', 'Message is optional on General tab', '1. Submit empty\n2. Fill Message only', 'text', 'Error count unchanged (Message not mandatory)', 'Validation', 'P3', A, F, 'OBS-01')
add('HFN-CWU-012', 'Connect With Us', 'connect-with-us/', 'Email format', 'Invalid e-mails rejected (one test per value)', '1. Enter value\n2. Submit', 'plainaddress | abc@ | @domain.com | abc@@domain.com | abc def@domain.com', '"Please enter a valid email id"', 'Validation', 'P1', A, F)
add('HFN-CWU-012b', 'Connect With Us', 'connect-with-us/', 'Email format', 'Consecutive dots in domain rejected', '1. Enter abc@domain..com', 'abc@domain..com', '"Please enter a valid email id"', 'Validation', 'P3', AK, F, 'DEF-010')
add('HFN-CWU-013', 'Connect With Us', 'connect-with-us/', 'Email format', 'Valid e-mail (plus-tag, multi-level TLD) accepted', '1. Enter valid e-mail', 'qa.automation+hfn@example.co.in', 'No e-mail error', 'Validation', 'P2', A, F)
add('HFN-CWU-014', 'Connect With Us', 'connect-with-us/', 'First Name', 'Invalid first names rejected (one test per value)', '1. Enter value\n2. Submit', '12345 | @@##$$ | (spaces) | Test123 | Test@QA', '"Please enter a valid First Name." / required', 'Validation', 'P1', A, F)
add('HFN-CWU-015', 'Connect With Us', 'connect-with-us/', 'Last Name', 'Digits / symbols rejected', '1. Enter 99@@', '99@@', '"Please enter a valid Last Name."', 'Validation', 'P2', A, F)
add('HFN-CWU-016', 'Connect With Us', 'connect-with-us/', 'First Name', "Names with hyphen / apostrophe accepted", "1. Enter Mary-Ann O'Neil", "Mary-Ann O'Neil", 'No name error', 'Validation', 'P2', AK, F, 'DEF-011')
add('HFN-CWU-017', 'Connect With Us', 'connect-with-us/', 'Phone', 'Too-short phone number rejected', '1. Enter 12', '12', 'Phone validation error', 'Validation', 'P2', AK, F, 'DEF-009')
add('HFN-CWU-018', 'Connect With Us', 'connect-with-us/', 'Phone', 'Letters ignored in phone', '1. Type abcxyz', 'abcxyz', 'No letters in field', 'Validation', 'P2', A, F)
add('HFN-CWU-019', 'Connect With Us', 'connect-with-us/', 'Whitespace', 'Spaces-only in mandatory text fields treated as empty', '1. Enter spaces in Last Name\n2. Submit', '(5 spaces)', 'Error shown', 'Validation', 'P2', A, F)
add('HFN-CWU-020', 'Connect With Us', 'connect-with-us/', 'reCAPTCHA', 'Submit without reCAPTCHA does not submit', '1. Fill all fields\n2. Submit', 'valid data', 'Stays on form; no success message', 'Negative', 'P1', A, F)
add('HFN-CWU-021', 'Connect With Us', 'connect-with-us/', 'Technical - empty submit', 'Required errors on Technical tab', '1. Technical\n2. Submit empty', '(blank)', '>= 6 required errors', 'Validation', 'P1', A, F)
add('HFN-CWU-022', 'Connect With Us', 'connect-with-us/', 'Technical - formats', 'Invalid e-mail and name rejected', '1. Enter abc@ and 12@@', 'abc@, 12@@', 'Email and First Name errors', 'Validation', 'P1', A, F)
add('HFN-CWU-023', 'Connect With Us', 'connect-with-us/', 'Technical - Address/Comments', 'Address and Comments are mandatory', '1. Submit empty\n2. Fill Address + Comments', 'text', 'Error count drops by 2', 'Validation', 'P2', A, F)
add('HFN-CWU-024', 'Connect With Us', 'connect-with-us/', 'Positive submission - General', 'Valid General enquiry is submitted', '1. Fill all fields\n2. Solve reCAPTCHA\n3. Submit', 'valid data', 'Success message; e-mail received by info@ team', 'Functional', 'P1', M, '', 'reCAPTCHA blocks automation; run on staging with test key')
add('HFN-CWU-025', 'Connect With Us', 'connect-with-us/', 'Positive submission - Technical', 'Valid Technical enquiry is submitted', 'As CWU-024 on Technical tab', 'valid data', 'Success message', 'Functional', 'P1', M, '', 'reCAPTCHA')
add('HFN-CWU-026', 'Connect With Us', 'connect-with-us/', 'Field length', 'Very long input (500+ chars) handled', '1. Paste 500 chars into Name / Message', '500 chars', 'Truncated or validated; no layout break', 'Boundary', 'P3', M, '')
add('HFN-CWU-027', 'Connect With Us', 'connect-with-us/', 'Security', 'HTML/script input is sanitised', '1. Enter <script>alert(1)</script> in Message\n2. Submit (staging)', '<script>alert(1)</script>', 'No script execution; stored safely', 'Security', 'P2', M, '')
add('HFN-CWU-030', 'Connect With Us', 'connect-with-us/', 'Phone numbers', 'Toll-free / phone numbers are tel: links', '1. Inspect links', '1 800 121 3492, 1 844 879 4327, +91 78710 77888', 'href starts with tel:', 'Functional', 'P3', A, F)
add('HFN-CWU-031', 'Connect With Us', 'connect-with-us/', 'E-mail addresses', 'E-mails are mailto: links', '1. Inspect links', 'info@, spain@, latin@heartfulness.org', 'href mailto:', 'Functional', 'P3', A, F)
add('HFN-CWU-032', 'Connect With Us', 'connect-with-us/', 'WhatsApp numbers', 'Each WhatsApp number opens wa.me in NEW TAB', '1. Click each number\n2. Validate URL, close', '+91 63033 77899, +91 76800 34926, +1 470-260-9617', 'wa.me/<number>; tab closed', 'New Tab', 'P3', A, F)
add('HFN-CWU-033', 'Connect With Us', 'connect-with-us/', 'Consent links locale', 'Terms of Use link stays on in-en', '1. Inspect link', '-', 'href /in-en/terms', 'Navigation', 'P3', AK, F, 'DEF-004')
add('HFN-CWU-034', 'Connect With Us', 'connect-with-us/', 'Consent links', 'Terms / Privacy open in NEW TAB', '1. Click each\n2. Validate URL, close', '-', 'terms / privacy-policy page', 'New Tab', 'P3', A, F)

# ---------------- About ----------------
F = '05_About.spec.js'
add('HFN-ABT-001', 'About', 'about-heartfulness/', 'Who We Are', 'Sections displayed', '1. Open page', '-', 'What is Heartfulness?, Origins, The Four Guides', 'UI', 'P2', A, F)
add('HFN-ABT-002', 'About', 'about-heartfulness/', 'Four Guides carousel', 'Dots switch guides', '1. Click dots 2,3,4,1', '-', 'Active dot changes', 'Functional', 'P3', A, F)
for i, (n, s) in enumerate([('Lalaji', 'lalaji'), ('Babuji', 'babuji'), ('Chariji', 'chariji'), ('Daaji', 'kamlesh-d-patel')], 3):
    add(f'HFN-ABT-00{i}', 'About', 'about-heartfulness/', f'Read More - {n}', f'Read More opens {n} page', '1. Click Read More', '-', f'/in-en/{s}/ with guide heading', 'Navigation', 'P2', A, F)
add('HFN-ABT-010', 'About', 'lalaji/', 'Guide pages', 'Each guide page loads (HTTP 200) with heading', '1. Open each guide page', 'lalaji, babuji, chariji, kamlesh-d-patel', 'HTTP 200; heading visible', 'Smoke', 'P2', A, F)
add('HFN-ABT-011', 'About', 'babuji/', 'BACK / PREVIOUS / NEXT', 'Navigation buttons stay on in-en', '1. Inspect BACK/PREVIOUS/NEXT', '-', 'All hrefs under /in-en/', 'Navigation', 'P2', AK, F, 'DEF-005 (Lalaji passes)')
add('HFN-ABT-012', 'About', 'lalaji/', 'NEXT', 'NEXT goes to next guide (Lalaji > Babuji > Chariji > Daaji > Lalaji)', '1. Click NEXT on each page', '-', 'Next guide page opens', 'Navigation', 'P2', A, F)
add('HFN-ABT-013', 'About', 'kamlesh-d-patel/', 'daaji.org link', 'Opens daaji.org in NEW TAB', '1. Click link', '-', 'daaji.org; tab closed', 'New Tab', 'P3', A, F)

# ---------------- Volunteer ----------------
F = '07_Volunteer.spec.js'
add('HFN-VOL-001', 'Volunteer', 'volunteer/', 'Form layout', 'Heading and all fields displayed', '1. Open page', '-', 'Name, Email, Phone, Age Group, Interest department, consent, reCAPTCHA, SUBMIT', 'UI', 'P1', A, F)
add('HFN-VOL-002', 'Volunteer', 'volunteer/', 'Age Group dropdown', 'Lists age bands and selection works', '1. Open Age Group\n2. Select 30 - 34', '30 - 34', 'Bands from "10 - 14"; selection shown', 'Functional', 'P2', A, F)
add('HFN-VOL-003', 'Volunteer', 'volunteer/', 'Empty submit', 'Banner + required errors', '1. Submit empty', '(blank)', '"Please fill the below form" + required errors on all mandatory fields', 'Validation', 'P1', A, F)
add('HFN-VOL-004', 'Volunteer', 'volunteer/', 'Per-field mandatory check', 'Filling ONE field removes its own error (one test per field)', '1. Submit empty\n2. Fill one field\n3. Submit', 'Name, Email, Phone, Age Group, Department, Consent', 'Error count drops by exactly 1', 'Validation', 'P1', A, F)
add('HFN-VOL-005', 'Volunteer', 'volunteer/', 'Email format', 'Invalid e-mails rejected', '1. Enter value\n2. Submit', 'plainaddress | abc@ | @domain.com | abc def@x.com', '"Please enter a valid email id"', 'Validation', 'P1', A, F)
add('HFN-VOL-006', 'Volunteer', 'volunteer/', 'Name format', 'Invalid names rejected', '1. Enter value\n2. Submit', '12345 | @@## | (spaces)', '"Please enter a valid Name." / required', 'Validation', 'P1', A, F)
add('HFN-VOL-007', 'Volunteer', 'volunteer/', 'reCAPTCHA', 'All fields but reCAPTCHA -> only reCAPTCHA error', '1. Fill all\n2. Submit', 'valid data', '1 required error; stays on page', 'Validation', 'P1', A, F)
add('HFN-VOL-008', 'Volunteer', 'volunteer/', 'Consent links', 'Terms / Privacy open in NEW TAB', '1. Click each', '-', 'terms / privacy-policy; tab closed', 'New Tab', 'P3', A, F)
add('HFN-VOL-009', 'Volunteer', 'volunteer/', 'Consent links locale', 'Terms link stays on in-en', '1. Inspect', '-', '/in-en/terms', 'Navigation', 'P3', AK, F, 'DEF-004')
add('HFN-VOL-010', 'Volunteer', 'volunteer/', 'Positive submission', 'Valid volunteer application submitted', '1. Fill all\n2. Solve reCAPTCHA\n3. Submit', 'valid data', 'Success message; record created', 'Functional', 'P1', M, '', 'reCAPTCHA')

# ---------------- Masterclass ----------------
F = '08_Masterclass.spec.js'
add('HFN-MC-001', 'Masterclass', 'masterclass/', 'Page sections', 'All sections shown', '1. Open page', '-', 'Schedule, Registration, The guide book, Meet Daaji, Questions, Contact Info', 'UI', 'P2', A, F)
add('HFN-MC-002', 'Masterclass', 'masterclass/', 'Read more', 'Scrolls to #one anchor', '1. Click Read more', '-', 'URL ends #one', 'Functional', 'P3', A, F)
add('HFN-MC-003', 'Masterclass', 'masterclass/', 'SELECT YOUR LANGUAGE', 'Each day\'s language button is clickable', '1. Click each SELECT YOUR LANGUAGE', '-', 'Language options / video open', 'Functional', 'P2', A, F)
add('HFN-MC-004', 'Masterclass', 'masterclass/', 'Registration - empty submit', 'Required errors shown', '1. Submit empty', '(blank)', 'Name, Email, consent/reCAPTCHA required', 'Validation', 'P1', A, F)
add('HFN-MC-005', 'Masterclass', 'masterclass/', 'Registration - fields', 'Name and Email errors clear when filled', '1. Submit empty\n2. Fill Name+Email', 'valid', 'Error count drops by 2', 'Validation', 'P1', A, F)
add('HFN-MC-006', 'Masterclass', 'masterclass/', 'Registration - email', 'Invalid e-mail rejected', '1. Enter abc@', 'abc@', '"Please enter a valid email id"', 'Validation', 'P1', A, F)
add('HFN-MC-007', 'Masterclass', 'masterclass/', 'Registration - name message', 'Invalid name shows a readable message', '1. Enter 12@@', '12@@', '"Please enter a valid Name."', 'Validation', 'P3', AK, F, 'DEF-006')
add('HFN-MC-008', 'Masterclass', 'masterclass/', 'Currently practicing checkbox', 'Checkbox toggles', '1. Check / uncheck', '-', 'State toggles', 'Functional', 'P3', A, F)
add('HFN-MC-009', 'Masterclass', 'masterclass/', 'Labels', 'Labels are spelled correctly', '1. Inspect labels', '-', 'No "Enter you Email" typo', 'UI', 'P3', AK, F, 'DEF-007')
add('HFN-MC-010', 'Masterclass', 'masterclass/', 'Question form - empty submit', 'Required errors shown', '1. Submit empty', '(blank)', 'Question, Name, Email, Country, consent required', 'Validation', 'P1', A, F)
add('HFN-MC-011', 'Masterclass', 'masterclass/', 'Question form - fields', 'Each field clears its error when filled', '1. Fill Question, Name, Email, Country one by one', 'valid', 'Error count decreases each step', 'Validation', 'P1', A, F)
add('HFN-MC-012', 'Masterclass', 'masterclass/', 'Question form - email', 'Invalid e-mail rejected', '1. Enter abc@', 'abc@', '"Please enter a valid email id"', 'Validation', 'P1', A, F)
add('HFN-MC-013', 'Masterclass', 'masterclass/', 'Terms / Privacy', 'Open in NEW TAB', '1. Click each', '-', 'terms / privacy page; tab closed', 'New Tab', 'P3', A, F)
add('HFN-MC-014', 'Masterclass', 'masterclass/', 'Guide book link', 'Opens The Heartfulness Way in NEW TAB', '1. Click link', '-', 'theheartfulnessway.com -> heartfulness.org/books/...; tab closed', 'New Tab', 'P3', A, F)
add('HFN-MC-015', 'Masterclass', 'masterclass/', 'Contact e-mail', 'mailto link', '1. Inspect', '-', 'mailto:masterclass@heartfulness.org', 'Functional', 'P3', A, F)
add('HFN-MC-016', 'Masterclass', 'masterclass/', 'Positive submission', 'Registration / question submitted', '1. Fill valid data\n2. Solve reCAPTCHA\n3. Submit', 'valid data', 'Success message; confirmation e-mail', 'Functional', 'P1', M, '', 'reCAPTCHA')

# ---------------- Practices ----------------
F = '09_Practices.spec.js'
add('HFN-PRC-001', 'Practices', 'heartfulness-practices/', 'Page sections', 'Four practices, prayer and trainer sections', '1. Open page', '-', 'Relaxation, Meditation, Cleaning, Inner connect, Universal prayer, Find a trainer', 'UI', 'P1', A, F)
add('HFN-PRC-002', 'Practices', 'heartfulness-practices/', 'LISTEN AUDIO (x4)', 'Audio loads and PLAYS for each practice', '1. Click LISTEN AUDIO in each section\n2. Press Play\n3. Wait 2-3 s', 'Relaxation, Meditation, Cleaning, Inner connect', 'Audio file reachable (HTTP 200/206) and playback time advances (audio is playing)', 'Functional', 'P1', A, F)
add('HFN-PRC-003', 'Practices', 'heartfulness-practices/', 'Video player (x4)', 'Video opens and PLAYS for each practice', '1. Click Open video player\n2. Press Play in the YouTube player\n3. Wait 2-3 s', '-', 'YouTube video time advances (video is playing)', 'Functional', 'P1', A, F)
add('HFN-PRC-004', 'Practices', 'heartfulness-practices/', 'Universal prayer Read More', 'Opens Universal Prayer page', '1. Click Read More', '-', '/in-en/universal-prayer/', 'Navigation', 'P2', A, F)
add('HFN-PRC-005', 'Practices', 'heartfulness-practices/', 'Find a trainer CLICK HERE', 'Stays on in-en locale', '1. Inspect', '-', '/in-en/heartspots/', 'Navigation', 'P2', AK, F, 'DEF-003')
add('HFN-PRC-006', 'Practices', 'heartfulness-practices/', 'Find a trainer CLICK HERE', 'Opens heartspots in NEW TAB', '1. Click\n2. Validate, close', '-', 'heartspots page; tab closed', 'New Tab', 'P2', A, F)
add('HFN-PRC-007', 'Practices', 'heartfulness-practices/', 'Audio player controls', 'Play / pause / seek / volume work; audio plays to end', '1. Play audio\n2. Pause, seek, volume', '-', 'Controls respond; audio audible', 'Functional', 'P2', M, '', 'Audio output check')
add('HFN-PRC-010', 'Practices', 'universal-prayer/', 'Universal Prayer page', 'Prayer text and multi-language section', '1. Open page', '-', 'Headings visible', 'UI', 'P2', A, F)
add('HFN-PRC-011', 'Practices', 'universal-prayer/', 'LISTEN AUDIO', 'Prayer audio loads and PLAYS', '1. Click LISTEN AUDIO\n2. Press Play', '-', 'Audio reachable and playback time advances', 'Functional', 'P2', A, F)
add('HFN-PRC-012', 'Practices', 'universal-prayer/', 'VIEW PDF', 'Opens prayer PDF in NEW TAB', '1. Click VIEW PDF', '-', 'Universal_Prayer...pdf; tab closed', 'New Tab', 'P3', A, F)
add('HFN-PRC-020', 'Personal Trainer', 'meditate-online/', 'Guest view', 'Asks guest to sign in', '1. Open page logged out', '-', '"Sign in to Meditate Online" shown', 'UI', 'P1', A, F)
add('HFN-PRC-021', 'Personal Trainer', 'meditate-online/', 'Sign in button', 'Opens auth page', '1. Click Sign in', '-', 'hfnauth.heartfulness.org', 'Navigation', 'P1', A, F)
add('HFN-PRC-022', 'Personal Trainer', 'meditate-online/', 'Signed-in widget', 'Trainer widget shown after login', '1. Sign in\n2. Open page', 'HFN_EMAIL/PASSWORD', '"Meditate Now" and "Connect with a Trainer" shown; sign-in prompt gone', 'Functional', 'P1', AC, F)
add('HFN-PRC-023', 'Personal Trainer', 'meditate-online/', 'Connect with a trainer', 'Request a session, cancel with reason', '1. Sign in\n2. Connect with a trainer\n3. Cancel > Yes > Other reasons > Submit', '-', 'Request created then cancelled; feedback saved', 'Functional', 'P1', M, '', 'Creates real trainer request - run on staging')

# ---------------- Heartspots ----------------
F = '10_Heartspots.spec.js'
add('HFN-HS-001', 'Heartspots', 'heartspots/', 'Layout', 'Search, radius, unit, SEARCH, result tabs', '1. Open page', '-', 'All controls visible; unit KM', 'UI', 'P1', A, F)
add('HFN-HS-002', 'Heartspots', 'heartspots/', 'Location suggestions', 'Google place suggestions appear', '1. Type Hyderabad', 'Hyderabad', '"Hyderabad, Telangana, India" suggested', 'Functional', 'P1', A, F)
add('HFN-HS-003', 'Heartspots', 'heartspots/', 'Search', 'City search returns trainers/centres', '1. Select Chennai\n2. SEARCH', 'Chennai, Tamil Nadu, India', 'TRAINERS(n) + MEDITATION CENTERS(n) > 0', 'Functional', 'P1', A, F)
add('HFN-HS-004', 'Heartspots', 'heartspots/', 'Result tabs', 'Tabs switch lists', '1. Search\n2. Click tabs', '-', 'List switches', 'Functional', 'P2', A, F)
add('HFN-HS-005', 'Heartspots', 'heartspots/', 'Unit', 'KM / MILES switch', '1. Choose MILES', 'MILES', 'Unit shows MILES', 'Functional', 'P3', A, F)
add('HFN-HS-006', 'Heartspots', 'heartspots/', 'Radius', 'Numeric only', '1. Type abc, then 25', 'abc, 25', 'Letters rejected; 25 accepted', 'Validation', 'P2', A, F)
add('HFN-HS-007', 'Heartspots', 'heartspots/', 'Radius', 'Negative radius not accepted', '1. Enter -5\n2. SEARCH', '-5', 'Value >= 0', 'Validation', 'P3', A, F)
add('HFN-HS-008', 'Heartspots', 'heartspots/', 'Empty search', 'SEARCH without location does not crash', '1. Click SEARCH', '(blank)', 'No JS error; tabs remain', 'Negative', 'P2', A, F)
add('HFN-HS-009', 'Heartspots', 'heartspots/', 'Gibberish location', 'No suggestions', '1. Type zzqqxxyy', 'zzqqxxyy', 'No suggestions', 'Negative', 'P3', A, F)
add('HFN-HS-010', 'Heartspots', 'heartspots/', 'Trainer / centre card', 'Card shows name, distance, contact; map/directions open', '1. Search\n2. Open a card', '-', 'Details correct; directions open Google Maps', 'Functional', 'P2', M, '')

# ---------------- Initiatives ----------------
F = '11_Initiatives.spec.js'
add('HFN-INI-001', 'Initiatives', 'heartfulness-initiatives/', 'Sections', 'Hero and all sections present', '1. Open page', '-', 'All section headings', 'UI', 'P2', A, F)
add('HFN-INI-002', 'Initiatives', 'heartfulness-initiatives/', 'Category tabs (x4)', 'Each category jumps to its section', '1. Click each category', 'Deepen, Wellness, Programmes, Education', 'URL #row_...; section in viewport', 'Functional', 'P2', A, F)
add('HFN-INI-003', 'Initiatives', 'heartfulness-initiatives/', 'Search offerings', 'Filters cards', '1. Type Ayurveda', 'Ayurveda', 'Ayurveda shown; Hydroponics hidden', 'Functional', 'P2', A, F)
add('HFN-INI-004', 'Initiatives', 'heartfulness-initiatives/', 'Search offerings', 'No match empty state; clearing restores', '1. Type zzqqxx\n2. Clear', 'zzqqxx', 'Cards hidden then restored', 'Negative', 'P3', A, F)
add('HFN-INI-005', 'Initiatives', 'heartfulness-initiatives/', 'Connect to Self card', 'Links to working practices page', '1. Inspect link', '-', '/in-en/heartfulness-practices/', 'Navigation', 'P1', AK, F, 'DEF-001')
add('HFN-INI-006', 'Initiatives', 'heartfulness-initiatives/', 'Play video buttons', 'Video opens and PLAYS', '1. Click Play video\n2. Press Play', '-', 'Video time advances', 'Functional', 'P2', A, F)
add('HFN-INI-007', 'Initiatives', 'heartfulness-initiatives/', 'FAQ (x7)', 'Each FAQ toggles', '1. Click each question', '-', 'aria-expanded toggles; answer shown', 'Functional', 'P2', A, F)
add('HFN-INI-008', 'Initiatives', 'heartfulness-initiatives/', 'Explore retreats / Know more', 'Open in NEW TAB', '1. Click\n2. Validate, close', '-', '/in-en/retreat/, daaji.org/masterclass', 'New Tab', 'P3', A, F)
add('HFN-INI-009', 'Initiatives', 'heartfulness-initiatives/', 'Kaushalam Know more', 'Opens in-en Kaushalam in NEW TAB', '1. Click', '-', '/in-en/kaushalam/', 'New Tab', 'P3', A, F)
add('HFN-INI-010', 'Initiatives', 'heartfulness-initiatives/', 'Send an enquiry', 'mailto link', '1. Inspect', '-', 'mailto:info@heartfulness.org', 'Functional', 'P3', A, F)
add('HFN-INI-011', 'Initiatives', 'heartfulness-initiatives/', 'Offering cards', 'All offering links resolve (no new 4xx)', '1. Request each card URL', '~25 URLs', 'HTTP < 400 (known defects reported)', 'Link check', 'P2', A, F)

# ---------------- Events ----------------
F = '12_Events.spec.js'
add('HFN-EVT-001', 'Events', 'events/', 'Layout', 'Heading, filters, event cards', '1. Open page', '-', 'Search the City, SEARCH, Clear Filters, cards', 'UI', 'P1', A, F)
add('HFN-EVT-002', 'Events', 'events/', 'Language filter', 'Lists all languages', '1. Open Language', '-', '>=30 languages incl. English, Hindi, Tamil, Telugu, Marathi', 'Functional', 'P2', A, F)
add('HFN-EVT-003', 'Events', 'events/', 'Event type filter', 'All / Gathering / Workshop', '1. Open Type', '-', '3 options', 'Functional', 'P2', A, F)
add('HFN-EVT-004', 'Events', 'events/', 'Status filter', 'Active / All / Archive', '1. Open Status', '-', '3 options', 'Functional', 'P2', A, F)
add('HFN-EVT-005', 'Events', 'events/', 'Distance unit', 'KM / MILES', '1. Open unit', '-', '2 options', 'Functional', 'P3', A, F)
add('HFN-EVT-006', 'Events', 'events/', 'Language = Hindi + SEARCH', 'Filter applied', '1. Choose Hindi\n2. SEARCH', 'Hindi', 'Results or empty-state message', 'Functional', 'P1', A, F)
add('HFN-EVT-007', 'Events', 'events/', 'Status = Archive', 'Past events listed', '1. Choose Archive\n2. SEARCH', 'Archive', 'Cards shown', 'Functional', 'P2', A, F)
add('HFN-EVT-008', 'Events', 'events/', 'City search', 'City + SEARCH filters by location', '1. Type Hyderabad, pick suggestion\n2. SEARCH', 'Hyderabad, Telangana, India', 'Results or empty state', 'Functional', 'P1', A, F)
add('HFN-EVT-009', 'Events', 'events/', 'Clear Filters', 'Language and Status reset', '1. Set filters\n2. Clear Filters', '-', 'Language All, Status Active', 'Functional', 'P2', A, F, 'OBS-05 (a11y name "FILTER")')
add('HFN-EVT-009b', 'Events', 'events/', 'Clear Filters', 'Event Type resets to All', '1. Type Workshop\n2. Clear Filters', '-', 'Event Type shows "All"', 'Functional', 'P3', AK, F, 'DEF-016')
add('HFN-EVT-010', 'Events', 'events/', 'Radius', 'Numeric only', '1. Type abc', 'abc', 'Letters rejected', 'Validation', 'P3', A, F)
add('HFN-EVT-011', 'Events', 'events/', 'VIEW DETAILS', 'Opens event page in NEW TAB', '1. Click VIEW DETAILS\n2. Validate, close', '-', 'uepreg.heartfulness.org/event-detail; back on /in-en/events/', 'New Tab', 'P1', A, F)
add('HFN-EVT-012', 'Events', 'events/', 'Event registration', 'Register for an event end-to-end', '1. VIEW DETAILS\n2. Register with valid data', 'valid data', 'Registration confirmation', 'Functional', 'P1', M, '', 'Out of in-en scope (uepreg)')

# ---------------- Blogs ----------------
F = '13_Blogs.spec.js'
add('HFN-BLG-001', 'Blogs', 'heartfulness-blogs/', 'Listing', 'Heading, search, cards, pagination', '1. Open page', '-', 'All present', 'UI', 'P2', A, F)
add('HFN-BLG-002', 'Blogs', 'heartfulness-blogs/', 'Pagination', 'Page 2 different; Previous returns', '1. Click 2\n2. Click Previous', '-', 'Posts change and restore', 'Functional', 'P2', A, F)
add('HFN-BLG-003', 'Blogs', 'heartfulness-blogs/', 'Pagination Next', 'Next moves forward two pages', '1. Click Next 2 times', '-', 'Posts change each time', 'Functional', 'P3', A, F)
add('HFN-BLG-004', 'Blogs', 'heartfulness-blogs/', 'Search', 'Matching posts returned', '1. Search sleep', 'sleep', 'Sleep posts listed', 'Functional', 'P2', A, F)
add('HFN-BLG-005', 'Blogs', 'heartfulness-blogs/', 'Search no match', '"No Records Found"', '1. Search zzqqxx', 'zzqqxx', 'No Records Found', 'Negative', 'P2', A, F)
add('HFN-BLG-006', 'Blogs', 'heartfulness-blogs/', 'Search special chars', 'No break / XSS', '1. Search <script>…', '<script>alert(1)</script>%$#', 'Page intact; no JS error', 'Security', 'P2', A, F)
add('HFN-BLG-007', 'Blogs', 'heartfulness-blogs/', 'Post card', 'Opens post', '1. Click first card', '-', 'Post page with H1', 'Navigation', 'P2', A, F)
add('HFN-BLG-010', 'Blogs', 'from-self-discovery-to-self-assurance/', 'Post detail', 'Title, BACK, PREVIOUS/NEXT, Related Posts', '1. Open post', '-', 'All present', 'UI', 'P2', A, F)
add('HFN-BLG-011', 'Blogs', 'from-self-discovery-to-self-assurance/', 'BACK', 'Opens listing in NEW TAB', '1. Click BACK', '-', '/in-en/heartfulness-blogs/; tab closed', 'New Tab', 'P3', A, F)
add('HFN-BLG-012', 'Blogs', 'from-self-discovery-to-self-assurance/', 'PREVIOUS', 'Opens previous post in NEW TAB', '1. Click PREVIOUS', '-', 'Another in-en post; tab closed', 'New Tab', 'P3', A, F)
add('HFN-BLG-017', 'Blogs', 'from-self-discovery-to-self-assurance/', 'NEXT', 'Opens next post in NEW TAB', '1. Click NEXT', '-', 'Another in-en post; tab closed', 'New Tab', 'P3', A, F)
add('HFN-BLG-013', 'Blogs', 'from-self-discovery-to-self-assurance/', 'Related post', 'Opens related post', '1. Click related card', '-', '/in-en/the-importance-of-daily-meditation/', 'Navigation', 'P3', A, F)
add('HFN-BLG-021', 'Blogs', 'heartfulness-blogs/', 'Post (sample)', 'Sample post: page 1, first post', '1. Click first post on listing page 1', '-', 'Image & title link same post; post opens (HTTP < 400) with title, BACK, PREVIOUS/NEXT', 'Navigation', 'P2', A, F)
add('HFN-BLG-022', 'Blogs', 'heartfulness-blogs/', 'Post (sample)', 'Sample post: page 1, last post', '1. Click last post on listing page 1', '-', 'Image & title link same post; post opens (HTTP < 400) with title, BACK, PREVIOUS/NEXT', 'Navigation', 'P2', A, F)
add('HFN-BLG-023', 'Blogs', 'heartfulness-blogs/', 'Post (sample)', 'Sample post: page 2, first post', '1. Go to listing page 2\n2. Click first post', '-', 'Image & title link same post; post opens (HTTP < 400) with title, BACK, PREVIOUS/NEXT', 'Navigation', 'P2', A, F)
add('HFN-BLG-024', 'Blogs', 'heartfulness-blogs/', 'Post (sample)', 'Sample post: last page, first post', '1. Go to last listing page\n2. Click first post', '-', 'Image & title link same post; post opens (HTTP < 400) with title, BACK, PREVIOUS/NEXT', 'Navigation', 'P2', A, F)
add('HFN-BLG-030', 'Blogs', 'heartfulness-blogs/', 'All posts', 'Every post on every listing page loads', '1. Collect post links from every listing page\n2. Request each', '-', 'All HTTP < 400; image link = title link', 'Link check', 'P2', A, F)
add('HFN-BLG-014', 'Blogs', 'heartful-suggestions/', 'In-content magazine link', 'Link is absolute (no 404)', '1. Inspect link', '-', 'href starts with https://', 'Link check', 'P2', AK, F, 'DEF-002')
add('HFN-BLG-015', 'Blogs', 'how-meditation-helped-me-cope-with-a-heartbreak/', 'In-content /in/ links', 'In-content links resolve', '1. Request /in/ links in posts', '-', 'HTTP < 400', 'Link check', 'P2', AK, F, 'DEF-008')

# ---------------- Content pages ----------------
F = '14_ContentPages.spec.js'
add('HFN-OBT-001', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Layout', 'Heading, filters, search, thoughts', '1. Open page', '-', 'All present with dated thoughts', 'UI', 'P2', A, F)
add('HFN-OBT-002', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Ordering', 'Latest date first', '1. Read dates', '-', 'Descending dates', 'Functional', 'P2', A, F)
add('HFN-OBT-003', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Month filter', 'Changing month changes list', '1. Pick another month', '-', 'List updates', 'Functional', 'P3', A, F)
add('HFN-OBT-004', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Search', 'Filters by text', '1. Search meditate', 'meditate', 'Matching thoughts', 'Functional', 'P3', A, F)
add('HFN-OBT-005', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'SUBSCRIBE', 'Opens subscription in NEW TAB', '1. Click SUBSCRIBE', '-', 'subscriptions/one-beautiful-thought; tab closed', 'New Tab', 'P3', A, F)
add('HFN-OBT-006', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Back', 'Returns to home', '1. Click Back', '-', '/in-en/', 'Navigation', 'P3', A, F)
add('HFN-OBT-007', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Year / Language filters', 'Year and language filters change list', '1. Change year, language', '-', 'List updates; translated text', 'Functional', 'P3', M, '')
add('HFN-BHM-001', 'Bhandara Messages', 'bhandara-messages/', 'Layout', 'Heading, Year filter, search, cards', '1. Open page', '-', 'All present', 'UI', 'P2', A, F)
add('HFN-BHM-002', 'Bhandara Messages', 'bhandara-messages/', 'Title search', 'Narrows list', '1. Search zzqqxx', 'zzqqxx', 'Fewer cards', 'Functional', 'P3', A, F)
add('HFN-BHM-003', 'Bhandara Messages', 'bhandara-messages/', 'Year filter', 'Filters by year', '1. Pick a year', '-', 'List updates', 'Functional', 'P3', A, F)
add('HFN-BHM-004', 'Bhandara Messages', 'bhandara-messages/', 'VIEW DETAILS', 'Opens message detail (NEW TAB)', '1. Click VIEW DETAILS', '-', 'uepreg / detail page; tab closed', 'New Tab', 'P2', A, F)
add('HFN-CEL-001', 'Celebrations', 'celebrations/', 'Layout', 'Celebration, venue, travel, helpline sections', '1. Open page', '-', 'All headings', 'UI', 'P2', A, F)
add('HFN-CEL-002', 'Celebrations', 'celebrations/', 'Venue tabs', 'Kanha / Shahjahanpur switch', '1. Click tabs', '-', 'Content switches', 'Functional', 'P3', A, F)
add('HFN-CEL-003', 'Celebrations', 'celebrations/', 'Nearby tabs', 'Hotels / Airports / Cities switch', '1. Click tabs', '-', 'Content switches', 'Functional', 'P3', A, F)
add('HFN-CEL-004', 'Celebrations', 'celebrations/', 'How to reach accordions', 'Road / Car / Bus / Train / Air expand', '1. Click each', '-', 'aria-expanded true', 'Functional', 'P3', A, F)
add('HFN-CEL-005', 'Celebrations', 'celebrations/', 'Contribute', 'Opens donation in NEW TAB', '1. Click Contribute', '-', 'contributions.heartfulness.org/in-en/donate; tab closed', 'New Tab', 'P1', A, F)
add('HFN-CEL-006', 'Celebrations', 'celebrations/', 'Map links', 'Google Maps in NEW TAB', '1. Click venue links', '-', 'google.com/maps; tab closed', 'New Tab', 'P3', A, F)
add('HFN-CEL-007', 'Celebrations', 'celebrations/', 'Helpline', 'tel: / mailto: links', '1. Inspect', '-', 'tel: and mailto: hrefs', 'Functional', 'P3', A, F)
add('HFN-CEL-008', 'Celebrations', 'celebrations/', 'Select celebration', 'Dropdown opens', '1. Click selector', '-', 'Jan-2027 option visible', 'Functional', 'P3', A, F)
add('HFN-CEL-009', 'Celebrations', 'celebrations/', 'Hotel link', 'The Pearl opens in NEW TAB', '1. Click', '-', 'pearlhotel.in; tab closed', 'New Tab', 'P3', A, F)
add('HFN-RET-001', 'Retreat', 'retreat/', 'Layout', 'Registration, agenda, FAQ', '1. Open page', '-', 'Headings present', 'UI', 'P2', A, F)
add('HFN-RET-002', 'Retreat', 'retreat/', 'AGENDA + 15 FAQs', 'Every item expands', '1. Click each', '-', 'aria-expanded true', 'Functional', 'P2', A, F)
add('HFN-RET-003', 'Retreat', 'retreat/', 'Helpline', 'tel: link', '1. Inspect', '-', 'tel:1800 103 7726', 'Functional', 'P3', A, F)
add('HFN-RET-004', 'Retreat', 'retreat/', 'Register for retreat', 'Registration flow end-to-end', '1. Click register\n2. Fill form', 'valid data', 'Registration confirmation', 'Functional', 'P1', M, '')
add('HFN-KAU-001', 'Kaushalam', 'kaushalam/', 'Layout + testimonials', 'Sections and carousel', '1. Open page\n2. Next / Previous', '-', 'All sections; carousel moves', 'Functional', 'P3', A, F)
add('HFN-KAU-002', 'Kaushalam', 'kaushalam/', 'Download Brochure', 'PDF link opens in NEW TAB and file reachable', '1. Inspect / request PDF', '-', 'target=_blank; HTTP 200', 'New Tab', 'P3', A, F)
add('HFN-KAU-003', 'Kaushalam', 'kaushalam/', 'Contact', 'tel / mailto', '1. Inspect', '-', 'mailto:kaushalam@...; tel:1800121...', 'Functional', 'P3', A, F)
add('HFN-LGL-001', 'Legal', 'terms/', 'Terms of Use', 'Page loads with numbered sections', '1. Open page', '-', 'HTTP 200; H1 Terms of Use; >=20 sections', 'Smoke', 'P3', A, F)
add('HFN-LGL-002', 'Legal', 'privacy-policy/', 'Privacy Policy', 'Page loads', '1. Open page', '-', 'HTTP 200; H1 Privacy & Cookie Policy', 'Smoke', 'P3', A, F)
add('HFN-LGL-003', 'Legal', 'refund-policy/', 'Refund Policy', 'Page loads', '1. Open page', '-', 'HTTP 200; H1 Refund Policy', 'Smoke', 'P3', A, F)

# ---------------- Page health / links ----------------
F = '15_SiteHealth_Links.spec.js'
add('HFN-SMK-001', 'Page health', '*', 'All in-en pages (31)', 'Each page returns 200 with title, heading, header and footer; no JS errors', '1. Open each page', '31 URLs', 'HTTP 200; title; H1/H2; footer; no page errors', 'Smoke', 'P1', A, F)
add('HFN-SMK-002', 'Page health', 'this-page-does-not-exist-qa/', '404 page', 'Unknown URL shows 404 page', '1. Open unknown URL', '-', 'HTTP 404; "Page Not Found"; Go Home link', 'Negative', 'P2', A, F)
add('HFN-SMK-003', 'Page health', 'this-page-does-not-exist-qa/', '404 Go Home', 'Go Home returns to in-en', '1. Inspect Go Home', '-', 'href /in-en/', 'Navigation', 'P3', AK, F, 'DEF-014')
add('HFN-SMK-004', 'Page health', '', 'HTTPS', 'HTTP redirects to HTTPS', '1. Request http://', '-', 'Final URL https; 200', 'Security', 'P2', A, F)
add('HFN-SMK-005', 'Page health', '', 'SEO meta', 'Description and og:title present', '1. Inspect head', '-', 'meta description; og:title', 'SEO', 'P3', A, F)
add('HFN-BRK-001', 'Broken links', '*', 'Outgoing links (8 pages)', 'No NEW broken links (known defects reported in annotation)', '1. Request every link', 'Home, Initiatives, Masterclass, Celebrations, Connect, 2 blogs, Daaji', 'HTTP < 400 except bot-protected hosts', 'Link check', 'P1', A, F)

# ---------------- Responsive ----------------
F = '16_Mobile.spec.js'
add('HFN-RSP-001', 'Responsive', '', 'Hamburger menu', 'Mobile menu shows all items', '1. iPhone 13 viewport\n2. Open menu', '-', 'About, Explore, Insights, Events, Donate', 'Responsive', 'P1', A, F)
add('HFN-RSP-002', 'Responsive', '', 'Mobile Explore > Individual Practice', 'Navigates to practices', '1. Open menu > Explore > Individual Practice', '-', '/in-en/heartfulness-practices (new tab on mobile)', 'Responsive', 'P2', A, F, 'OBS-03')
add('HFN-RSP-003', 'Responsive', '*', 'Layout (every crawled page)', 'Every page fits the phone screen', '1. iPhone 13 viewport\n2. Open each page, scroll to load lazy content', 'All pages of the crawl', 'No horizontal scroll; no image / video wider than the screen; mobile header (Open menu) and footer present', 'Responsive', 'P1', A, F)
add('HFN-RSP-004', 'Responsive', 'connect-with-us/', 'Mobile form', 'Validation on mobile', '1. Submit empty', '-', '>=7 required errors', 'Responsive', 'P2', A, F)
add('HFN-RSP-005', 'Responsive', '', 'Mobile FAQ', 'Accordion expands', '1. Tap FAQ', '-', 'aria-expanded true', 'Responsive', 'P3', A, F)
add('HFN-RSP-010', 'Responsive', '', 'Mobile menu links', 'Every hamburger-menu link opens the right page', '1. Open menu\n2. Expand About / Explore / Insights (and Insights > Books)\n3. Tap each link', 'All menu links incl. Events, Donate', 'Expected URL opens (new tab validated and closed)', 'Responsive', 'P1', A, F, 'Group Sessions: DEF-003')
add('HFN-RSP-011', 'Responsive', '', 'Mobile menu close', 'Menu closes with Close menu', '1. Open menu\n2. Tap Close menu', '-', 'Menu items hidden, Open menu visible', 'Responsive', 'P3', A, F)
add('HFN-RSP-012', 'Responsive', 'connect-with-us/', 'Mobile logo', 'Logo returns to home', '1. Open an inner page on mobile\n2. Tap the logo', '-', 'in-en home', 'Responsive', 'P2', A, F)
add('HFN-RSP-013', 'Responsive', '', 'Mobile search', 'Search icon opens site search with results', '1. Tap the search icon\n2. Search', 'meditation', 'Search box fits the screen; results listed', 'Responsive', 'P2', A, F)
add('HFN-RSP-014', 'Responsive', '', 'Mobile language selector', 'Language icon opens region dialog and switches site', '1. Tap the globe icon\n2. Pick another language', '-', '4 regions shown; selected site opens', 'Responsive', 'P2', A, F)
add('HFN-RSP-015', 'Responsive', '', 'Mobile Sign In', 'Sign In visible and tappable', '1. Check the header on mobile', '-', 'Sign In visible, enabled, inside the screen', 'Responsive', 'P2', A, F)
add('HFN-RSP-016', 'Responsive', '', 'Mobile header accessibility', 'Header icon buttons have an accessible name', '1. Inspect the globe and search icon buttons on mobile', '-', 'Each button has an accessible name (aria-label / text)', 'Accessibility', 'P3', AK, F, 'DEF-022')
add('HFN-RSP-020', 'Responsive', '', 'Mobile footer', 'Every footer link fits the screen and responds', '1. Scroll to the footer on mobile\n2. Check each link', 'All footer links', 'No link cut off; HTTP < 400', 'Responsive', 'P2', A, F)
add('HFN-RSP-030', 'Responsive', 'connect-with-us/', 'Mobile Connect With Us forms', 'Both tabs validate on empty submit', '1. Open each tab on mobile\n2. Submit empty', '-', 'Fields fit the screen; required errors shown; nothing sent', 'Responsive', 'P2', A, F)
add('HFN-RSP-031', 'Responsive', 'volunteer/', 'Mobile Volunteer form', 'Validates on empty submit', '1. Submit empty on mobile', '-', 'Fields fit the screen; required errors shown; nothing sent', 'Responsive', 'P2', A, F)
add('HFN-RSP-032', 'Responsive', 'masterclass/', 'Mobile Masterclass registration', 'Validates on empty submit', '1. Submit the registration form empty on mobile', '-', 'Fields fit the screen; required errors shown; nothing sent', 'Responsive', 'P2', A, F)
add('HFN-RSP-033', 'Responsive', 'masterclass/', 'Mobile Masterclass question form', 'Validates on empty submit', '1. Submit the question form empty on mobile', '-', 'Fields fit the screen; required errors shown; nothing sent', 'Responsive', 'P2', A, F)
add('HFN-RSP-034', 'Responsive', 'heartspots/', 'Mobile Heartspots', 'Search + Send a message pop-up', '1. Search Chennai on mobile\n2. Tap SEND A MESSAGE\n3. Submit empty', 'Chennai', 'Trainers found; pop-up fits the screen; consent error shown; nothing sent', 'Responsive', 'P2', A, F)
add('HFN-RSP-035', 'Responsive', 'events/', 'Mobile Events filters', 'FILTERS panel and language filter work', '1. Tap FILTERS\n2. Language = English\n3. SEARCH', 'English', 'Dropdowns fit the screen; events or empty state listed', 'Responsive', 'P2', A, F)
add('HFN-RSP-036', 'Responsive', 'events/', 'Mobile Events accessibility', 'FILTERS toggle announced by its own name', '1. Inspect the FILTERS toggle on mobile', '-', 'Accessible name = FILTERS', 'Accessibility', 'P3', AK, F, 'DEF-023')
add('HFN-RSP-037', 'Responsive', 'masterclass/', 'Mobile Masterclass languages', 'Language list opens and fits the screen', '1. Tap SELECT YOUR LANGUAGE on mobile', '-', '20+ language links, none cut off', 'Responsive', 'P2', A, F)
add('HFN-RSP-040', 'Responsive', 'heartfulness-practices/', 'Mobile audio', 'Practice audio plays on mobile', '1. Tap LISTEN AUDIO (Relaxation)', '-', 'Audio playback time advances', 'Media', 'P2', A, F)
add('HFN-RSP-041', 'Responsive', 'heartfulness-practices/', 'Mobile practice video', 'Practice video plays on mobile', '1. Open the Relaxation video', '-', 'Player fits the screen; playback time advances', 'Media', 'P2', A, F)
add('HFN-RSP-042', 'Responsive', '', 'Mobile home video', 'Home video plays on mobile', '1. Open a home video', '-', 'Player fits the screen; playback time advances', 'Media', 'P2', A, F)
add('HFN-RSP-006', 'Responsive', '', 'Tablet', 'Layout on iPad (768px) and landscape', '1. Open key pages at 768px', '-', 'No overlap / cut-off', 'Responsive', 'P3', M, '')
add('HFN-XBR-001', 'Cross-browser', '*', 'Firefox / WebKit', 'Run full suite on Firefox and WebKit projects', '1. npx playwright test tests/Heartfulness.org/in-en --project=firefox / webkit', '-', 'Same results as Chromium', 'Compatibility', 'P2', A, '', 'Use --project flag')
add('HFN-A11Y-001', 'Accessibility', '*', 'Axe scan', 'No critical WCAG 2.1 AA violations on key pages', '1. Run axe on each key page', '-', '0 critical / serious issues', 'Accessibility', 'P2', M, '', 'Candidate for @axe-core/playwright')

# --------------------------------------------------------------------------------------------
VALIDATIONS = [
    # Form, Field, Mandatory, Rule, Negative input(s), Expected message, TC
    ('Connect With Us - General', 'First Name', 'Yes', 'Letters only, not blank/spaces', '12345, @@##$$, Test123, Test@QA, (spaces)', 'Please enter a valid First Name.', 'HFN-CWU-011 / 014'),
    ('Connect With Us - General', 'First Name', 'Yes', "Should allow hyphen / apostrophe", "Mary-Ann O'Neil", 'Accepted (currently rejected - DEF-011)', 'HFN-CWU-016'),
    ('Connect With Us - General', 'Last Name', 'Yes', 'Letters only', '99@@, (spaces)', 'Please enter a valid Last Name.', 'HFN-CWU-011 / 015 / 019'),
    ('Connect With Us - General', 'Email address', 'Yes', 'Valid e-mail format', 'plainaddress, abc@, @domain.com, abc@@domain.com, abc def@domain.com, abc@domain..com', 'Please enter a valid email id', 'HFN-CWU-011 / 012 / 012b'),
    ('Connect With Us - General', 'Phone Number', 'Yes', 'Dial code + digits; min length', '12, abcxyz', 'Letters ignored; short number should error (DEF-009)', 'HFN-CWU-011 / 017 / 018'),
    ('Connect With Us - General', 'Select Country', 'Yes', 'Select one of 166', '(none)', 'This field is required', 'HFN-CWU-011'),
    ('Connect With Us - General', 'Gender', 'Yes', 'One of Male / Female / Others', '(none)', 'This field is required', 'HFN-CWU-007 / 011'),
    ('Connect With Us - General', 'Message', 'No', 'Free text', '(blank)', 'No error (optional - OBS-01)', 'HFN-CWU-011c'),
    ('Connect With Us - General', 'Consent checkbox', 'Yes', 'Must be checked', 'unchecked', 'This field is required', 'HFN-CWU-011'),
    ('Connect With Us - General', 'reCAPTCHA', 'Yes', 'Must be solved', 'unsolved', 'This field is required; no submission', 'HFN-CWU-011b / 020'),
    ('Connect With Us - Technical', 'First / Last Name, Email, Phone', 'Yes', 'As General tab', 'abc@, 12@@', 'Same messages as General', 'HFN-CWU-021 / 022'),
    ('Connect With Us - Technical', 'Address', 'Yes', 'Free text', '(blank)', 'This field is required', 'HFN-CWU-023'),
    ('Connect With Us - Technical', 'Comments', 'Yes', 'Free text', '(blank)', 'This field is required', 'HFN-CWU-023'),
    ('Volunteer', 'Name', 'Yes', 'Letters only', '12345, @@##, (spaces)', 'Please enter a valid Name.', 'HFN-VOL-004 / 006'),
    ('Volunteer', 'Email', 'Yes', 'Valid e-mail', 'plainaddress, abc@, @domain.com, abc def@x.com', 'Please enter a valid email id', 'HFN-VOL-004 / 005'),
    ('Volunteer', 'Phone Number', 'Yes', 'Dial code + digits', '(blank)', 'This field is required', 'HFN-VOL-004'),
    ('Volunteer', 'Age Group', 'Yes', 'Select band (10 - 14 ...)', '(none)', 'This field is required', 'HFN-VOL-002 / 004'),
    ('Volunteer', 'Interest department to volunteer', 'Yes', 'Free text', '(blank)', 'This field is required', 'HFN-VOL-004'),
    ('Volunteer', 'Consent + reCAPTCHA', 'Yes', 'Checked / solved', 'unchecked', 'This field is required; banner "Please fill the below form"', 'HFN-VOL-003 / 007'),
    ('Masterclass - Registration', 'Enter your Name', 'Yes', 'Letters only', '12@@', 'Please enter a valid Name. (shows "...valid Enter your Name." - DEF-006)', 'HFN-MC-005 / 007'),
    ('Masterclass - Registration', 'Enter your Email', 'Yes', 'Valid e-mail', 'abc@', 'Please enter a valid email id', 'HFN-MC-005 / 006'),
    ('Masterclass - Registration', 'Currently practicing / consent', 'Consent: Yes', 'Checkbox', 'unchecked', 'This field is required', 'HFN-MC-004 / 008'),
    ('Masterclass - Question', 'Question', 'Yes', 'Free text', '(blank)', 'This field is required', 'HFN-MC-010 / 011'),
    ('Masterclass - Question', 'Name / Email / Country', 'Yes', 'As above', 'abc@', 'Required / invalid email', 'HFN-MC-010 / 011 / 012'),
    ('Sign In - Email', 'Email ID / Password', 'Yes', 'Registered credentials', '(blank), abc@, unknown user, wrong password', 'Invalid username or password; not signed in', 'HFN-AUTH-004..007'),
    ('Sign In - Phone', 'Phone number', 'Yes', 'Digits only', 'abc12', 'Letters rejected (currently accepted - DEF-013)', 'HFN-AUTH-015'),
    ('Heartspots', 'Search Location', 'For results', 'Google place', 'zzqqxxyy, (blank)', 'No suggestions; no crash', 'HFN-HS-008 / 009'),
    ('Heartspots', 'Radius', 'No', 'Positive number', 'abc, -5', 'Letters rejected; value >= 0', 'HFN-HS-006 / 007'),
    ('Events', 'Search the City / Radius', 'No', 'Google place; number', 'abc', 'Letters rejected', 'HFN-EVT-008 / 010'),
    ('Blogs', 'Search', 'No', 'Free text', 'zzqqxx, <script>alert(1)</script>%$#', 'No Records Found; page intact', 'HFN-BLG-005 / 006'),
    ('Initiatives', 'Search offerings', 'No', 'Free text', 'zzqqxx', 'Cards hidden; restore on clear', 'HFN-INI-004'),
]

DEFECTS = [
    ('DEF-001', 'High', 'Initiatives', BASE + 'heartfulness-initiatives/', '"Connect to Self" card links to /in-enl/heartfulness-practices/ (typo) -> 404', 'Open Initiatives, click Connect to Self', 'Opens /in-en/heartfulness-practices/', '404 Page Not Found', 'HFN-INI-005, HFN-BRK-001'),
    ('DEF-002', 'Medium', 'Blogs', BASE + 'heartful-suggestions/', 'In-content link "www.heartfulnessmagazine.com" has no https:// so it resolves relative -> 404 (also on becoming-whole)', 'Open post, click the magazine link', 'Opens heartfulnessmagazine.com', '/in-en/heartful-suggestions/www.heartfulnessmagazine.com 404', 'HFN-BLG-014'),
    ('DEF-003', 'Medium', 'Header / Home / Practices', BASE, 'Explore > Group Sessions, home "Learn the basics" card and Practices "CLICK HERE" go to /in/heartspots/ instead of /in-en/heartspots/', 'Click Explore > Group Sessions', 'Stay on in-en locale', 'User switched to /in/ locale', 'HFN-HDR-009, HOME-012, PRC-005'),
    ('DEF-004', 'Low', 'Forms', BASE + 'connect-with-us/', 'Consent "Terms of Use" / "Privacy Policy" links in Connect With Us and Volunteer point to /in/terms and /in/privacy-policy', 'Inspect consent links', '/in-en/terms, /in-en/privacy-policy', '/in/terms, /in/privacy-policy', 'HFN-CWU-033, VOL-009'),
    ('DEF-005', 'Medium', 'About', BASE + 'babuji/', 'Babuji, Chariji and Daaji pages: BACK / PREVIOUS / NEXT link to /in/... instead of /in-en/...', 'Open Babuji page, click NEXT', 'Stay on in-en', 'Navigates to /in/chariji/', 'HFN-ABT-011'),
    ('DEF-006', 'Low', 'Masterclass', BASE + 'masterclass/', 'Name validation message reads "Please enter a valid Enter your Name."', 'Enter 12@@ in Name, submit', '"Please enter a valid Name."', 'Label text injected into message', 'HFN-MC-007'),
    ('DEF-007', 'Low', 'Masterclass', BASE + 'masterclass/', 'Label typo "Enter you Email" (should be "Enter your Email")', 'View Registration / Question forms', 'Enter your Email', 'Enter you Email', 'HFN-MC-009'),
    ('DEF-008', 'Medium', 'Blogs', BASE + 'how-meditation-helped-me-cope-with-a-heartbreak/', 'Posts link to removed pages /in/what-is-meditation/, /in/practice/, /in/meditation-a-budget-free-retreat/ (404)', 'Click in-content links', 'Valid pages', '404', 'HFN-BLG-015'),
    ('DEF-009', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Phone field accepts 2-digit numbers without validation', 'Enter 12 in phone, submit', 'Phone validation error', 'No phone error', 'HFN-CWU-017'),
    ('DEF-010', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Email validation accepts consecutive dots in domain (abc@domain..com)', 'Enter abc@domain..com, submit', 'Invalid email error', 'Accepted', 'HFN-CWU-012b'),
    ('DEF-011', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', "Valid names with hyphen / apostrophe (Mary-Ann O'Neil) rejected as invalid", "Enter Mary-Ann O'Neil in First Name", 'Accepted', '"Please enter a valid First Name."', 'HFN-CWU-016'),
    ('DEF-012', 'Low', 'Home', BASE, '"What\'s new" / "Popular in Past" hero tabs are <div role="button"> without tabindex, so keyboard users cannot reach or activate them (WCAG 2.1.1)', 'Press Tab through the hero section', 'Tabs focusable and operable with Enter/Space', 'Tabs skipped by keyboard focus', 'HFN-HOME-009b'),
    ('DEF-013', 'Medium', 'Sign In', 'https://hfnauth.heartfulness.org/', 'Phone sign-in field accepts alphabetic characters', 'Type abc12 in phone number', 'Letters rejected', 'abc12 accepted', 'HFN-AUTH-015'),
    ('DEF-014', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /in-en/', 'Open unknown URL, click Go Home', '/in-en/', '/en/', 'HFN-SMK-003'),
    ('DEF-015', 'High', 'Header (Insights > Books)', BASE, 'Insights menu book link https://www.daaji.org/designing-destiny returns 404 (present on every page)', 'Request the Designing Destiny link', 'Book page', '404', 'HFN-BRK-001'),
    ('DEF-016', 'Low', 'Events', BASE + 'events/', 'After "Clear Filters" the Event Type dropdown is blank instead of "All"', 'Choose Workshop, click Clear Filters', 'Event Type = All', 'Blank', 'HFN-EVT-009b'),
    ('DEF-017', 'Medium', 'Masterclass', BASE + 'masterclass/', 'Italian masterclass videos for Day 1, 2 and 3 (YouTube 4wpwPdNoYZk, 1VWxKzIEsI0, 203DiTc0VI8) show "This video is unavailable"', 'Masterclass > SELECT YOUR LANGUAGE (any day) > Italian', 'Italian masterclass video plays', 'YouTube: "This video is unavailable"', 'HFN-MC-119, HFN-MC-219, HFN-MC-319'),
    ('DEF-018', 'Medium', 'Practices', BASE + 'heartfulness-practices/', 'Universal prayer section on the Practices page: LISTEN AUDIO plays a meditation track (Heartfulness_Meditation_English_2d50189258.mp3) instead of the universal prayer (the Universal Prayer page correctly plays universal-prayer.mp3)', 'Practices page > Universal prayer > LISTEN AUDIO', 'universal-prayer audio plays', 'Meditation audio plays', 'HFN-PRC-007'),
    ('DEF-019', 'Medium', 'Heartspots', BASE + 'heartspots/', 'SEND A MESSAGE pop-up: mandatory Name* / Email* left empty (and missing reCAPTCHA) show no error - SUBMIT silently does nothing, so the user is not told what is missing', 'Search a city > SEND A MESSAGE > tick consent > SUBMIT with Name and Email empty', '"required" messages for Name and Email (and reCAPTCHA)', 'No message; pop-up just stays open', 'HFN-HS-025'),
    ('DEF-020', 'Low', 'Heartspots', BASE + 'heartspots/', 'SEND A MESSAGE pop-up text says "Your message will be sent after verification by Hearspots team" (typo: Heartspots)', 'Search a city > SEND A MESSAGE', '"...by Heartspots team"', '"...by Hearspots team"', 'HFN-HS-034'),
    ('DEF-021', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'Retreat Programmes and Contemplate Meditate Evolve cards play the Kaushalam video ("Koushalam Video Offerings", YouTube W8W1wUCsWzE) instead of their own', 'Initiatives > Retreat Programmes > Play video (same for Contemplate Meditate Evolve)', 'Retreat / Contemplate Meditate Evolve video', 'Kaushalam video', 'HFN-INI-051, HFN-INI-054'),
    ('DEF-022', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name - their text labels are hidden at phone width, so screen readers announce just "button"', 'iPhone 13 viewport, inspect the header icon buttons', 'Buttons named "Language" / "Search"', 'No accessible name', 'HFN-RSP-016'),
    ('DEF-023', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "FILTERS" toggle has aria-label="SEARCH" - screen readers announce it as a second "SEARCH" button', 'iPhone 13 viewport, open /in-en/events/, inspect the FILTERS toggle', 'Accessible name "FILTERS"', 'Accessible name "SEARCH"', 'HFN-RSP-036'),
    ('DEF-024', 'Low', 'Responsive / Blogs', BASE + 'heartfulness-blogs/', 'Blogs listing on mobile: the pagination row is wider than the screen - the first-page and last-page buttons are cut off at the left and right edges', 'iPhone 13 viewport, open /in-en/heartfulness-blogs/, scroll to the pagination', 'All pagination buttons inside the screen', 'First / last buttons cut off', 'HFN-RSP-003 (heartfulness-blogs)'),
    ('DEF-025', 'Low', 'Home', BASE, 'Volunteer section: the title "Volunteer At Heartfulness" is mobile-only (class xs-show); on desktop the section is titled "Heartfulness Meditation: Experience Inner Peace and Balance", which does not describe volunteering (in-hi / in-mr / in-tl / jp show the volunteer title)', 'Open /in-en/ on desktop and scroll to the JOIN OUR TEAM section', 'Section titled "Volunteer at Heartfulness"', 'Section titled "Heartfulness Meditation: Experience Inner Peace and Balance"', 'HFN-HOME-001b'),
    ('OBS-01', 'Clarify', 'Connect With Us', BASE + 'connect-with-us/', 'General tab "Message" is optional while Technical tab "Comments" is mandatory - confirm intended', '-', 'Consistent rule', '-', 'HFN-CWU-011c'),
    ('OBS-02', 'Clarify', 'Sign In', 'https://hfnauth.heartfulness.org/', 'Show-password eye icon: automated pointer click is intercepted (element overlaid); verify manually that the icon is clickable on all browsers', 'Click eye icon', 'Password revealed', 'Works via JS click', 'HFN-AUTH-003'),
    ('OBS-03', 'Clarify', 'Responsive', BASE, 'Mobile menu "Individual Practice" opens in a new tab while desktop opens same tab', 'Mobile > Explore > Individual Practice', 'Same behaviour on all devices', 'New tab on mobile', 'HFN-RSP-002'),
    ('OBS-04', 'Info', 'Broken links', '-', 'Some partner sites block bots (LinkedIn 999/403, Facebook 400, heartfulnessinstitute.org 403, sciencedirect 403) - excluded from link audit; check manually', '-', '-', '-', 'HFN-BRK-001'),
    ('OBS-05', 'Low', 'Events', BASE + 'events/', '"Clear Filters" button accessible name is "FILTER" (does not match visible label - WCAG 2.5.3)', 'Inspect accessibility tree', 'Name contains "Clear Filters"', '"FILTER"', 'HFN-EVT-009'),
    ('OBS-06', 'Info', 'Amazon links', '-', 'Two Amazon book links in blogs return 404 (Heartfulness Way, Designing Destiny listings)', '-', '-', '404', 'crawl'),
    ('DEF-026', 'Medium', 'Home / Heartfulness stories', BASE, 'Heartfulness stories: the Guy Shahar and Akshay Nagpal videos are uncompressed ~52 MB .mov files (Guy_Shaher_23cb98806a.mov, Akshay_623ed98f11.mov, served as binary/octet-stream) - very slow to start and keep buffering (Guy: 1.6 s played after 6 s; Akshay: 6.6 s in 20 s). The other 4 story videos are 3-13 MB MP4s and play smoothly. Fix: convert both to compressed MP4 (H.264) in the CMS.',
     '1. Open the home page\n2. Heartfulness stories: go to Guy Shahar (slide 5) / Akshay Nagpal (slide 6)\n3. Play the video', 'The video starts within a few seconds and plays smoothly', 'Long wait before it starts, then keeps buffering', 'HFN-HOME-033 HFN-HOME-034'),
]

EXISTING = [
    ('HomePageTest.spec.js', 'Home video, trainer cards, events, FAQ (logged in)', 'Click-through only - no assertions; hard-coded credentials; sleep() waits', 'Replaced by 02_Home.spec.js (26 asserted tests)'),
    ('HomeScreenWithoutLogin.spec.js', 'Same as above without login', 'No assertions; duplicate of HomePageTest', 'Replaced by 02_Home.spec.js'),
    ('AboutTest.spec.js', 'Who We Are carousel + Connect With Us forms (positive fill)', 'Submits forms but reCAPTCHA blocks; no validation checks', 'Replaced by 06_ConnectWithUs (46 tests) + 07_About_Guides'),
    ('Sign_in.spec.js', 'Valid / invalid e-mail login', 'Good assertions; credentials hard-coded', 'Kept. Its Keycloak-safe performLogin() is re-used by the new suite (helpers/hfn.js submitKeycloakLogin / performLogin) with the same account via HFN_EMAIL / HFN_PASSWORD in .env'),
    ('ExploreTest.spec.js', 'Individual Practice, Personal Trainer flow, Group Sessions search, Initiatives', 'Stale: trainer widget is no longer an "Online Meditation" iframe (now Meditate Now / Connect with a Trainer buttons); creates real requests in prod', 'Navigation covered by 01_Header/10_Practices/11_Heartspots; trainer flow -> manual HFN-PRC-023'),
    ('Events_Donate.spec.js', 'Events language filter + Donate', 'No assertions', 'Replaced by 13_Events + HDR-015'),
    ('ExploreAllEvents.spec.js', 'Events Hindi filter + VIEW DETAILS', 'Uses another user account; no assertions', 'Replaced by 13_Events'),
    ('ExperienceMeditation.spec.js', 'Practices audio/video', 'Errors swallowed (try/catch) - never fails', 'Replaced by 10_Practices'),
    ('HeartfulnessBlog.spec.js', 'Blog pagination, open "March 8" post', 'Data-dependent heading; no assertions', 'Replaced by 14_Blogs'),
    ('InsightBooks.spec.js', 'Insights > Books (9 books)', 'Books submenu no longer in Insights menu (only 3 links now) - test is stale', 'Book links covered by BRK-001 audit; HDR-011..013'),
    ('InsightsTest.spec.js', 'Insights links (Research, Magazine, Daaji)', '"Heartfulness Magazine" no longer in menu; menu now has Dil Se', 'Replaced by HDR-011..013'),
    ('Language.spec.js', '7 locale switches', 'Partial locale list', 'Replaced by 04_Language (18 tests, all 16 locales)'),
    ('SG.spec.js / SI.spec.js / UA.spec.js / JP.spec.js', 'Localised site journeys', 'Out of in-en scope; warnings swallowed', 'Keep for locale regression (out of current scope)'),
]


# --------------------------------------------------------------------------------------------
def last_run_results(report_path):
    """Map TC ID -> aggregated status from a Playwright JSON report."""
    if not report_path:
        return {}
    paths = [p for p in report_path.split(',') if os.path.exists(p)]
    if len(paths) > 1:  # later reports (re-runs) override earlier ones per TC
        merged = {}
        for p in paths:
            merged.update(last_run_results(p))
        return merged
    if not paths:
        return {}
    data = json.load(open(paths[0], encoding='utf-8'))
    agg = {}

    def walk(s):
        for x in s.get('suites', []):
            walk(x)
        for sp in s.get('specs', []):
            tc = sp['title'].split('|')[0].strip()
            for t in sp['tests']:
                res = t['results'][-1] if t['results'] else None
                if not res:
                    continue
                # Screen-flow suites: per-scenario results are in 'scenario' annotations.
                scen = [a for a in (res.get('annotations') or []) + (t.get('annotations') or []) if a.get('type') == 'scenario']
                if scen:
                    seen = set()
                    for a in scen:
                        if a['description'] in seen:
                            continue
                        seen.add(a['description'])
                        x = json.loads(a['description'])
                        v = {'pass': 'Pass', 'known-defect': 'Known defect', 'skipped': 'Skipped'}.get(x['status'], 'Fail')
                        agg.setdefault(x['id'], []).append(v)
                    continue
                st = res['status']
                if st == 'skipped':
                    v = 'Skipped'
                elif t.get('expectedStatus') == 'failed' and st == 'failed':
                    v = 'Known defect'
                elif st == 'passed' and t.get('expectedStatus') == 'passed':
                    v = 'Pass'
                else:
                    v = 'Fail'
                agg.setdefault(tc, []).append(v)
    for s in data.get('suites', []):
        walk(s)
    out = {}
    for tc, vals in agg.items():
        if 'Fail' in vals:
            out[tc] = 'Fail'
        elif 'Known defect' in vals:
            out[tc] = 'Known defect'
        elif all(v == 'Skipped' for v in vals):
            out[tc] = 'Skipped'
        else:
            out[tc] = 'Pass'
    return out


# --------------------------------------------------------------------------------------------
FONT = 'Arial'
HDR_FILL = PatternFill('solid', start_color='1F4E78')
HDR_FONT = Font(name=FONT, bold=True, color='FFFFFF', size=10)
BODY = Font(name=FONT, size=10)
BOLD = Font(name=FONT, size=10, bold=True)
THIN = Side(style='thin', color='BFBFBF')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')


def table(ws, headers, rows, widths, freeze='A2'):
    ws.append(headers)
    for c in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=c)
        cell.font, cell.fill, cell.alignment, cell.border = HDR_FONT, HDR_FILL, Alignment(wrap_text=True, vertical='center'), BORDER
    for r in rows:
        ws.append(list(r))
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row, max_col=len(headers)):
        for cell in row:
            cell.font, cell.alignment, cell.border = BODY, WRAP, BORDER
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = freeze
    ws.auto_filter.ref = f'A1:{get_column_letter(len(headers))}{ws.max_row}'
    ws.row_dimensions[1].height = 30


def main():
    report = sys.argv[1] if len(sys.argv) > 1 else None
    crawl = sys.argv[2] if len(sys.argv) > 2 else None
    results = last_run_results(report)

    wb = Workbook()

    # ---- Test Scenarios
    ws = wb.active
    ws.title = 'Test Scenarios'
    headers = ['TC ID', 'Module', 'Page URL', 'Feature / Element', 'Scenario', 'Pre-conditions', 'Test Steps', 'Test Data', 'Expected Result',
               'Test Type', 'Priority', 'Automation Status', 'Automation Spec', 'Last Run', 'Defect / Remarks']
    rows = []
    for s in S:
        tc = s[0]
        lr = results.get(tc, '' if s[11] == M else ('Not run' if results else ''))
        rows.append(s[:13] + [lr, s[13]])
    table(ws, headers, rows, [14, 16, 34, 26, 40, 22, 40, 26, 40, 13, 8, 18, 36, 12, 18])
    n = ws.max_row
    for col, opts in (('K', '"P1,P2,P3"'), ('L', f'"{A},{AK},{AC},{M}"'), ('N', '"Pass,Fail,Known defect,Skipped,Not run,Blocked"')):
        dv = DataValidation(type='list', formula1=opts, allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f'{col}2:{col}{n}')
    green = PatternFill('solid', start_color='C6EFCE'); red = PatternFill('solid', start_color='FFC7CE'); amber = PatternFill('solid', start_color='FFEB9C')
    ws.conditional_formatting.add(f'N2:N{n}', FormulaRule(formula=[f'$N2="Pass"'], fill=green))
    ws.conditional_formatting.add(f'N2:N{n}', FormulaRule(formula=[f'$N2="Fail"'], fill=red))
    ws.conditional_formatting.add(f'N2:N{n}', FormulaRule(formula=[f'$N2="Known defect"'], fill=amber))
    ws.conditional_formatting.add(f'L2:L{n}', FormulaRule(formula=[f'$L2="{M}"'], fill=PatternFill('solid', start_color='DDEBF7')))

    # ---- Field Validations
    wv = wb.create_sheet('Field Validations')
    table(wv, ['Form', 'Field', 'Mandatory', 'Validation Rule', 'Negative / Boundary Inputs', 'Expected Message / Behaviour', 'Covered by TC'], VALIDATIONS, [28, 30, 11, 30, 44, 46, 24])

    # ---- New-tab links
    wn = wb.create_sheet('New-Tab Links')
    nt = [(r[0], r[1], r[2], r[3], r[8]) for r in S if r[9] == 'New Tab']
    wn.append(['Rule: when a click opens a NEW TAB it is outside the in-en flow -> validate only the new tab URL, close the tab, and continue on the original in-en page (helper verifyNewTab in helpers/hfn.js).'])
    wn['A1'].font = BOLD
    wn.merge_cells('A1:E1')
    wn.row_dimensions[1].height = 32
    wn['A1'].alignment = WRAP
    wn.append([])
    start = 3
    hdr = ['TC ID', 'Module', 'Page URL', 'Element', 'Expected new-tab URL / result']
    for c, h in enumerate(hdr, 1):
        cell = wn.cell(row=start, column=c, value=h)
        cell.font, cell.fill, cell.border = HDR_FONT, HDR_FILL, BORDER
    for r in nt:
        wn.append(list(r))
    for row in wn.iter_rows(min_row=start + 1, max_row=wn.max_row, max_col=5):
        for cell in row:
            cell.font, cell.alignment, cell.border = BODY, WRAP, BORDER
    for i, w in enumerate([14, 18, 40, 40, 50], 1):
        wn.column_dimensions[get_column_letter(i)].width = w
    wn.freeze_panes = 'A4'

    # ---- Defects
    wd = wb.create_sheet('Defects & Observations')
    table(wd, ['ID', 'Severity', 'Area', 'URL', 'Summary', 'Steps to Reproduce', 'Expected', 'Actual', 'Linked TC'], DEFECTS, [10, 10, 18, 40, 60, 32, 26, 30, 24])
    sev = {'High': 'FFC7CE', 'Medium': 'FFEB9C', 'Low': 'DDEBF7'}
    for r in range(2, wd.max_row + 1):
        c = wd.cell(row=r, column=2)
        if c.value in sev:
            c.fill = PatternFill('solid', start_color=sev[c.value])

    # ---- Existing suite review
    we = wb.create_sheet('Existing Suite Review')
    table(we, ['Existing spec (tests/Heartfulness.org/)', 'What it covers', 'Gaps / issues found', 'Recommendation'], EXISTING, [36, 44, 54, 50])

    # ---- Page inventory
    wp = wb.create_sheet('Page Inventory')
    inv = []
    if crawl and os.path.exists(crawl):
        d = json.load(open(crawl, encoding='utf-8'))
        for u, p in d['pages'].items():
            if 'error' in p:
                inv.append((u, 'ERR', '', 0, 0, 0, p['error'][:80]))
                continue
            inv.append((u, p.get('status'), p.get('title', ''), len(p.get('buttons', [])), len(p.get('forms', [])),
                        len([l for l in p.get('links', []) if l.get('tgt') == '_blank']), 'Broken link target' if p.get('status') == 404 else ''))
    table(wp, ['URL (crawled from https://heartfulness.org/in-en/)', 'HTTP', 'Title', 'Buttons', 'Forms', 'New-tab links', 'Note'], inv, [70, 8, 50, 9, 8, 12, 22])

    # ---- Summary (first sheet)
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness in-en - Test Scenario Catalogue'
    sm['A1'].font = Font(name=FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', 'All pages and sub-pages reachable from /in-en/ (63 crawled), header/footer, every button, form field validation, new-tab links, responsive.'),
        ('New-tab rule', 'New tabs are outside the in-en flow: validate the URL, close the tab, continue on the in-en page.'),
        ('Automation suite', SPEC_DIR + ' (16 screen suites - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/in-en --project=chromium'),
        ('Known defects', 'Tests tagged [DEF-xxx] assert the CORRECT behaviour and are marked expected-to-fail; they turn red ("expected to fail but passed") once the bug is fixed.'),
        ('Credentials', 'HFN_EMAIL / HFN_PASSWORD in .env (login-only tests skip if missing).'),
        ('Legend', 'Automation Status: Automated | Automated - Known defect | Automated - needs credentials | Manual.  Last Run: Pass | Fail | Known defect | Skipped.'),
    ]
    for i, (k, v) in enumerate(info, 3):
        sm.cell(row=i, column=1, value=k).font = BOLD
        c = sm.cell(row=i, column=2, value=v)
        c.font, c.alignment = BODY, WRAP
        sm.merge_cells(start_row=i, start_column=2, end_row=i, end_column=8)
        sm.row_dimensions[i].height = 30
    r0 = 3 + len(info) + 1
    hdrs = ['Module', 'Total', 'Automated', 'Known defect', 'Needs creds', 'Manual', 'Last run Pass', 'Last run Fail']
    for c, h in enumerate(hdrs, 1):
        cell = sm.cell(row=r0, column=c, value=h)
        cell.font, cell.fill, cell.border, cell.alignment = HDR_FONT, HDR_FILL, BORDER, Alignment(wrap_text=True)
    modules = []
    for s in S:
        if s[1] not in modules:
            modules.append(s[1])
    TS = "'Test Scenarios'"
    for i, mod in enumerate(modules, r0 + 1):
        sm.cell(row=i, column=1, value=mod)
        sm.cell(row=i, column=2, value=f'=COUNTIF({TS}!$B:$B,$A{i})')
        sm.cell(row=i, column=3, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{A}")')
        sm.cell(row=i, column=4, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{AK}")')
        sm.cell(row=i, column=5, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{AC}")')
        sm.cell(row=i, column=6, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$L:$L,"{M}")')
        sm.cell(row=i, column=7, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$N:$N,"Pass")')
        sm.cell(row=i, column=8, value=f'=COUNTIFS({TS}!$B:$B,$A{i},{TS}!$N:$N,"Fail")')
    last = r0 + len(modules)
    tot = last + 1
    sm.cell(row=tot, column=1, value='TOTAL').font = BOLD
    for c in range(2, 9):
        col = get_column_letter(c)
        cell = sm.cell(row=tot, column=c, value=f'=SUM({col}{r0 + 1}:{col}{last})')
        cell.font = BOLD
    for row in sm.iter_rows(min_row=r0 + 1, max_row=tot, max_col=8):
        for cell in row:
            cell.border = BORDER
            if cell.font != BOLD:
                cell.font = BODY
    d0 = tot + 2
    sm.cell(row=d0, column=1, value='Defects found').font = BOLD
    sm.cell(row=d0, column=2, value="=COUNTIF('Defects & Observations'!$A:$A,\"DEF-*\")")
    sm.cell(row=d0 + 1, column=1, value='  High').font = BODY
    sm.cell(row=d0 + 1, column=2, value="=COUNTIF('Defects & Observations'!$B:$B,\"High\")")
    sm.cell(row=d0 + 2, column=1, value='  Medium').font = BODY
    sm.cell(row=d0 + 2, column=2, value="=COUNTIF('Defects & Observations'!$B:$B,\"Medium\")")
    sm.cell(row=d0 + 3, column=1, value='  Low').font = BODY
    sm.cell(row=d0 + 3, column=2, value="=COUNTIFS('Defects & Observations'!$B:$B,\"Low\",'Defects & Observations'!$A:$A,\"DEF-*\")")
    sm.cell(row=d0 + 4, column=1, value='Observations / clarifications').font = BODY
    sm.cell(row=d0 + 4, column=2, value="=COUNTIF('Defects & Observations'!$A:$A,\"OBS-*\")")
    sm.cell(row=d0 + 5, column=1, value='Field-validation rules').font = BODY
    sm.cell(row=d0 + 5, column=2, value="=COUNTA('Field Validations'!$A:$A)-1")
    sm.column_dimensions['A'].width = 30
    for c in 'BCDEFGH':
        sm.column_dimensions[c].width = 14

    for w in wb.worksheets:
        w.sheet_view.zoomScale = 90
    # Formulas have no cached values when written by openpyxl: make Excel recalculate on open.
    from openpyxl.workbook.properties import CalcProperties
    wb.calculation = CalcProperties(fullCalcOnLoad=True)
    out = OUT
    try:
        wb.save(out)
    except PermissionError:  # file is open in Excel
        out = OUT.replace('.xlsx', '_updated.xlsx')
        wb.save(out)
        print(f'NOTE: {OUT} is open/locked - saved to {out} instead')
    print(f'Wrote {out}: {len(S)} scenarios, {len(VALIDATIONS)} validation rules, {len(DEFECTS)} defects/observations, {len(results)} TC results')


if __name__ == '__main__':
    main()
