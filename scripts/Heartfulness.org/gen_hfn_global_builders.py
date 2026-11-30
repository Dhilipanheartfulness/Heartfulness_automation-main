"""
Generates the global Excel builders (build_hfn_global_scenarios.py + build_hfn_global_issue_log.py) from the no-en builders.

    python scripts/Heartfulness.org/gen_hfn_global_builders.py

DEFECTS / EXTRA are rebuilt from the global suite itself: every H.knownDefect(test, 'DEF-GLOBAL-...', '<text>') in
tests/Heartfulness.org/global/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a global defect.

global defect IDs come in two styles: DEF-GLOBAL-0nn (inherited from the in-en DEF-0nn defects) and
DEF-GLOBAL-<AREA>-n (found on global / inherited from no-en).
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'global')
DEF_RE = r'DEF-GLOBAL-(?:[A-Z0-9]+-)?\d+'

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-GLOBAL-HDR-1': ('Medium', 'Header / Footer / Donate', '', 'Donate sends global visitors to the India in-en contributions portal', 'P2', 'Wrong link / Locale', 'Link Donate to a global donation page'),
    'DEF-GLOBAL-ABT-1': ('Medium', 'About', 'lalaji/', 'Lalaji / Babuji / Chariji BACK / PREVIOUS / NEXT go to /en/ pages', 'P2', 'Wrong link / Locale', 'Link the guide navigation to the /global/ pages'),
    'DEF-GLOBAL-CWU-1': ('Medium', 'Connect With Us', 'connect-with-us/', 'General contact form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links (as on the Technical tab)'),
    'DEF-GLOBAL-VOL-1': ('Medium', 'Volunteer', 'volunteer/', 'Volunteer form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-GLOBAL-MC-1': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-GLOBAL-021': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Initiative card plays another card\'s video', 'P2', 'Content / Media', 'Link each card to its own video'),
    'DEF-GLOBAL-025': ('Low', 'Home', '', 'Volunteer section title is mobile-only; desktop shows another heading', 'P3', 'Content / Layout', 'Show "Volunteer At Heartfulness" on desktop too'),
    'DEF-GLOBAL-012': ('Low', 'Home / Accessibility', '', 'Hero tabs are div role="button" without tabindex (not keyboard reachable)', 'P3', 'Accessibility', 'Use real buttons / add tabindex'),
    'DEF-GLOBAL-014': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-GLOBAL-016': ('Low', 'Events', 'events/', 'Clear filters leaves event type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-GLOBAL-018': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-GLOBAL-019': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-GLOBAL-020': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-GLOBAL-022': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-GLOBAL-023': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
    'DEF-GLOBAL-024': ('Low', 'Responsive / Blogs', 'heartfulness-blogs/', 'Blog pagination wider than the phone screen (« and » cut off)', 'P3', 'Responsive layout', 'Let the pagination wrap or shrink on phones'),
    'DEF-GLOBAL-CWU-2': ('Low', 'Connect With Us', 'connect-with-us/', 'Technical form label typo "Mesasge"', 'P3', 'Content', 'Change to "Message"'),
    'DEF-GLOBAL-CWU-3': ('Low', 'Connect With Us', 'connect-with-us/', 'Consent refers to the India Terms of Use on the global site', 'P3', 'Content / Legal', 'Use locale-neutral consent text'),
    'DEF-GLOBAL-CWU-5': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-GLOBAL-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-GLOBAL-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-GLOBAL-MC-2': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message ("valid Enter your Name")', 'P3', 'Content / Validation message', 'Use "Please enter a valid Name."'),
    'DEF-GLOBAL-MC-3': ('Low', 'Masterclass', 'masterclass/', 'Label typo "Enter you Email"', 'P3', 'Content', 'Change to "Enter your Email"'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the global specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        for m in re.finditer(r"knownDefect\(test, '(" + DEF_RE + r")', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-GLOBAL-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        for m in re.finditer(r"\[\s*'(" + DEF_RE + r")', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-GLOBAL-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        for m in re.finditer(r"'(" + DEF_RE + r")'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'global', 'results.json')
    triggered = set()
    if os.path.exists(report):
        titles = []

        def walk(node):
            for s in node.get('suites', []):
                walk(s)
            for sp in node.get('specs', []):
                for t in sp.get('tests', []):
                    for res in t.get('results', [])[-1:]:
                        for a in res.get('annotations', []):
                            if a.get('type') == 'scenario':
                                rec = json.loads(a['description'])
                                title = rec.get('title', '')
                                m = re.match(r'(HFN-GLOBAL-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(' + DEF_RE + r')\]', title):
                                    if m:
                                        titles.append((m.group(1), d))
                                if rec.get('status') == 'known-defect':
                                    triggered.update(re.findall(DEF_RE, rec.get('error') or ''))
        walk(json.load(open(report, encoding='utf-8')))
        for tc, d in titles:
            if d in found and not found[d][1]:
                found[d] = (found[d][0], tc)
        # report only defects the last run really hit (conditional knownDefect calls may not trigger)
        found = {d: v for d, v in found.items() if d in triggered}
    missing = sorted(set(found) - set(META))
    if missing:
        raise SystemExit(f'META missing for: {missing}')
    unused = sorted(set(META) - set(found))
    if unused:
        print('note - META entries not hit by the last run (fixed / removed):', unused)
    ids = sorted(found, key=lambda d: (SEV_ORDER[META[d][0]], d))
    drows, extra = [], []
    for d in ids:
        sev, area, path, short, pri, cat, fix = META[d]
        summary, tc = found[d]
        steps = f'1. Open /global/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Norway, English', 'Global, English').replace('Norway English', 'Global English')
    src = src.replace(r"DEF-NOEN-[A-Z0-9]+-\d+", DEF_RE)
    src = src.replace('DEF-NOEN-', 'DEF-GLOBAL-').replace('HFN-NOEN-', 'HFN-GLOBAL-')
    src = src.replace('build_hfn_no_en_', 'build_hfn_global_').replace('gen_hfn_no_en_', 'gen_hfn_global_')
    src = src.replace('no-en', 'global')
    src = src.replace('verified on the live site, 27-Nov-2026', 'verified on the live site, 30-Nov-2026')
    assert "'global', 'HFN_global_Test_Scenarios.xlsx'" in src, 'output path not switched to global'
    assert 'NOEN' not in src and 'no-en' not in src
    open(os.path.join(HERE, 'build_hfn_global_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Norway, English', 'Global, English').replace('DEF-NOEN-', 'DEF-GLOBAL-')
    log = log.replace("'no_en_scen', 'build_hfn_no_en_scenarios.py'", "'global_scen', 'build_hfn_global_scenarios.py'")
    log = log.replace('build_hfn_no-en_', 'build_hfn_global_').replace('no-en', 'global')
    assert 'build_hfn_global_scenarios.py' in log and 'no-en' not in log and 'no_en' not in log
    open(os.path.join(HERE, 'build_hfn_global_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_global_scenarios.py ({len(drows)} defects) and build_hfn_global_issue_log.py')


OMITTED = '''    'HFN-CEL-': '/global/celebrations/ does not exist (404) - the global menu and footer link to the in-en Celebrations page',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-GLOBAL-HDR-017 checks the Sign In options only)',
    'HFN-CWU-032': 'global contact page lists no WhatsApp numbers',
    'HFN-CWU-033': 'global General form has no consent links (DEF-GLOBAL-CWU-1); Technical links checked by HFN-GLOBAL-CWU-052',
    'HFN-CWU-034': 'global General form has no consent links (DEF-GLOBAL-CWU-1); Technical links checked by HFN-GLOBAL-CWU-052',
    'HFN-VOL-008': 'global Volunteer form has no Terms / Privacy links (DEF-GLOBAL-VOL-1)',
    'HFN-VOL-009': 'global Volunteer form has no Terms / Privacy links (DEF-GLOBAL-VOL-1)',
'''

if __name__ == '__main__':
    main()
