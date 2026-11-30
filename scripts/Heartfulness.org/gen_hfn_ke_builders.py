"""
Generates the ke Excel builders (build_hfn_ke_scenarios.py + build_hfn_ke_issue_log.py) from the no-en builders.

    python scripts/Heartfulness.org/gen_hfn_ke_builders.py

DEFECTS / EXTRA are rebuilt from the ke suite itself: every H.knownDefect(test, 'DEF-KE-...', '<text>') in
tests/Heartfulness.org/ke/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a ke defect.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'ke')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-KE-HDR-1': ('Medium', 'Header / Footer / Donate', '', 'Donate sends Kenyan visitors to the India in-en contributions portal (utm_region=IN)', 'P2', 'Wrong link / Locale', 'Link Donate to a Kenya / Africa donation page'),
    'DEF-KE-CWU-8': ('High', 'Connect With Us', 'connect-with-us/', 'Phone link shows +254737130929 but dials +254756163531', 'P1', 'Wrong data', 'Make the tel: link match the number shown (or show the number it dials)'),
    'DEF-KE-CWU-9': ('High', 'Connect With Us', 'connect-with-us/', '"info@heartfulness.org" opens a mail to a personal volunteer address', 'P1', 'Wrong data / Privacy', 'Point the mailto: at info@heartfulness.org (do not expose a personal address)'),
    'DEF-KE-BLG-1': ('Medium', 'Blogs', 'youth-are-future/', 'Magazine links without https:// open a ke 404 page', 'P2', 'Broken link', 'Use https://www.heartfulnessmagazine.com/ (absolute URL)'),
    'DEF-KE-CWU-10': ('Medium', 'Connect With Us / Volunteer', 'connect-with-us/', 'Consent Terms / Privacy links open the India pages (/in-en/terms, /in-en/privacy-policy)', 'P2', 'Wrong link / Locale / Legal', 'Link to /ke/terms/ and /ke/privacy-policy/'),
    'DEF-KE-BLG-2': ('Medium', 'Blogs', 'from-self-discovery-to-self-assurance/', 'Blog posts link to removed /in/ pages (404)', 'P2', 'Broken link', 'Update the links to the current pages (e.g. /ke/heartfulness-practices/)'),
    'DEF-KE-MC-1': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-KE-EVT-2': ('Medium', 'Events', 'events/', 'Events page lists no events at all ("No Events")', 'P2', 'Data / Configuration', 'Publish Kenya events or show the regional / global events'),
    'DEF-KE-INI-1': ('Medium', 'Initiatives', 'heartfulness-initiatives/', '"Explore retreats" opens the US retreat page (/us/retreat/)', 'P2', 'Wrong link / Locale', 'Link to /ke/wellness-retreats/'),
    'DEF-KE-INI-3': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Initiative card plays another card\'s video', 'P2', 'Content / Media', 'Link each card to its own video'),
    'DEF-KE-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-KE-HOME-1': ('Low', 'Home / Accessibility', '', '"What\'s new" is role="button" + aria-hidden, not keyboard reachable', 'P3', 'Accessibility', 'Use a plain heading (or a real focusable tab)'),
    'DEF-KE-CWU-3': ('Low', 'Connect With Us / Volunteer', 'connect-with-us/', 'Consent refers to the India Terms of Use on the Kenya site', 'P3', 'Content / Legal', 'Use locale-neutral (or Kenya) consent text'),
    'DEF-KE-CWU-4': ('Low', 'Connect With Us / Volunteer', 'connect-with-us/', 'Phone fields default to India (+91) instead of Kenya (+254)', 'P3', 'Usability / Locale', 'Default the dial code to +254'),
    'DEF-KE-CWU-5': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-KE-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-KE-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-KE-MC-2': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message ("valid Enter your Name")', 'P3', 'Content / Validation message', 'Use "Please enter a valid Name."'),
    'DEF-KE-MC-3': ('Low', 'Masterclass', 'masterclass/', 'Label typo "Enter you Email"', 'P3', 'Content', 'Change to "Enter your Email"'),
    'DEF-KE-PRC-2': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-KE-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-KE-HS-2': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-KE-EVT-1': ('Low', 'Events', 'events/', 'Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-KE-404-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-KE-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-KE-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the ke specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        for m in re.finditer(r"knownDefect\(test, '(DEF-KE-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-KE-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        for m in re.finditer(r"\[\s*'(DEF-KE-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-KE-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        for m in re.finditer(r"'(DEF-KE-[A-Z0-9]+-\d+)'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'ke', 'results.json')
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
                                m = re.match(r'(HFN-KE-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(DEF-KE-[A-Z0-9]+-\d+)\]', title):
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
        steps = f'1. Open /ke/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Norway, English', 'Kenya, English').replace('Norway English', 'Kenya English')
    src = src.replace('DEF-NOEN-', 'DEF-KE-').replace('HFN-NOEN-', 'HFN-KE-')
    src = src.replace('build_hfn_no_en_', 'build_hfn_ke_').replace('gen_hfn_no_en_', 'gen_hfn_ke_')
    src = src.replace('no-en', 'ke')
    src = src.replace('verified on the live site, 27-Nov-2026', 'verified on the live site, 30-Nov-2026')
    assert "'ke', 'HFN_ke_Test_Scenarios.xlsx'" in src, 'output path not switched to ke'
    assert 'NOEN' not in src and 'no-en' not in src
    open(os.path.join(HERE, 'build_hfn_ke_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Norway, English', 'Kenya, English').replace('DEF-NOEN-', 'DEF-KE-')
    log = log.replace("'no_en_scen', 'build_hfn_no_en_scenarios.py'", "'ke_scen', 'build_hfn_ke_scenarios.py'")
    log = log.replace('build_hfn_no-en_', 'build_hfn_ke_').replace('no-en', 'ke')
    assert 'build_hfn_ke_scenarios.py' in log and 'no-en' not in log and 'no_en' not in log
    open(os.path.join(HERE, 'build_hfn_ke_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_ke_scenarios.py ({len(drows)} defects) and build_hfn_ke_issue_log.py')


OMITTED = '''    'HFN-HDR-011': 'ke Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-022': 'ke Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'ke Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-026': 'ke Books submenu has no Ashtavakra Mahagita',
    'HFN-HDR-027': 'ke Books submenu has no The Heart Of Jainism',
    'HFN-HDR-028': 'ke Books submenu has no Holy Tirthankar',
    'HFN-FTR-012': 'ke footer has no Vraj Vaibhav Abhiyan link',
    'HFN-FTR-013': 'ke footer has no Heartfulness Celebrations link',
    'HFN-CEL-': '/ke/celebrations/ does not exist (404) and is not linked from ke',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-KE-HDR-017 checks the Sign In options only)',
    'HFN-HOME-003': 'ke hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'ke hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'ke hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'ke home has no Guinness World Record banner',
    'HFN-HOME-008': 'ke home has no WATCH NOW banner',
    'HFN-HOME-016': 'ke "What\\'s new" panel has no Events item (Articles and Thought only)',
    'HFN-HOME-018': 'ke hero has no < > arrows',
    'HFN-HOME-029': 'ke home has no "Heartfulness stories" videos',
    'HFN-HOME-03': 'ke home has no "Heartfulness stories" videos / "Popular in Past" tab',
    'HFN-CWU-023': 'ke Technical tab has no Address / Comments (General has them)',
    'HFN-CWU-032': 'ke contact page lists no WhatsApp numbers',
'''

if __name__ == '__main__':
    main()
