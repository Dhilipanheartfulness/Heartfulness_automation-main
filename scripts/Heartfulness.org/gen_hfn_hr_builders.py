"""
Generates the hr Excel builders (build_hfn_hr_scenarios.py + build_hfn_hr_issue_log.py) from the no-en builders.

    python scripts/Heartfulness.org/gen_hfn_hr_builders.py

DEFECTS / EXTRA are rebuilt from the hr suite itself: every H.knownDefect(test, 'DEF-HR-...', '<text>') in
tests/Heartfulness.org/hr/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a hr defect.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'hr')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-HR-HDR-1': ('Medium', 'Header / Footer / Donate', '', 'Donate sends Croatian visitors to the India in-en contributions portal', 'P2', 'Wrong link / Locale', 'Link Donate to a Croatia / Europe donation page'),
    'DEF-HR-HDR-4': ('Medium', 'Header / Books', '', 'Books > Designing Destiny links to daaji.org/designing-destiny (404)', 'P2', 'Broken link', 'Link to https://heartfulness.org/books/designing-destiny (as in-en)'),
    'DEF-HR-HOME-2': ('High', 'Home', '', '"Što je novo" > Misao link points to the STAGING server awsstaging.heartfulness.org', 'P1', 'Wrong link / Environment', 'Point the link to https://heartfulness.org/hr/one-beautiful-thought-archive/'),
    'DEF-HR-CWU-1': ('Medium', 'Connect With Us', 'connect-with-us/', 'General contact form has no consent checkbox / Terms / Privacy links', 'P2', 'Legal / Privacy', 'Add the consent checkbox with Terms and Privacy links (as on the Tehnički tab)'),
    'DEF-HR-CWU-2': ('Medium', 'Connect With Us', 'connect-with-us/', 'Croatian names with diacritics (Željko Šimić) rejected on the contact form', 'P2', 'Field validation / Locale', 'Accept Unicode letters (č ć đ š ž) in the name fields'),
    'DEF-HR-CWU-3': ('Medium', 'Connect With Us', 'connect-with-us/', 'Technical form consent refers to Heartfulness Institute INDIA terms on the Croatia site', 'P2', 'Legal / Locale', 'Reference the Croatian / global terms and privacy policy'),
    'DEF-HR-VOL-1': ('Medium', 'Volunteer', 'volunteer/', 'Volunteer form has no consent checkbox / Terms / Privacy links', 'P2', 'Legal / Privacy', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-HR-VOL-2': ('Medium', 'Volunteer', 'volunteer/', 'Croatian names with diacritics rejected on the Volunteer form', 'P2', 'Field validation / Locale', 'Accept Unicode letters in the name field'),
    'DEF-HR-MC-3': ('Medium', 'Masterclass', 'masterclass/', 'Masterclass language lists shifted: "Finski Španjolski" merged, later labels play the wrong video', 'P2', 'Functional / Content', 'Fix the language list so each label plays its own video'),
    'DEF-HR-MC-4': ('Medium', 'Masterclass', 'masterclass/', 'Croatian names with diacritics rejected on the masterclass forms', 'P2', 'Field validation / Locale', 'Accept Unicode letters in the name fields'),
    'DEF-HR-MC-5': ('Medium', 'Masterclass', 'masterclass/', 'Masterclass Question form does not require the consent checkbox', 'P2', 'Legal / Privacy', 'Make the consent checkbox mandatory (as on the Registration form)'),
    'DEF-HR-HS-3': ('Medium', 'Heartspots', 'heartspots/', 'Heartspots message pop-up rejects Croatian names with diacritics', 'P2', 'Field validation / Locale', 'Accept Unicode letters in the name field'),
    'DEF-HR-HS-4': ('Medium', 'Heartspots', 'heartspots/', 'Heartspots pop-up consent half English ("Terms & Uvjeti") and links to /global/terms', 'P2', 'Localisation / Legal', 'Translate the consent text and link /hr/terms/'),
    'DEF-HR-EVT-2': ('Medium', 'Events', 'events/', 'Events page lists no events at all ("Nema događaja")', 'P2', 'Content / Data', 'Publish hr events or show the global events'),
    'DEF-HR-OBT-1': ('Medium', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Thought archive opens in English; no Croatian in its language filter', 'P2', 'Localisation', 'Add Croatian thoughts / translate the filters'),
    'DEF-HR-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired April 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-HR-RET-2': ('Medium', 'Content / Branding', 'wellness-retreats/', 'Brand name "Heartfulness" machine-translated as "Srdačnost" / "srčanost"', 'P2', 'Content / Translation', 'Keep the brand name "Heartfulness" untranslated'),
    'DEF-HR-BLG-1': ('Medium', 'Blogs', 'blogs/', 'Blog posts carry the wrong browser tab title (e.g. "Doživite meditaciju")', 'P2', 'Content / SEO', 'Set each post\'s own title'),
    'DEF-HR-BHM-1': ('Medium', 'Bhandara Messages', 'bhandara-messages/', 'Bhandara poruke cards, buttons and Year filter are English', 'P2', 'Localisation', 'Translate the cards, buttons and filter'),
    'DEF-HR-SMK-1': ('Medium', 'Page health / SEO', '', 'Every /hr/ page declares <html lang="en">', 'P2', 'SEO / Accessibility', 'Set lang="hr" on hr pages'),
    'DEF-HR-INI-1': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Initiatives page not migrated to the in-en redesign', 'P2', 'Content / Layout', 'Migrate to the in-en layout'),
    'DEF-HR-HDR-2': ('Low', 'Header', '', 'About > "Tko Smo Mi" opens in a new tab (other hr items same tab)', 'P3', 'Navigation', 'Remove target=_blank'),
    'DEF-HR-HDR-3': ('Low', 'Header', '', 'Insights > Research item labelled "Uvidi" (same as the menu)', 'P3', 'Content / Translation', 'Label it "Istraživanje"'),
    'DEF-HR-HOME-1': ('Low', 'Home / Accessibility', '', '"What\'s new" title is role=button, aria-hidden, not keyboard reachable', 'P3', 'Accessibility', 'Use a real button or drop role=button / aria-hidden'),
    'DEF-HR-HOME-3': ('Low', 'Home / Accessibility', '', 'Heartfulness stories carousel has an empty <h2>', 'P3', 'Content / Accessibility', 'Add the section title "Heartfulness priče"'),
    'DEF-HR-CWU-4': ('Low', 'Connect With Us', 'connect-with-us/', 'Phone field defaults to India (+91) instead of Croatia (+385)', 'P3', 'Locale', 'Default the country code to +385'),
    'DEF-HR-CWU-5': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-HR-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-HR-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-HR-CWU-8': ('Low', 'Connect With Us', 'connect-with-us/', 'Contact form validation messages are English', 'P3', 'Localisation', 'Translate the validation messages (as on Volunteer / Masterclass)'),
    'DEF-HR-MC-1': ('Low', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P3', 'Content / Media', 'Re-upload or relink the Italian videos'),
    'DEF-HR-MC-2': ('Low', 'Masterclass', 'masterclass/', 'Name validation "Unesite važeći Unesite svoje ime." (label injected)', 'P3', 'Content / Translation', 'Use "Unesite važeće ime."'),
    'DEF-HR-ABT-1': ('Low', 'About', 'lalaji/', 'Guide pages show English BACK / PREVIOUS / NEXT links', 'P3', 'Localisation', 'Translate to NAZAD / PRETHODNA / SLJEDEĆA'),
    'DEF-HR-ABT-2': ('Low', 'About', 'lalaji/', 'Lalaji / Daaji page titles are raw URL slugs', 'P3', 'Content / SEO', 'Set the guides\' names as titles'),
    'DEF-HR-PRC-1': ('Low', 'Practices', 'heartfulness-practices/', 'Practices H1 "Četiri dnevno vježbe" is ungrammatical', 'P3', 'Content / Translation', 'Change to "Četiri dnevne vježbe"'),
    'DEF-HR-PRC-2': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer LISTEN AUDIO plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-HR-HS-2': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots" in the send-a-message pop-up', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-HR-EVT-1': ('Low', 'Events', 'events/', 'Clear filters leaves Event Type blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-HR-EVT-3': ('Low', 'Events', 'events/', 'Events filter values are English (All / Active / Archive ...)', 'P3', 'Localisation', 'Translate the dropdown values'),
    'DEF-HR-BLG-2': ('Low', 'Blogs', 'getting-better-sleep/', '"Spavajte bolje" post cites a thepolypost.com article that returns 404', 'P3', 'Broken link', 'Replace the source link with a working / archived copy'),
    'DEF-HR-SMK-2': ('Low', 'Page health / SEO', 'meditate-online/', 'Meditate-online page has no H1 / H2 heading', 'P3', 'SEO / Accessibility', 'Add a page heading (H1)'),
    'DEF-HR-404-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
    'DEF-HR-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-HR-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the hr specs (knownDefect calls + config tables)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        for m in re.finditer(r"knownDefect\(test, '(DEF-HR-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-HR-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        for m in re.finditer(r"\[\s*'(DEF-HR-[A-Z0-9]+-\d+)', '((?:\\'|[^'])*)'\s*\]", src):
            line_start = src.rfind('\n', 0, m.start()) + 1
            tc = re.findall(r"'(HFN-HR-[A-Z]+-[0-9A-Za-z]+)'", src[line_start:m.start()])
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[0] if tc else ''))
        for m in re.finditer(r"'(DEF-HR-[A-Z0-9]+-\d+)'", src):
            if m.group(1) not in out and m.group(1) in META:
                out[m.group(1)] = (META[m.group(1)][3], '')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    report = os.path.join(ROOT, 'data', 'Heartfulness.org', 'hr', 'results.json')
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
                                m = re.match(r'(HFN-HR-[A-Z]+-[0-9A-Za-z]+) \|', title)
                                for d in re.findall(r'\[(DEF-HR-[A-Z0-9]+-\d+)\]', title):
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
        steps = f'1. Open /hr/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_no_en_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = re.sub(r'(?s)\nTL_MSG = \{.*?\n\}\n', lambda _: TL_MSG, src)
    src = src.replace('Norway, English', 'Croatia, Croatian').replace('Norway English', 'Croatia Croatian')
    src = src.replace('DEF-NOEN-', 'DEF-HR-').replace('HFN-NOEN-', 'HFN-HR-')
    src = src.replace('build_hfn_no_en_', 'build_hfn_hr_').replace('gen_hfn_no_en_', 'gen_hfn_hr_')
    src = src.replace('no-en', 'hr')
    src = src.replace('verified on the live site, 27-Nov-2026', 'verified on the live site, 02-Dec-2026')
    assert "'hr', 'HFN_hr_Test_Scenarios.xlsx'" in src, 'output path not switched to hr'
    assert 'NOEN' not in src and 'no-en' not in src
    open(os.path.join(HERE, 'build_hfn_hr_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_no_en_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Norway, English', 'Croatia, Croatian').replace('DEF-NOEN-', 'DEF-HR-')
    log = log.replace("'no_en_scen', 'build_hfn_no_en_scenarios.py'", "'hr_scen', 'build_hfn_hr_scenarios.py'")
    log = log.replace('build_hfn_no-en_', 'build_hfn_hr_').replace('no-en', 'hr')
    assert 'build_hfn_hr_scenarios.py' in log and 'no-en' not in log and 'no_en' not in log
    open(os.path.join(HERE, 'build_hfn_hr_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_hr_scenarios.py ({len(drows)} defects) and build_hfn_hr_issue_log.py')


TL_MSG = '''
TL_MSG = {
    'This field is required': 'Ovo polje je obavezno',  # hr: Croatian messages (contact form still English - DEF-HR-CWU-8)
    'Please enter a valid email id': 'Unesite važeći ID e-pošte',
}
'''

OMITTED = '''    'HFN-HDR-011': 'hr Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-022': 'hr Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'hr Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-FTR-012': 'hr footer has no Vraj Vaibhav Abhiyan link',
    'HFN-FTR-013': 'hr footer has no Heartfulness Celebrations link',
    'HFN-FTR-020': 'hr footer has no Refund Policy link',
    'HFN-LGL-003': 'hr has no Refund Policy page',
    'HFN-CEL-': '/hr/celebrations/ does not exist (404) and is not linked from hr',
    'HFN-AUTH': 'Sign-in out of scope for locales (HFN-HR-HDR-017 checks the Sign In options only)',
    'HFN-HOME-003': 'hr hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'hr hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'hr hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'hr home has no Guinness World Record banner',
    'HFN-HOME-008': 'hr home has no WATCH NOW banner',
    'HFN-HOME-016': 'hr "Što je novo" panel has no Events item (Članci and Misao only)',
    'HFN-HOME-018': 'hr hero has no < > arrows',
    'HFN-CWU-011c': 'hr General tab has no City picker',
    'HFN-CWU-032': 'hr contact page lists no WhatsApp numbers',
    'HFN-CWU-033': 'hr General form has no consent checkbox (DEF-HR-CWU-1)',
    'HFN-CWU-034': 'hr General form has no consent checkbox (DEF-HR-CWU-1)',
    'HFN-CWU-051': 'Covered by the hr Tehnički consent scenarios',
    'HFN-VOL-009': 'hr Volunteer form has no Terms / Privacy links (DEF-HR-VOL-1)',
    'HFN-INI-0': 'hr Initiatives page uses the old 13-card layout (no search / FAQ / section navigation - DEF-HR-INI-1)',
    'HFN-BLG-003': 'hr blog has 4 posts on one page (no pagination)',
    'HFN-BLG-023': 'hr blog has 4 posts on one page (no pagination)',
    'HFN-BLG-024': 'hr blog has 4 posts on one page (no pagination)',
'''

if __name__ == '__main__':
    main()
