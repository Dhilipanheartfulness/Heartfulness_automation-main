"""
Generates the ua Excel builders (build_hfn_ua_scenarios.py + build_hfn_ua_issue_log.py) from the no-en builders.

    python scripts/Heartfulness.org/gen_hfn_ua_builders.py

DEFECTS / EXTRA are rebuilt from the ua suite itself: every H.knownDefect(test, 'DEF-UA-...', '<text>') in
tests/Heartfulness.org/ua/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a ua defect.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'ua')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-UA-HDR-1': ('Medium', 'Footer / Donate', '', 'Footer "Пожертви" (Donate) sends Ukrainian visitors to the India in-en contributions portal', 'P2', 'Wrong link / Locale', 'Link Пожертви to a Ukrainian / global donation page'),
    'DEF-UA-CWU-1': ('Medium', 'Connect With Us', 'connect-with-us/', 'Contact form has no consent checkbox / Terms / Privacy links', 'P2', 'Legal / Privacy', 'Add the consent checkbox with Terms and Privacy links (as on in-en)'),
    'DEF-UA-CWU-5': ('Medium', 'Connect With Us', 'connect-with-us/', 'Ukrainian (Cyrillic) names are rejected on the Ukrainian contact form', 'P2', 'Field validation / Locale', 'Accept Cyrillic letters in the name fields'),
    'DEF-UA-OBT-1': ('Medium', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Thought archive has no Ukrainian thoughts; filters are English', 'P2', 'Localisation', 'Add Ukrainian thoughts / translate the filters'),
    'DEF-UA-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-UA-CP-1': ('Medium', 'Legal pages', 'terms/', 'Terms and Privacy pages are English only (footer links do not say so)', 'P2', 'Localisation / Legal', 'Translate the pages or mark the footer links "(англ)"'),
    'DEF-UA-BLG-1': ('Medium', 'Blogs', 'getting-better-sleep/', 'Blog post browser title is the placeholder "тестування" (testing)', 'P2', 'Content / SEO', 'Set the real post title'),
    'DEF-UA-BLG-3': ('Medium', 'Blogs', 'youth-are-future/', 'Blog footnote links point to the staging site new.staging.heartfulness.org', 'P2', 'Wrong link / Environment', 'Use in-page anchors (#_ftn1 ...)'),
    'DEF-UA-HOME-1': ('Medium', 'Home', '', 'Home "Що нового" (What\'s new) panel is empty', 'P2', 'Content / Data', 'Publish ua articles or hide the empty panel'),
    'DEF-UA-SMK-2': ('Medium', 'Page health / SEO', '', 'Every /ua/ page declares <html lang="en">', 'P2', 'SEO / Accessibility', 'Set lang="uk" on ua pages'),
    'DEF-UA-CWU-2': ('Low', 'Connect With Us', 'connect-with-us/', 'Contact form validation messages are English / mixed', 'P3', 'Localisation', 'Translate the validation messages'),
    'DEF-UA-CWU-3': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-UA-CWU-4': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-UA-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-UA-VOL-1': ('Low', 'Volunteer', 'volunteer/', 'Volunteer submit button is English "SUBMIT"', 'P3', 'Localisation', 'Label it "НАДІСЛАТИ"'),
    'DEF-UA-ABT-1': ('Low', 'About', 'kamlesh-d-patel/', 'Daaji page browser title is its Russian URL slug "камлеш-д-патель"', 'P3', 'Content / SEO', 'Set the title "Камлеш Д. Патель"'),
    'DEF-UA-ABT-2': ('Low', 'About', 'babuji/', 'Babuji page browser title in lower case "бабуджі"', 'P3', 'Content / SEO', 'Set the title "Бабуджі"'),
    'DEF-UA-BLG-2': ('Low', 'Blogs', 'heartful-suggestions/', '"Heartful suggestions" mistranslated as "Сердечні припущення" (assumptions)', 'P3', 'Content / Translation', 'Rename to "Сердечні поради"'),
    'DEF-UA-INI-1': ('Low', 'Initiatives', 'heartfulness-initiatives/', 'Initiatives page not migrated to the in-en redesign', 'P3', 'Content / Layout', 'Migrate to the in-en layout'),
    'DEF-UA-INI-2': ('Low', 'Initiatives', 'heartfulness-initiatives/', 'Initiatives heading and intro are English', 'P3', 'Localisation', 'Translate the heading and intro'),
    'DEF-UA-EVT-1': ('Low', 'Events', 'events/', 'Events filter values are English (All / Active / Archive ...)', 'P3', 'Localisation', 'Translate the dropdown values'),
    'DEF-UA-EVT-2': ('Low', 'Events', 'events/', 'Clear filters leaves event category blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-UA-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots" in the send-a-message pop-up', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-UA-PRC-1': ('Low', 'Practices', 'heartfulness-practices/', 'Prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-UA-SMK-3': ('Low', 'Page health', 'heartfulness-practices/', 'Practices page throws React error #418 (hydration mismatch) on load', 'P3', 'JavaScript error', 'Fix the server / client render mismatch'),
    'DEF-UA-KAU-1': ('Low', 'Kaushalam', 'kaushalam/', 'Testimonials carousel has no visible navigation (0x0 dots, no arrows)', 'P3', 'Usability', 'Show the dots / add Next and Previous arrows'),
    'DEF-UA-SMK-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-UA-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-UA-RSP-3': ('Low', 'Responsive', 'masterclasses_ua/', 'Masterclass "День" (Day) label cut off on phones', 'P3', 'Layout', 'Keep the day label inside the viewport'),
    'DEF-UA-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the ua specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        for m in re.finditer(r"knownDefect\(test, '(DEF-UA-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-UA-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        for m in re.finditer(r"\[\s*'(DEF-UA-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-UA-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        for m in re.finditer(r"'(DEF-UA-[A-Z0-9]+-\d+)'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'ua', 'results.json')
    if os.path.exists(report):
        titles = []

        def walk(node):
            for s in node.get('suites', []):
                walk(s)
            for sp in node.get('specs', []):
                for t in sp.get('tests', []):
                    for res in t.get('results', []):
                        for a in res.get('annotations', []):
                            if a.get('type') == 'scenario':
                                title = json.loads(a['description']).get('title', '')
                                m = re.match(r'(HFN-UA-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(DEF-UA-[A-Z0-9]+-\d+)\]', title):
                                    if m:
                                        titles.append((m.group(1), d))
        walk(json.load(open(report, encoding='utf-8')))
        for tc, d in titles:
            if d in found and not found[d][1]:
                found[d] = (found[d][0], tc)
    missing = sorted(set(found) - set(META))
    if missing:
        raise SystemExit(f'META missing for: {missing}')
    unused = sorted(set(META) - set(found))
    if unused:
        print('note - META entries not used by the suite (fixed / removed):', unused)
    ids = sorted(found, key=lambda d: (SEV_ORDER[META[d][0]], d))
    drows, extra = [], []
    for d in ids:
        sev, area, path, short, pri, cat, fix = META[d]
        summary, tc = found[d]
        steps = f'1. Open /ua/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Norway, English', 'Ukraine, Ukrainian').replace('Norway English', 'Ukraine Ukrainian')
    src = src.replace('DEF-NOEN-', 'DEF-UA-').replace('HFN-NOEN-', 'HFN-UA-')
    src = src.replace('build_hfn_no_en_', 'build_hfn_ua_').replace('gen_hfn_no_en_', 'gen_hfn_ua_')
    src = src.replace('no-en', 'ua')
    src = src.replace('verified on the live site, 27-Nov-2026', 'verified on the live site, 01-Dec-2026')
    assert "'ua', 'HFN_ua_Test_Scenarios.xlsx'" in src, 'output path not switched to ua'
    assert 'NOEN' not in src and 'no-en' not in src
    open(os.path.join(HERE, 'build_hfn_ua_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Norway, English', 'Ukraine, Ukrainian').replace('DEF-NOEN-', 'DEF-UA-')
    log = log.replace("'no_en_scen', 'build_hfn_no_en_scenarios.py'", "'ua_scen', 'build_hfn_ua_scenarios.py'")
    log = log.replace('build_hfn_no-en_', 'build_hfn_ua_').replace('no-en', 'ua')
    assert 'build_hfn_ua_scenarios.py' in log and 'no-en' not in log and 'no_en' not in log
    open(os.path.join(HERE, 'build_hfn_ua_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_ua_scenarios.py ({len(drows)} defects) and build_hfn_ua_issue_log.py')


OMITTED = '''    'HFN-HDR-011': 'ua Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-015': 'ua header has no Donate (Donate = footer "Пожертви")',
    'HFN-HDR-022': 'ua Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'ua Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-025': 'ua has no Books submenu',
    'HFN-HDR-026': 'ua has no Books submenu',
    'HFN-HDR-027': 'ua has no Books submenu',
    'HFN-HDR-028': 'ua has no Books submenu',
    'HFN-FTR-010': 'ua footer has no Insights / Subscriptions sections',
    'HFN-FTR-011': 'ua footer has no Research / Magazine links',
    'HFN-FTR-012': 'ua footer has no Vraj Vaibhav Abhiyan link',
    'HFN-FTR-013': 'ua footer has no Heartfulness Celebrations link',
    'HFN-FTR-014': 'ua footer has no Abhyasi Bulletin link',
    'HFN-FTR-016': 'ua footer has no Daily Reflection link',
    'HFN-FTR-017': 'ua footer has no Whispers link',
    'HFN-CEL-': '/ua/celebrations/ does not exist (404) and is not linked from ua',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-UA-HDR-017 checks the Sign In button only)',
    'HFN-HOME-003': 'ua hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'ua hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'ua hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'ua home has no Guinness World Record banner',
    'HFN-HOME-008': 'ua home has no WATCH NOW banner',
    'HFN-HOME-017': 'ua home has no events block',
    'HFN-HOME-018': 'ua hero has no < > arrows',
    'HFN-HOME-029': 'ua home has no "Heartfulness stories" videos',
    'HFN-PRC-003': 'ua practices have no videos (audio only)',
    'HFN-PRC-005': 'ua practices have no "Find a trainer" call-to-action',
    'HFN-PRC-006': 'ua practices have no "Find a trainer" call-to-action',
    'HFN-PRC-012': 'ua Universal Prayer page has no PDF link',
    'HFN-MC-': 'ua masterclass page masterclasses_ua/ has no forms / language picker (HFN-UA-MC-001..005 cover its videos)',
'''

if __name__ == '__main__':
    main()
