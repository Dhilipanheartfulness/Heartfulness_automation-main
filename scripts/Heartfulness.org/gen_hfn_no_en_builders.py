"""
Generates the no-en Excel builders (build_hfn_no_en_scenarios.py + build_hfn_no_en_issue_log.py) from the ro builders.

    python scripts/Heartfulness.org/gen_hfn_no_en_builders.py

DEFECTS / EXTRA are rebuilt from the no-en suite itself: every H.knownDefect(test, 'DEF-NOEN-...', '<text>') in
tests/Heartfulness.org/no-en/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a no-en defect.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'no-en')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-NOEN-HDR-1': ('Medium', 'Header / Footer / Donate', '', 'Donate sends Norwegian visitors to the India in-en portal', 'P2', 'Wrong link / Locale', 'Link Donate to a Norway / Europe donation page'),
    'DEF-NOEN-FTR-1': ('Medium', 'Footer', '', 'Footer "Trainers" opens the US Heartspots page (/us/heartspots/)', 'P2', 'Wrong link / Locale', 'Link Trainers to /no-en/heartspots/'),
    'DEF-NOEN-HOME-2': ('Medium', 'Home', '', '"What\'s new" Thought opens the US thought archive (/us/...)', 'P2', 'Wrong link / Locale', 'Link to /no-en/one-beautiful-thought-archive/'),
    'DEF-NOEN-PRC-1': ('Medium', 'Practices', 'heartfulness-practices/', 'Universal prayer "Read More" opens the US page (/us/universal-prayer/)', 'P2', 'Wrong link / Locale', 'Link to /no-en/universal-prayer/'),
    'DEF-NOEN-INI-1': ('Medium', 'Initiatives', 'heartfulness-initiatives/', '"Explore retreats" opens the US retreat page (/us/retreat/)', 'P2', 'Wrong link / Locale', 'Link to /no-en/wellness-retreats/'),
    'DEF-NOEN-CWU-1': ('Medium', 'Connect With Us', 'connect-with-us/', 'General contact form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links (as on the Technical tab)'),
    'DEF-NOEN-VOL-1': ('Medium', 'Volunteer', 'volunteer/', 'Volunteer form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-NOEN-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-NOEN-MC-1': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-NOEN-EVT-2': ('Medium', 'Events', 'events/', 'Events page lists no events at all ("No Events")', 'P2', 'Data / Configuration', 'Publish no-en events or show the regional / global events'),
    'DEF-NOEN-BLG-3': ('Low', 'Blogs', 'heartful-suggestions/', 'Blog PREVIOUS / NEXT links are inconsistent (most NEXT go to Becoming Whole)', 'P3', 'Navigation', 'Generate PREVIOUS / NEXT from the listing order'),
    'DEF-NOEN-INI-3': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Initiative card plays another card\'s video', 'P2', 'Content / Media', 'Link each card to its own video'),
    'DEF-NOEN-BHM-1': ('Low', 'Bhandara Messages', 'bhandara-messages/', 'English page has a Norwegian browser title ("Bhandara-meldinger")', 'P3', 'Content / SEO', 'Use "Bhandara Messages | Heartfulness" on no-en'),
    'DEF-NOEN-HOME-1': ('Low', 'Home / Accessibility', '', '"What\'s new" is role="button" + aria-hidden, not keyboard reachable', 'P3', 'Accessibility', 'Use a plain heading (or a real focusable tab)'),
    'DEF-NOEN-CWU-2': ('Low', 'Connect With Us', 'connect-with-us/', 'Technical form label typo "Mesasge"', 'P3', 'Content', 'Change to "Message"'),
    'DEF-NOEN-CWU-3': ('Low', 'Connect With Us', 'connect-with-us/', 'Consent refers to the India Terms of Use on the Norway site', 'P3', 'Content / Legal', 'Use locale-neutral (or Norway) consent text'),
    'DEF-NOEN-CWU-4': ('Low', 'Connect With Us / Volunteer', 'connect-with-us/', 'Phone fields default to the United States (+1)', 'P3', 'Usability', 'Default the dial code to +47'),
    'DEF-NOEN-CWU-5': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-NOEN-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-NOEN-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-NOEN-MC-2': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message ("valid Enter your Name")', 'P3', 'Content / Validation message', 'Use "Please enter a valid Name."'),
    'DEF-NOEN-MC-3': ('Low', 'Masterclass', 'masterclass/', 'Label typo "Enter you Email"', 'P3', 'Content', 'Change to "Enter your Email"'),
    'DEF-NOEN-PRC-2': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-NOEN-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-NOEN-HS-2': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-NOEN-EVT-1': ('Low', 'Events', 'events/', 'Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-NOEN-404-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-NOEN-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-NOEN-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the no-en specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        # knownDefect(test, 'DEF-NOEN-X-n', '...') inside a test('HFN-NOEN-...'
        for m in re.finditer(r"knownDefect\(test, '(DEF-NOEN-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-NOEN-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        # ['DEF-NOEN-X-n', '...'] in config tables (16_Mobile, 03_Footer, 11_Initiatives)
        for m in re.finditer(r"\[\s*'(DEF-NOEN-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-NOEN-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        # any other reference (e.g. 11_Initiatives VIDEOS table: [card, /title/, 'DEF-NOEN-INI-3']) - summary from META
        for m in re.finditer(r"'(DEF-NOEN-[A-Z0-9]+-\d+)'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    # Scenarios with generated titles (table loops) are linked from the last run's report, when it exists.
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'no-en', 'results.json')
    if os.path.exists(report):
        import json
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
                                m = re.match(r'(HFN-NOEN-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(DEF-NOEN-[A-Z0-9]+-\d+)\]', title):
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
        steps = f'1. Open /no-en/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_ro_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nTL_MSG = \{.*?\n\}\n', "\nTL_MSG = {\n    'This field is required': 'This field is required',  # no-en: same English messages as in-en\n}\n", src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Romanian messages', 'English messages').replace('(Romanian)', '(Norway, English)').replace('Romanian', 'Norway English')
    src = src.replace('DEF-RO-', 'DEF-NOEN-').replace('HFN-RO-', 'HFN-NOEN-')
    src = re.sub(r'(?<![A-Za-z])ro(?![A-Za-z])', 'no-en', src)
    src = src.replace('build_hfn_no-en_', 'build_hfn_no_en_').replace('gen_hfn_no-en_', 'gen_hfn_no_en_')
    src = src.replace(r"DEF-NOEN-[A-Z]+-\d+", r"DEF-NOEN-[A-Z0-9]+-\d+")  # no-en ids include DEF-NOEN-404-1
    src = src.replace('# no-en defects - GENERATED by gen_hfn_ro_builders.py', '# no-en defects - GENERATED by gen_hfn_no_en_builders.py')
    assert "'no-en', 'HFN_no-en_Test_Scenarios.xlsx'" in src, 'output path not switched to no-en'
    open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_ro_issue_log.py'), encoding='utf-8').read()
    log = log.replace('(Romanian)', '(Norway, English)').replace('DEF-RO-', 'DEF-NOEN-')
    log = re.sub(r'(?<![A-Za-z])ro(?![A-Za-z])', 'no-en', log)
    log = log.replace("'no-en_scen', 'build_hfn_no-en_scenarios.py'", "'no_en_scen', 'build_hfn_no_en_scenarios.py'")
    assert 'build_hfn_no_en_scenarios.py' in log
    open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_no_en_scenarios.py ({len(drows)} defects) and build_hfn_no_en_issue_log.py')


OMITTED = '''    'HFN-HDR-011': 'no-en Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-022': 'no-en Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'no-en Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-FTR-012': 'no-en footer has no Vraj Vaibhav Abhiyan link',
    'HFN-FTR-013': 'no-en footer has no Heartfulness Celebrations link',
    'HFN-CEL-': '/no-en/celebrations/ does not exist (404) and is not linked from no-en',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-NOEN-HDR-017 checks the Sign In options only)',
    'HFN-HOME-003': 'no-en hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'no-en hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'no-en hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'no-en home has no Guinness World Record banner',
    'HFN-HOME-008': 'no-en home has no WATCH NOW banner',
    'HFN-HOME-016': 'no-en "What\\'s new" panel has no Events item (Articles and Thought only)',
    'HFN-HOME-018': 'no-en hero has no < > arrows',
    'HFN-HOME-029': 'no-en home has no "Heartfulness stories" videos',
    'HFN-HOME-03': 'no-en home has no "Heartfulness stories" videos / "Popular in Past" tab',
    'HFN-CWU-011c': 'no-en General tab: Description is mandatory (covered by HFN-NOEN-CWU-011); the optional message is on the Technical tab (HFN-NOEN-CWU-040b)',
    'HFN-CWU-023': 'no-en Technical tab has no Address / Comments (the tabs are reversed - General has them)',
    'HFN-CWU-032': 'no-en contact page lists no WhatsApp numbers',
    'HFN-CWU-033': 'no-en General form has no consent links (DEF-NOEN-CWU-1); Technical links checked by HFN-NOEN-CWU-052',
    'HFN-CWU-034': 'no-en General form has no consent links (DEF-NOEN-CWU-1); Technical links checked by HFN-NOEN-CWU-052',
    'HFN-CWU-051': 'Covered by HFN-NOEN-CWU-008 (the consent checkbox is on the Technical tab only)',
    'HFN-VOL-008': 'no-en Volunteer form has no Terms / Privacy links (DEF-NOEN-VOL-1)',
    'HFN-VOL-009': 'no-en Volunteer form has no Terms / Privacy links (DEF-NOEN-VOL-1)',
'''

if __name__ == '__main__':
    main()
