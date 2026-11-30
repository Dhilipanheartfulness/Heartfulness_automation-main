"""
Generates the no-no Excel builders (build_hfn_no_no_scenarios.py + build_hfn_no_no_issue_log.py) from the no-en builders.

    python scripts/Heartfulness.org/gen_hfn_no_no_builders.py

DEFECTS / EXTRA are rebuilt from the no-no suite itself: every H.knownDefect(test, 'DEF-NONO-...', '<text>') in
tests/Heartfulness.org/no-no/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a no-no defect.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'no-no')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-NONO-HDR-1': ('Medium', 'Header / Footer / Donate', '', 'Donate sends Norwegian visitors to the India in-en contributions portal', 'P2', 'Wrong link / Locale', 'Link Donate to a Norway / Europe donation page'),
    'DEF-NONO-INI-1': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Initiatives page still uses the old layout (no sections, search filters, FAQ or card videos)', 'P2', 'Content / Migration', 'Migrate the no-no Initiatives page to the current design (as no-en)'),
    'DEF-NONO-CWU-1': ('Medium', 'Connect With Us', 'connect-with-us/', 'Technical contact form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links (as on the General tab)'),
    'DEF-NONO-VOL-1': ('Medium', 'Volunteer', 'volunteer/', 'Volunteer form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-NONO-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-NONO-MC-1': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-NONO-EVT-2': ('Medium', 'Events', 'events/', 'Events page lists no events at all ("Ingen hendelser")', 'P2', 'Data / Configuration', 'Publish Norway events or show the regional / global events'),
    'DEF-NONO-INI-2': ('Low', 'Initiatives / Translation', 'heartfulness-initiatives/', 'Brand name "Heartfulness" machine-translated several ways (Hjertefølelse, Hjertefullhet, Hjertelighet)', 'P3', 'Content / Translation', 'Keep the brand name "Heartfulness" untranslated everywhere'),
    'DEF-NONO-ABT-1': ('Low', 'About / Translation', 'babuji/', 'Babuji and Chariji pages show English BACK / PREVIOUS / NEXT', 'P3', 'Content / Translation', 'Use TILBAKE / TIDLIGERE / NESTE as on the other guide pages'),
    'DEF-NONO-BHM-1': ('Low', 'Bhandara Messages / Translation', 'bhandara-messages/', 'Norwegian page has an English browser title ("Bhandara Messages")', 'P3', 'Content / SEO', 'Use "Bhandara-meldinger | Heartfulness"'),
    'DEF-NONO-HOME-1': ('Low', 'Home / Accessibility', '', '"What\'s new" is role="button" + aria-hidden, not keyboard reachable', 'P3', 'Accessibility', 'Use a plain heading (or a real focusable tab)'),
    'DEF-NONO-CWU-3': ('Low', 'Connect With Us', 'connect-with-us/', 'Consent refers to the India Terms of Use ("... i India") on the Norway site', 'P3', 'Content / Legal', 'Use locale-neutral (or Norway) consent text'),
    'DEF-NONO-CWU-5': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-NONO-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-NONO-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-NONO-MC-2': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message ("gyldig Skriv inn navnet ditt")', 'P3', 'Content / Validation message', 'Use "Vennligst skriv inn et gyldig navn."'),
    'DEF-NONO-PRC-2': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-NONO-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-NONO-HS-2': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-NONO-EVT-1': ('Low', 'Events', 'events/', 'Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-NONO-404-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-NONO-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-NONO-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the no-no specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        for m in re.finditer(r"knownDefect\(test, '(DEF-NONO-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-NONO-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        for m in re.finditer(r"\[\s*'(DEF-NONO-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-NONO-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        for m in re.finditer(r"'(DEF-NONO-[A-Z0-9]+-\d+)'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'no-no', 'results.json')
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
                                m = re.match(r'(HFN-NONO-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(DEF-NONO-[A-Z0-9]+-\d+)\]', title):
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
        steps = f'1. Open /no-no/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = re.sub(r'(?s)\nTL_MSG = \{.*?\n\}\n', lambda _: TL_MSG, src)
    src = src.replace('Norway, English', 'Norway, Norwegian').replace('Norway English', 'Norway Norwegian')
    src = src.replace('DEF-NOEN-', 'DEF-NONO-').replace('HFN-NOEN-', 'HFN-NONO-')
    src = src.replace('build_hfn_no_en_', 'build_hfn_no_no_').replace('gen_hfn_no_en_', 'gen_hfn_no_no_')
    src = src.replace('no-en', 'no-no')
    src = src.replace('verified on the live site, 27-Nov-2026', 'verified on the live site, 30-Nov-2026')
    assert "'no-no', 'HFN_no-no_Test_Scenarios.xlsx'" in src, 'output path not switched to no-no'
    assert 'NOEN' not in src and 'no-en' not in src
    open(os.path.join(HERE, 'build_hfn_no_no_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Norway, English', 'Norway, Norwegian').replace('DEF-NOEN-', 'DEF-NONO-')
    log = log.replace("'no_en_scen', 'build_hfn_no_en_scenarios.py'", "'no_no_scen', 'build_hfn_no_no_scenarios.py'")
    log = log.replace('build_hfn_no-en_', 'build_hfn_no_no_').replace('no-en', 'no-no')
    assert 'build_hfn_no_no_scenarios.py' in log and 'no-en' not in log and 'no_en' not in log
    open(os.path.join(HERE, 'build_hfn_no_no_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_no_no_scenarios.py ({len(drows)} defects) and build_hfn_no_no_issue_log.py')


TL_MSG = '''
TL_MSG = {
    'This field is required': 'Dette feltet er obligatorisk',  # no-no: Norwegian validation messages
    'Please enter a valid email id': 'Vennligst skriv inn en gyldig e-post-ID',
}
'''

OMITTED = '''    'HFN-HDR-011': 'no-no Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-022': 'no-no Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'no-no Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-FTR-012': 'no-no footer has no Vraj Vaibhav Abhiyan link',
    'HFN-FTR-013': 'no-no footer has no Heartfulness Celebrations link',
    'HFN-CEL-': '/no-no/celebrations/ does not exist (404) and is not linked from no-no',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-NONO-HDR-017 checks the Sign In options only)',
    'HFN-HOME-003': 'no-no hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'no-no hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'no-no hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'no-no home has no Guinness World Record banner',
    'HFN-HOME-008': 'no-no home has no WATCH NOW banner',
    'HFN-HOME-016': 'no-no "Hva er nytt" panel has no Events item (Articles and Thought only)',
    'HFN-HOME-018': 'no-no hero has no < > arrows',
    'HFN-HOME-028': 'no-no home has no "Youth are the Future" story card (two cards only)',
    'HFN-HOME-029': 'no-no home has no "Heartfulness stories" videos',
    'HFN-HOME-03': 'no-no home has no "Heartfulness stories" videos / "Popular in Past" tab',
    'HFN-CWU-032': 'no-no contact page lists no WhatsApp numbers',
    'HFN-CWU-051': 'Covered by HFN-NONO-CWU-008 (the consent checkbox is on the General tab only)',
    'HFN-VOL-008': 'no-no Volunteer form has no Terms / Privacy links (DEF-NONO-VOL-1)',
    'HFN-VOL-009': 'no-no Volunteer form has no Terms / Privacy links (DEF-NONO-VOL-1)',
'''

if __name__ == '__main__':
    main()
