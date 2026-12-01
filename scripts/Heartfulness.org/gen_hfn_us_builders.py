"""
Generates the us Excel builders (build_hfn_us_scenarios.py + build_hfn_us_issue_log.py) from the no-en builders.

    python scripts/Heartfulness.org/gen_hfn_us_builders.py

DEFECTS / EXTRA are rebuilt from the us suite itself: every H.knownDefect(test, 'DEF-US-...', '<text>') in
tests/Heartfulness.org/us/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a us defect.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'us')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-US-MC-4': ('High', 'Masterclass', 'masterclass/', 'Masterclass consent Terms / Privacy links open 404 pages (/us/privacy/, /us/terms-of-use/)', 'P1', 'Broken link / Legal', 'Link to /us/terms/ and /us/privacy-policy/'),
    'DEF-US-HDR-1': ('Medium', 'Header / Footer / Donate', '', 'Donate sends US visitors to the India in-en contributions portal', 'P2', 'Wrong link / Locale', 'Link Donate to the US donation page'),
    'DEF-US-CWU-10': ('Medium', 'Volunteer', 'volunteer/', 'Volunteer consent Terms / Privacy links open the India pages (/in/terms, /in/privacy-policy)', 'P2', 'Wrong link / Locale / Legal', 'Link to /us/terms/ and /us/privacy-policy/ (as the Contact forms do)'),
    'DEF-US-MC-1': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-US-EVT-2': ('Medium', 'Events', 'events/', 'Events page lists no events at all ("No Events")', 'P2', 'Data / Configuration', 'Publish US events or show the regional / global events'),
    'DEF-US-INI-3': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Initiative card plays another card\'s video', 'P2', 'Content / Media', 'Link each card to its own video'),
    'DEF-US-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-US-HOME-1': ('Low', 'Home / Accessibility', '', '"What\'s new" is role="button" + aria-hidden, not keyboard reachable', 'P3', 'Accessibility', 'Use a plain heading (or a real focusable tab)'),
    'DEF-US-CWU-3': ('Low', 'Connect With Us / Volunteer', 'connect-with-us/', 'Consent refers to the India Terms of Use on the US site', 'P3', 'Content / Legal', 'Use locale-neutral (or US) consent text'),
    'DEF-US-CWU-5': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-US-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-US-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-US-MC-2': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message ("valid Enter your Name")', 'P3', 'Content / Validation message', 'Use "Please enter a valid Name."'),
    'DEF-US-MC-3': ('Low', 'Masterclass', 'masterclass/', 'Label typo "Enter you Email"', 'P3', 'Content', 'Change to "Enter your Email"'),
    'DEF-US-PRC-2': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-US-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-US-HS-2': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-US-EVT-1': ('Low', 'Events', 'events/', 'Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-US-404-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-US-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-US-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
    'DEF-US-RSP-3': ('Low', 'Responsive', 'heartfulness-blogs/', 'Blog list arrow links stick out of the phone screen', 'P3', 'Layout', 'Keep the carousel arrows inside the viewport'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the us specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        for m in re.finditer(r"knownDefect\(test, '(DEF-US-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-US-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        for m in re.finditer(r"\[\s*'(DEF-US-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-US-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        for m in re.finditer(r"'(DEF-US-[A-Z0-9]+-\d+)'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'us', 'results.json')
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
                                m = re.match(r'(HFN-US-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(DEF-US-[A-Z0-9]+-\d+)\]', title):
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
        steps = f'1. Open /us/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Norway, English', 'United States, English').replace('Norway English', 'Kenya English')
    src = src.replace('DEF-NOEN-', 'DEF-US-').replace('HFN-NOEN-', 'HFN-US-')
    src = src.replace('build_hfn_no_en_', 'build_hfn_us_').replace('gen_hfn_no_en_', 'gen_hfn_us_')
    src = src.replace('no-en', 'us')
    src = src.replace('verified on the live site, 27-Nov-2026', 'verified on the live site, 01-Dec-2026')
    assert "'us', 'HFN_us_Test_Scenarios.xlsx'" in src, 'output path not switched to us'
    assert 'NOEN' not in src and 'no-en' not in src
    open(os.path.join(HERE, 'build_hfn_us_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Norway, English', 'United States, English').replace('DEF-NOEN-', 'DEF-US-')
    log = log.replace("'no_en_scen', 'build_hfn_no_en_scenarios.py'", "'us_scen', 'build_hfn_us_scenarios.py'")
    log = log.replace('build_hfn_no-en_', 'build_hfn_us_').replace('no-en', 'us')
    assert 'build_hfn_us_scenarios.py' in log and 'no-en' not in log and 'no_en' not in log
    open(os.path.join(HERE, 'build_hfn_us_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_us_scenarios.py ({len(drows)} defects) and build_hfn_us_issue_log.py')


OMITTED = '''    'HFN-HDR-011': 'us Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-022': 'us Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'us Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-026': 'us Books submenu has no Ashtavakra Mahagita',
    'HFN-HDR-027': 'us Books submenu has no The Heart Of Jainism',
    'HFN-HDR-028': 'us Books submenu has no Holy Tirthankar',
    'HFN-FTR-012': 'us footer has no Vraj Vaibhav Abhiyan link',
    'HFN-FTR-013': 'us footer has no Heartfulness Celebrations link',
    'HFN-CEL-': '/us/celebrations/ does not exist (404) and is not linked from us',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-US-HDR-017 checks the Sign In options only)',
    'HFN-HOME-003': 'us hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'us hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'us hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'us home has no Guinness World Record banner',
    'HFN-HOME-008': 'us home has no WATCH NOW banner',
    'HFN-HOME-016': 'us "What\\'s new" panel has no Events item (Articles and Thought only)',
    'HFN-HOME-018': 'us hero has no < > arrows',
    'HFN-HOME-029': 'us home has no "Heartfulness stories" videos',
    'HFN-HOME-03': 'us home has no "Heartfulness stories" videos / "Popular in Past" tab',
    'HFN-CWU-023': 'us Technical tab has no Address / Comments (General has them)',
'''

if __name__ == '__main__':
    main()
