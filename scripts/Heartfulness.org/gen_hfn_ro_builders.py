"""
Generates the ro Excel builders (build_hfn_ro_scenarios.py + build_hfn_ro_issue_log.py) from the si builders.

    python scripts/Heartfulness.org/gen_hfn_ro_builders.py

DEFECTS / EXTRA are rebuilt from the ro suite itself: every H.knownDefect(test, 'DEF-RO-...', '<text>') in
tests/Heartfulness.org/ro/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a ro defect.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'ro')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-RO-CWU-1': ('High', 'Connect With Us', 'connect-with-us/', '"Tehnic" tab crashes the Connect With Us page', 'P1', 'Functional / Crash', 'Fix the Technical form (null .map) so the tab renders'),
    'DEF-RO-CWU-9': ('High', 'Connect With Us', 'connect-with-us/', 'Contact form rejects names with Romanian diacritics', 'P1', 'Field validation', 'Allow ș ț ă â î in the name fields'),
    'DEF-RO-MC-5': ('High', 'Masterclass', 'masterclass/', 'Masterclass registration rejects names with Romanian diacritics', 'P1', 'Field validation', 'Allow ș ț ă â î in the name field'),
    'DEF-RO-MC-6': ('Low', 'Masterclass', 'masterclass/', '"daaji.org" link opens in the same tab (leaves the masterclass page)', 'P3', 'Usability', 'Add target="_blank" rel="noopener" to the daaji.org link'),
    'DEF-RO-VOL-4': ('High', 'Volunteer', 'volunteer/', 'Volunteer form rejects names with Romanian diacritics', 'P1', 'Field validation', 'Allow ș ț ă â î in the name field'),
    'DEF-RO-VOL-1': ('High', 'Volunteer', 'volunteer/', 'Volunteer page has no form', 'P1', 'Missing feature', 'Render the volunteer form'),
    'DEF-RO-CWU-2': ('Medium', 'Connect With Us', 'connect-with-us/', 'Contact form validation messages in English', 'P2', 'Translation', 'Translate the messages ("Acest câmp este obligatoriu", ...)'),
    'DEF-RO-CWU-3': ('Medium', 'Connect With Us', 'connect-with-us/', 'Contact form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-RO-VOL-2': ('Medium', 'Volunteer', 'volunteer/', 'Volunteer form has no consent / Terms / Privacy links', 'P2', 'Legal / Usability', 'Add the consent checkbox with Terms and Privacy links'),
    'DEF-RO-HDR-1': ('Medium', 'Header / Donate', '', 'Donate sends Romanian visitors to the India in-en portal', 'P2', 'Wrong link / Locale', 'Link Donații to a Romania / Europe donation page'),
    'DEF-RO-HS-2': ('Medium', 'Heartspots', 'heartspots/', 'Heartspots page not translated (English)', 'P2', 'Translation', 'Translate the search, tabs, cards and pop-up'),
    'DEF-RO-EVT-1': ('Medium', 'Events', 'events/', 'Events page lists no events at all', 'P2', 'Data / Configuration', 'Publish ro events or show the regional / global events'),
    'DEF-RO-MC-3': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-RO-BRK-1': ('Medium', 'Masterclass', 'masterclass/', 'Malformed "[masterclass@heartfulness.org" link opens a 404 page', 'P2', 'Broken link', 'Make it a mailto:masterclass@heartfulness.org link'),
    'DEF-RO-BRK-2': ('Medium', 'Simple practices', 'simple-heartfulness-practices/', 'Designing Destiny book link opens a 404 page (/us/designing-destiny/)', 'P2', 'Broken link', 'Link the book to its live page (e.g. heartfulness.org/designing-destiny or the publisher page)'),
    'DEF-RO-PRC-3': ('Medium', 'Practices', 'heartfulness-practices/', 'Practice audio is the English recording on the Romanian page', 'P2', 'Content / Translation', 'Publish / link the Romanian practice recordings'),
    'DEF-RO-INI-3': ('Medium', 'Initiatives', 'heartfulness-initiatives/', 'Card buttons mistranslated "ȘTIE MAI MULTE" ("knows more")', 'P2', 'Translation', 'Use "AFLĂ MAI MULTE"'),
    'DEF-RO-ABT-2': ('Medium', 'About / Blogs / Thought archive', 'lalaji/', 'BACK link mistranslated "SPATE" (body part)', 'P2', 'Translation', 'Use "ÎNAPOI"'),
    'DEF-RO-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-RO-SMK-2': ('Medium', 'Page health / Accessibility', '', 'html lang="en" on Romanian pages', 'P2', 'Accessibility / SEO', 'Set lang="ro" on /ro/ pages'),
    'DEF-RO-CP-1': ('Medium', 'Legal', 'terms/', 'Terms of Use page not translated', 'P2', 'Translation / Legal', 'Publish the Romanian Terms of Use'),
    'DEF-RO-BLG-1': ('Medium', 'Blogs', 'becoming-whole/', 'Blog post with an empty browser title ("| Heartfulness")', 'P2', 'Content / SEO', 'Give the post its title ("Devenind întreg")'),
    'DEF-RO-RSP-3': ('Medium', 'Responsive', '', 'Page does not fit the phone screen', 'P2', 'Layout / Responsive', 'Constrain the overflowing block to the screen width'),
    'DEF-RO-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-RO-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-RO-CWU-8': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-RO-VOL-3': ('Low', 'Volunteer', 'volunteer/', 'Volunteer phone defaults to India +91', 'P3', 'Usability', 'Default the dial code to +40'),
    'DEF-RO-EVT-2': ('Low', 'Events', 'events/', 'Clear filters leaves event category blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-RO-HDR-2': ('Low', 'Header / Footer', '', 'Menu / footer item "Research" left in English', 'P3', 'Translation', 'Translate to "Cercetare Heartfulness"'),
    'DEF-RO-HDR-3': ('Medium', 'Header / Search', '', 'Site search finds nothing for Romanian words ("meditație")', 'P2', 'Search / Locale', 'Index the Romanian pages in the Google site search (or add a Romanian search engine)'),
    'DEF-RO-HOM-1': ('Low', 'Home', '', 'Volunteer section mobile title in English', 'P3', 'Translation', 'Use "Voluntar la Heartfulness"'),
    'DEF-RO-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-RO-HS-3': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-RO-HS-4': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message phone defaults to India +91', 'P3', 'Usability', 'Default the dial code to +40'),
    'DEF-RO-INI-1': ('Low', 'Initiatives', 'heartfulness-initiatives/', 'Initiatives page not migrated to the new layout', 'P3', 'Content / Layout', 'Migrate to the in-en Initiatives layout'),
    'DEF-RO-MC-1': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message', 'P3', 'Content / Validation message', 'Use "Te rugăm să introduci un nume valid"'),
    'DEF-RO-OBT-1': ('Low', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'No Romanian daily thoughts', 'P3', 'Content / Translation', 'Add Romanian thoughts or default to the closest language'),
    'DEF-RO-BLG-2': ('Low', 'Blogs', 'heartful-suggestions/', 'Blog post title "Heartful Suggestions" left in English', 'P3', 'Translation', 'Use "Sugestii din inimă"'),
    'DEF-RO-ABT-1': ('Low', 'About', 'lalaji/', 'Guide pages titled with their lower-case URL slug', 'P3', 'Content / SEO', 'Give each guide page a real title'),
    'DEF-RO-PRC-1': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-RO-PRC-4': ('Low', 'Practices', 'universal-prayer/', '"LISTEN AUDIO" / "Universal Prayer" left in English', 'P3', 'Translation', 'Use "ASCULTĂ AUDIO" / "Rugăciune universală"'),
    'DEF-RO-KAU-1': ('Low', 'Kaushalam', 'kaushalam/', 'Testimonials carousel has no visible navigation', 'P3', 'Usability', 'Show the carousel dots / arrows (they are 0 x 0 px)'),
    'DEF-RO-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-RO-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTRE toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
    'DEF-RO-SMK-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the ro specs (knownDefect calls + mobile config defects)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        # knownDefect(test, 'DEF-RO-X-n', '...') inside a test('HFN-RO-...'
        for m in re.finditer(r"knownDefect\(test, '(DEF-RO-[A-Z]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-RO-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        # ['DEF-RO-X-n', '...'] in config objects (16_Mobile, 07_Volunteer constants)
        for m in re.finditer(r"\['(DEF-RO-[A-Z]+-\d+)', '((?:\\'|[^'])*)'\]", src):
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), ''))
        # [id, ..., 'DEF-RO-X-n: text'] entries of scenario tables (e.g. 01_Header BOOKS)
        for m in re.finditer(r"\['(HFN-RO-[A-Z]+-[0-9A-Za-z]+)'[^\n]*?'(DEF-RO-[A-Z]+-\d+): ((?:\\'|[^'])*)'\]", src):
            out.setdefault(m.group(2), (m.group(3).replace("\\'", "'").replace('""', '"'), m.group(1)))
        for m in re.finditer(r"const NO_FORM = '(DEF-RO-[A-Z]+-\d+)';\s*const NO_FORM_TEXT = '((?:\\'|[^'])*)'", src):
            out[m.group(1)] = (m.group(2).replace("\\'", "'"), 'HFN-RO-VOL-001')
    return out


def py(s):
    return repr(s)


def main():
    found = suite_defects()
    missing = sorted(set(found) - set(META))
    if missing:
        raise SystemExit(f'META missing for: {missing}')
    ids = sorted(found, key=lambda d: (SEV_ORDER[META[d][0]], d))
    drows, extra = [], []
    for d in ids:
        sev, area, path, short, pri, cat, fix = META[d]
        summary, tc = found[d]
        steps = f'1. Open /ro/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_si_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nTL_MSG = \{.*?\n\}\n', "\nTL_MSG = {\n    'This field is required': 'This field is required',  # ro contact form: English messages (DEF-RO-CWU-2)\n}\n", src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Sloveniaese', 'Romanian').replace('Slovenian', 'Romanian')
    src = src.replace('DEF-SI-', 'DEF-RO-').replace('HFN-SI-', 'HFN-RO-')
    src = re.sub(r'(?<![A-Za-z])si(?![A-Za-z])', 'ro', src)
    src = src.replace("python scripts/Heartfulness.org/build_hfn_in_tl_scenarios.py", "python scripts/Heartfulness.org/build_hfn_ro_scenarios.py")
    src = src.replace('(verified on the live site, 24-Nov-2026)', '(verified on the live site, 27-Nov-2026)')
    src = src.replace('# ro defects (verified', '# ro defects - GENERATED by gen_hfn_ro_builders.py from the ro suite (verified')
    open(os.path.join(HERE, 'build_hfn_ro_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_si_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Sloveniaese', 'Romanian').replace('DEF-SI-', 'DEF-RO-')
    log = re.sub(r'(?<![A-Za-z])si(?![A-Za-z])', 'ro', log)
    open(os.path.join(HERE, 'build_hfn_ro_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_ro_scenarios.py ({len(drows)} defects) and build_hfn_ro_issue_log.py')


OMITTED = '''    'HFN-HDR-011': 'ro Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-017': 'Sign-in out of scope for ro (HFN-RO-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'ro Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'ro Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-026': 'ro Books submenu has no Ashtavakra Mahagita',
    'HFN-HDR-027': 'ro Books submenu has no The Heart Of Jainism',
    'HFN-FTR-012': 'ro footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'ro footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'ro footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'ro footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'ro footer has no Subscriptions section / this link',
    'HFN-FTR-020': 'ro footer has no Refund policy link (/ro/refund-policy/ exists, covered by HFN-RO-LGL-003)',
    'HFN-FTR-021': 'ro footer has no YouTube link',
    'HFN-BLG-023': 'ro blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'ro blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/ro/celebrations/ does not exist (404) and is not linked from ro',
    'HFN-RET-002': '/ro/retreat/ does not exist; /ro/wellness-retreats/ has no AGENDA/FAQ accordions',
    'HFN-RET-003': '/ro/retreat/ does not exist; /ro/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old ro Initiatives page (DEF-RO-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old ro Initiatives page (DEF-RO-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old ro Initiatives page (DEF-RO-INI-1)',
    'HFN-INI-5': 'No card videos on the old ro Initiatives page (DEF-RO-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for ro',
    'HFN-HOME-002': 'ro home hero carousel is hidden - one static banner',
    'HFN-HOME-003': 'ro hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'ro hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'ro hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'ro home has no Guinness World Record banner',
    'HFN-HOME-008': 'ro home has no WATCH NOW banner',
    'HFN-HOME-018': 'ro hero has no < > arrows',
    'HFN-HOME-036': 'No "Popular in Past" tab on ro',
    'HFN-HOME-037': 'No "Popular in Past" tab on ro',
    'HFN-HOME-038': 'No "Popular in Past" tab on ro',
    'HFN-CWU-02': 'ro Technical tab crashes (DEF-RO-CWU-1) - its form cannot be validated',
    'HFN-PRC-0': 'Personal Trainer (logged in) needs sign-in - out of scope for ro',
'''

if __name__ == '__main__':
    main()
