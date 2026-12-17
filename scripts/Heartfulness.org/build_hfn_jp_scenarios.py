"""
Builds HFN_jp_Test_Scenarios.xlsx - the test-scenario catalogue for https://heartfulness.org/jp/ (Japanese).

Usage:
    npx playwright test tests/Heartfulness.org/jp --project=chromium --reporter=json > hfn-jp-results.json
    python scripts/Heartfulness.org/build_hfn_in_tl_scenarios.py hfn-jp-results.json[,rerun.json...] [jp-crawl.json]

The scenario list comes from the jp suite itself (every 'scenario' annotation in the JSON report), so the
workbook always matches the code. Each jp scenario mirrors an in-en scenario (HFN-JP-XXX-nnn <-> HFN-XXX-nnn);
its steps / test data / expected result / type / priority are taken from the in-en catalogue
(scripts/build_hfn_in_en_scenarios.py) with the locale switched to jp. Sign-in is out of scope for jp.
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
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'jp', 'HFN_jp_Test_Scenarios.xlsx')
BASE = 'https://heartfulness.org/jp/'
SPEC_DIR = 'tests/Heartfulness.org/jp/'

# Re-use the in-en catalogue (scenario details, styles, report parser).
_spec = importlib.util.spec_from_file_location('en', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
EN = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(EN)
A, AK, M = EN.A, EN.AK, EN.M
PRE = 'Browser open; site reachable; logged-out user (sign-in is out of scope for jp)'

# Validation messages (in-en -> jp).
TL_MSG = {
    'This field is required': 'この項目は必須です',
    'Please enter a valid email id': '有効なメールアドレスを入力してください',
}

# --------------------------------------------------------------------------------------------
# jp defects (verified on the live site, 20-Nov-2026). Filled from the jp suite's [DEF-JP-...] scenarios.
# (ID, Severity, Area, URL, Summary, Steps, Expected, Actual, Linked TC)
# --------------------------------------------------------------------------------------------
DEFECTS = [
    ('DEF-JP-VOL-1', 'High', 'Volunteer', BASE + 'volunteer/', 'The Volunteer page shows "私たちのチームの一員になりませんか？" and "以下のフォームにご記入ください" (please fill in the form below) but renders NO form - nobody can apply as a volunteer on jp',
     '1. Open /jp/volunteer/', 'Volunteer form (name, email, phone, age group, department)', 'No form on the page', 'HFN-JP-VOL-001..007, HFN-JP-RSP-031'),
    ('DEF-JP-MC-2', 'High', 'Masterclass', BASE + 'masterclass/', 'Masterclass "質問" (Questions) section says "Daaji に質問がある場合は、お気軽にお尋ねください" (feel free to ask Daaji) but has NO question form',
     '1. Open /jp/masterclass/\n2. Scroll to 質問', 'Question form', 'No form', 'HFN-JP-MC-021..038 (question form), HFN-JP-RSP-033'),
    ('DEF-JP-EVT-1', 'Medium', 'Events', BASE + 'events/', 'Events page lists no active events ("イベントがありません") - it queries websites=heartfulness_jp (0 results) while in-en lists active events',
     '1. Open /jp/events/', 'Active events listed', 'No events', 'HFN-JP-EVT-001b'),
    ('DEF-JP-EVT-3', 'Medium', 'Events', BASE + 'events/', 'Events (Archive): every "VIEW DETAILS" opens /jp/events/detail?eid=... in the same tab - a "Page Not Found" (404) page',
     '1. Open /jp/events/\n2. Status = Archive, 検索\n3. VIEW DETAILS', 'Event detail page', '404 Page Not Found', 'HFN-JP-EVT-011'),
    ('DEF-JP-HDR-3', 'Medium', 'Header / Footer', BASE, '"Heartfulness Research (英語)" (header menu, mobile menu and footer) links to the STAGING server https://awsstaging.heartfulness.org/research instead of https://heartfulness.org/research',
     '1. Insights (その他活動) > Heartfulness Research (英語)', 'https://heartfulness.org/research', 'https://awsstaging.heartfulness.org/research', 'HFN-JP-HDR-012, HFN-JP-FTR-010b, HFN-JP-RSP-010'),
    ('DEF-JP-HDR-2', 'Medium', 'Header / Search', BASE, 'Site search finds nothing for Japanese words ("瞑想", "ハートフルネス", "ダジ") - only English words (e.g. "meditation") return results',
     '1. Click "Type here to search"\n2. Search 瞑想', 'Results for Japanese content', 'No results', 'HFN-JP-HDR-018b'),
    ('DEF-JP-HOM-3', 'Medium', 'Home', BASE, 'The hero "最新の搭載" (What\'s new) panel is empty: only its heading is shown - no One Beautiful Thought entry / link (every other locale shows the thought of the day)',
     '1. Open /jp/', 'Thought of the day in the panel', 'Empty panel', 'HFN-JP-HOME-009, HFN-JP-HOME-014'),
    ('DEF-JP-CWU-1', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'The contact form has no consent checkbox and no Terms of Use / Privacy Policy links (in-en asks for consent before sending personal data)',
     '1. Open /jp/connect-with-us/', 'Consent checkbox + Terms/Privacy links', 'Missing', 'HFN-JP-CWU-004'),
    ('DEF-JP-CWU-2', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Email validation accepts "abc@domain..com" (same as in-en DEF-010)',
     '1. Enter abc@domain..com\n2. Submit', 'Invalid email error', 'Accepted', 'HFN-JP-CWU-016'),
    ('DEF-JP-CWU-3', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Valid names with hyphen / apostrophe ("Mary-Ann O\'Neil") are rejected with "有効な値を入力してください ファーストネーム." (same as in-en DEF-011)',
     '1. Enter Mary-Ann O\'Neil as first name\n2. Submit', 'Accepted', 'Rejected', 'HFN-JP-CWU-020'),
    ('DEF-JP-CWU-4', 'Medium', 'Connect With Us', BASE + 'connect-with-us/', 'Phone (電話番号) accepts a 2-digit number without any validation error (same as in-en DEF-009)',
     '1. Enter 12 as phone\n2. Submit', 'Invalid phone error', 'Accepted', 'HFN-JP-CWU-021'),
    ('DEF-JP-CWU-5', 'Low', 'Connect With Us', BASE + 'connect-with-us/', 'Postcode (郵便番号) accepts any text (e.g. "abc") - no format check (a Japanese postcode is 123-4567)',
     '1. Enter abc as postcode\n2. Submit', 'Invalid postcode error', 'Accepted', 'HFN-JP-CWU-023'),
    ('DEF-JP-BLG-2', 'Medium', 'Blogs / Broken link', BASE + 'becoming-whole/', 'Blog posts "完全になる" (/jp/becoming-whole/) and "心からの提案" (/jp/heartful-suggestions/) link "www.heartfulnessmagazine.com" without https:// - the relative link opens /jp/<post>/www.heartfulnessmagazine.com, a 404 page',
     '1. Open /jp/becoming-whole/\n2. Click www.heartfulnessmagazine.com at the end', 'Heartfulness Magazine opens', '404 Page Not Found', 'HFN-JP-BLG-014, HFN-JP-BLG-015'),
    ('DEF-JP-PRC-1', 'Medium', 'Practices', BASE + 'heartfulness-practices/', 'Universal prayer (全世界の祈り) "音声を聞く" plays the English Meditation recording (Heartfulness_Meditation_English_….mp3) instead of the prayer',
     '1. Open practices\n2. 全世界の祈り > 音声を聞く', 'Prayer audio', 'Meditation audio', 'HFN-JP-PRC-007'),
    ('DEF-JP-MC-3', 'Medium', 'Masterclass', BASE + 'masterclass/', 'The 3 Italian masterclass videos are unavailable on YouTube (4wpwPdNoYZk, 1VWxKzIEsI0, 203DiTc0VI8) - same as in-en DEF-017',
     '1. "言語を選択してください" > Italian (each day)', 'Video plays', '"This video is unavailable"', 'HFN-JP-MC-050'),
    ('DEF-JP-CP-1', 'Medium', 'Content pages / Legal', BASE + 'terms/', 'Terms of Use page (footer "利用規約") is entirely in English; the Privacy & Cookie policy is in Japanese',
     '1. Open /jp/terms/', 'Japanese content', 'English content', 'HFN-JP-LGL-004'),
    ('DEF-JP-INI-1', 'Medium', 'Initiatives', BASE + 'heartfulness-initiatives/', 'The jp Initiatives page never received the in-en redesign: no section navigation, no FAQ, no "Explore all offerings" / "Plan your visit" / "Send an enquiry" - only the search box and 13 cards',
     '1. Open /jp/heartfulness-initiatives/\n2. Compare with in-en', 'Same features as in-en', 'Old 13-card layout', 'HFN-JP-INI-002'),
    ('DEF-JP-BLG-1', 'Low', 'Blogs / SEO', BASE + 'youth-are-future/', 'Blog post "若者は未来だ" has the generic site title "Experience Meditation | Heartfulness" (<title> and og:title) instead of its own title',
     '1. Open /jp/youth-are-future/\n2. Check the tab title / og:title', 'Post title', '"Experience Meditation | Heartfulness"', 'HFN-JP-BLG-018'),
    ('DEF-JP-OBT-1', 'Low', 'One Beautiful Thought', BASE + 'one-beautiful-thought-archive/', 'The archive opens in English and its language filter has no Japanese (English, Hindi, Telugu, Malyalam, Kannada, Tamil, Marathi, Bengali)',
     '1. Open /jp/one-beautiful-thought-archive/\n2. Open the language filter', 'Japanese thoughts available', 'No Japanese', 'HFN-JP-OBT-001c'),
    ('DEF-JP-HS-1', 'Low', 'Heartspots', BASE + 'heartspots/', '"メッセージを送信" pop-up: the phone field defaults to India (+91) on the Japanese site',
     '1. Search a city\n2. メッセージを送信', 'Dial code +81 (Japan)', '+91 (India)', 'HFN-JP-HS-027b'),
    ('DEF-JP-EVT-2', 'Low', 'Events', BASE + 'events/', 'Clear Filters leaves the Event Type (イベントカテゴリー) dropdown blank instead of "All" (same as in-en DEF-016)',
     '1. Change filters\n2. Click "フィルターをクリア"', 'Event Type = All', 'Blank', 'HFN-JP-EVT-009b'),
    ('DEF-JP-ABT-1', 'Low', 'About / Guides', BASE + 'lalaji/', 'The four guide pages (Lalaji, Babuji, Chariji, Daaji) have no back (戻る) link to Who We Are and their navigation reads "Previous" / "Next" in English',
     '1. Open /jp/lalaji/', 'Back link + Japanese navigation', 'No back link, English Previous/Next', 'HFN-JP-ABT-011, HFN-JP-ABT-016'),
    ('DEF-JP-ABT-2', 'Low', 'About', BASE + 'about-heartfulness/', 'The four guides heading reads "Hearfulness ガイド" (missing "t")',
     '1. Open /jp/about-heartfulness/', '"Heartfulness ガイド"', '"Hearfulness ガイド"', 'HFN-JP-ABT-001b'),
    ('DEF-JP-HOM-2', 'Low', 'Home', BASE, 'Home volunteer heading reads "Heartfulnessスで ボランティアをする" (stray "ス")',
     '1. Open /jp/\n2. Scroll to the volunteer section', '"Heartfulnessで ボランティアをする"', '"Heartfulnessスで ボランティアをする"', 'HFN-JP-HOME-044'),
    ('DEF-JP-MC-1', 'Low', 'Masterclass', BASE + 'masterclass/', 'Invalid-name message is garbled: "有効な値を入力してください あなたの名前を入力してください." (the field label is injected into the message, same as in-en DEF-006)',
     '1. Enter 12@@ as name\n2. Submit', '"有効な名前を入力してください"', 'Garbled message', 'HFN-JP-MC-018'),
    ('DEF-JP-SMK-1', 'Low', 'Page health', BASE + 'this-page-does-not-exist-qa/', '404 page "Go Home" links to /en/ instead of /jp/ (same as in-en DEF-014)',
     '1. Open an unknown /jp/ URL\n2. Click Go Home', 'Returns to /jp/', 'Goes to /en/', 'HFN-JP-SMK-003'),
    ('DEF-JP-SMK-2', 'Low', 'Page health / SEO / Accessibility', BASE, 'Every /jp/ page declares <html lang="en"> although the content is Japanese',
     '1. Inspect <html lang>', 'lang="ja"', 'lang="en"', 'HFN-JP-SMK-006'),
    ('DEF-JP-RSP-1', 'Low', 'Responsive / Accessibility', BASE, 'On mobile the header language (globe) and search (magnifier) buttons have no accessible name (same as in-en DEF-022)',
     '1. iPhone 13 viewport\n2. Inspect the header icon buttons', 'Buttons have an accessible name', 'No accessible name', 'HFN-JP-RSP-016'),
    ('DEF-JP-RSP-2', 'Low', 'Responsive / Accessibility', BASE + 'events/', 'On mobile the Events "フィルター" toggle has aria-label="SEARCH" (same as in-en DEF-023)',
     '1. iPhone 13 viewport\n2. Open events, inspect the フィルター toggle', 'Accessible name フィルター / FILTERS', 'Accessible name SEARCH', 'HFN-JP-RSP-036'),
]

# Issue-log tracker fields per defect: ID -> (title, priority, category, suggested fix).
EXTRA = {
    'DEF-JP-VOL-1': ('Volunteer page has no form', 'P1', 'Functional', 'Render the volunteer form (as on in-en) on /jp/volunteer/'),
    'DEF-JP-MC-2': ('Masterclass question form missing', 'P1', 'Functional', 'Render the question form in the 質問 section'),
    'DEF-JP-EVT-1': ('Events page lists no active events', 'P2', 'Functional', 'Tag events for heartfulness_jp or fall back to the global listing'),
    'DEF-JP-EVT-3': ('Archived events: VIEW DETAILS opens a 404 page', 'P2', 'Broken link', 'Link to the event detail page that exists (uepreg event-detail) or create /jp/events/detail'),
    'DEF-JP-HDR-3': ('Research link points to the staging server', 'P2', 'Broken link / Environment', 'Change the link to https://heartfulness.org/research'),
    'DEF-JP-HDR-2': ('Site search finds nothing for Japanese words', 'P2', 'Search', 'Index the Japanese pages in the site search (Google CSE)'),
    'DEF-JP-HOM-3': ('Home "What\'s new" panel is empty', 'P2', 'Content', 'Show the thought of the day (or remove the empty panel)'),
    'DEF-JP-CWU-1': ('Contact form missing consent + legal links', 'P2', 'Compliance', 'Add the consent checkbox with Terms/Privacy links'),
    'DEF-JP-CWU-2': ('Email "abc@domain..com" accepted', 'P2', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-JP-CWU-3': ('Valid names with hyphen / apostrophe are rejected', 'P2', 'Field validation', 'Allow letters, spaces, hyphen and apostrophe'),
    'DEF-JP-CWU-4': ('Phone accepts 2-digit numbers', 'P2', 'Field validation', 'Validate phone length per country'),
    'DEF-JP-CWU-5': ('Postcode has no format check', 'P3', 'Field validation', 'Validate the Japanese postcode format 123-4567'),
    'DEF-JP-BLG-2': ('Blog posts: relative magazine link opens a 404', 'P2', 'Broken link', 'Use https://www.heartfulnessmagazine.com/ as the link'),
    'DEF-JP-PRC-1': ('Universal prayer audio plays the meditation recording', 'P2', 'Content / Media', 'Point "音声を聞く" to the universal prayer recording'),
    'DEF-JP-MC-3': ('Masterclass Italian videos unavailable', 'P2', 'Broken media', 'Re-publish the Italian videos or update the links'),
    'DEF-JP-CP-1': ('Japanese Terms of Use page is in English', 'P2', 'Content / Translation', 'Publish the Japanese Terms of Use'),
    'DEF-JP-INI-1': ('Initiatives page missing the in-en redesign', 'P2', 'Content parity', 'Port the redesigned Initiatives page to jp'),
    'DEF-JP-BLG-1': ('Blog post uses the generic site title', 'P3', 'SEO', 'Give "若者は未来だ" its own <title> and og:title'),
    'DEF-JP-OBT-1': ('One Beautiful Thought has no Japanese', 'P3', 'Localisation', 'Publish Japanese thoughts and default the jp archive to Japanese'),
    'DEF-JP-HS-1': ('Heartspots phone defaults to +91 on jp', 'P3', 'Localisation', 'Default the dial code to +81 on /jp/'),
    'DEF-JP-EVT-2': ('Events "Clear Filters" leaves Event Type blank', 'P3', 'Functional', 'Reset Event Type to "All" on Clear Filters'),
    'DEF-JP-ABT-1': ('Guide pages: no back link, English Previous/Next', 'P3', 'Navigation / Translation', 'Add the 戻る link and translate Previous / Next'),
    'DEF-JP-ABT-2': ('Typo "Hearfulness ガイド"', 'P3', 'Content', 'Change to "Heartfulness ガイド"'),
    'DEF-JP-HOM-2': ('Typo "Heartfulnessスで"', 'P3', 'Content', 'Change to "Heartfulnessで ボランティアをする"'),
    'DEF-JP-MC-1': ('Masterclass invalid-name message garbled', 'P3', 'Content / Validation message', 'Use "有効な名前を入力してください"'),
    'DEF-JP-SMK-1': ('404 page "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-JP-SMK-2': ('All jp pages declare lang="en"', 'P3', 'SEO / Accessibility', 'Render <html lang="ja"> on /jp/ pages'),
    'DEF-JP-RSP-1': ('Mobile header icon buttons have no accessible name', 'P3', 'Accessibility', 'Add aria-label to the language and search icon buttons'),
    'DEF-JP-RSP-2': ('Mobile Events filter toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set the toggle aria-label to its visible text'),
}

# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {
    'DEF-JP-HOM-2': ('2026-12-15', 'Pass', 'Volunteer heading now spelled correctly; HFN-JP-HOME-044 passes (regression 15-Dec-2026)'),
}

# in-en scenarios intentionally NOT mirrored on jp: en TC ID prefix/ID -> reason.
OMITTED = {
    'HFN-HDR-011': 'jp Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-013': 'jp Insights menu has no "Daaji\'s Messages"',
    'HFN-HDR-017': 'Sign-in out of scope for jp (HFN-JP-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'jp Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'jp Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-02': 'jp Insights menu has no Books submenu',
    'HFN-HDR-03': 'jp Insights menu has no Books submenu',
    'HFN-FTR-012': 'jp footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'jp footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'jp footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'jp footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'jp footer has no Subscriptions section / this link',
    'HFN-FTR-020': 'jp footer has no Refund policy link (/jp/refund-policy/ is 404)',
    'HFN-LGL-003': '/jp/refund-policy/ does not exist (404) and is not linked',
    'HFN-BLG-023': 'jp blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'jp blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/jp/celebrations/ does not exist (404) and is not linked from jp',
    'HFN-RET-002': '/jp/retreat/ does not exist; /jp/wellness-retreats/ has no AGENDA/FAQ accordions',
    'HFN-RET-003': '/jp/retreat/ does not exist; /jp/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old jp Initiatives page (DEF-JP-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old jp Initiatives page (DEF-JP-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old jp Initiatives page (DEF-JP-INI-1)',
    'HFN-INI-5': 'No card videos on the old jp Initiatives page (DEF-JP-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for jp',
    'HFN-HOME-002': 'jp home hero carousel is hidden - one static banner',
    'HFN-HOME-003': 'jp hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'jp hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'jp hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'jp home has no Guinness World Record banner',
    'HFN-HOME-008': 'jp home has no WATCH NOW banner',
    'HFN-HOME-009b': '"最新の搭載" panel is empty (DEF-JP-HOM-3) - no tabs to switch',
    'HFN-HOME-015': '"最新の搭載" panel has no Articles / Events links (DEF-JP-HOM-3)',
    'HFN-HOME-016': '"最新の搭載" panel has no Articles / Events links (DEF-JP-HOM-3)',
    'HFN-HOME-018': 'jp hero has no ‹ › arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on jp',
    'HFN-HOME-037': 'No "Popular in Past" tab on jp',
    'HFN-HOME-038': 'No "Popular in Past" tab on jp',
    'HFN-CWU-0': 'jp has ONE contact form (first/last name, email, phone, postcode, city, message, interests) - covered by the jp-specific HFN-JP-CWU scenarios',
    'HFN-CWU-1': 'jp has ONE contact form - covered by the jp-specific HFN-JP-CWU scenarios',
    'HFN-PRC-': 'Not on jp: 5th practice "Explore the art of letting go" absent; Personal Trainer (logged in) needs sign-in',
}


def to_tl(text):
    if not isinstance(text, str):
        return text
    text = text.replace('/in-en/', '/jp/').replace('in-en', 'jp')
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
                            if not x['id'].startswith('HFN-JP-'):  # reports may hold several locales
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
        for m in re.finditer(r"test\(\s*[`'\"](HFN-JP-[A-Z]+-[0-9A-Za-z]+)\s*\|\s*([^`'\"]+)[`'\"]", src):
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
        en_id = tc.replace('HFN-JP-', 'HFN-')
        en = en_rows.get(en_id)
        title = x['title'].split('|', 1)[1].strip() if '|' in x['title'] else x['title']
        defs = re.findall(r'DEF-JP-[A-Z]+-\d+', x['title'] + ' ' + (x.get('error') or ''))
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

    # Manual in-en scenarios are listed too (same cases apply to jp; not automated in either locale).
    mirrored = {r[13] for r in rows}
    for r in EN.S:
        if r[11] == M and r[0] not in mirrored and r[1] not in ('Sign In',) and not r[0].startswith('HFN-AUTH'):
            rows.append([r[0].replace('HFN-', 'HFN-JP-', 1), r[1], to_tl(r[2]), r[3], to_tl(r[4]), PRE, to_tl(r[6]), to_tl(r[7]), to_tl(r[8]), r[9], r[10], M, '', r[0], '', r[13]])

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

    # ---- Field validations (same rules as in-en, Japanese messages)
    wv = wb.create_sheet('Field Validations')
    vals = [[to_tl(c) for c in v[:-1]] + [re.sub(r'HFN-', 'HFN-JP-', v[-1])] for v in EN.VALIDATIONS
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
                reason = 'Sign-in out of scope for jp'
            cmp_rows.append((r[0], r[1], r[4], '', reason or 'Not mirrored'))
    EN.table(wc, ['in-en TC', 'Module', 'in-en scenario', 'jp TC', 'Status / reason'], cmp_rows, [16, 18, 50, 18, 60])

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
    EN.table(wp, ['URL (crawled from https://heartfulness.org/jp/)', 'HTTP', 'Title', 'Main heading', 'Forms', 'Note'], inv, [60, 8, 46, 46, 8, 22])

    # ---- Summary
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = 'Heartfulness jp (Japanese) - Test Scenario Catalogue'
    sm['A1'].font = Font(name=EN.FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application under test', BASE),
        ('Prepared on', date.today().isoformat()),
        ('Scope', f'All pages reachable from /jp/ ({len(inv) or 28} crawled), header/footer, every button, form field validation, media playback, new-tab links, responsive. Sign-in is out of scope.'),
        ('Mirrors', 'The in-en suite: same screens, same scenarios (HFN-JP-XXX-nnn mirrors HFN-XXX-nnn). See "in-en Coverage Map" for anything not applicable to jp.'),
        ('New-tab rule', 'New tabs are outside the jp flow: validate the URL, close the tab, continue on the jp page.'),
        ('Automation suite', SPEC_DIR + ' (one suite per screen - each runs all scenarios of its screen as steps of one flow)'),
        ('Run command', 'npx playwright test tests/Heartfulness.org/jp --project=chromium'),
        ('Known defects', 'Scenarios tagged [DEF-JP-xxx] assert the CORRECT behaviour; they are reported as "known defect" while the bug exists and flagged "defect looks fixed" once it is fixed.'),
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
    sm.cell(row=tot + 2, column=1, value='Defects found (DEF-JP)').font = EN.BOLD
    sm.cell(row=tot + 2, column=2, value="=COUNTIF(Defects!$A:$A,\"DEF-JP-*\")")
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
