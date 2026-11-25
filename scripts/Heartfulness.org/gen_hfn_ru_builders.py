"""
Generates the ru Excel builders (build_hfn_ru_scenarios.py + build_hfn_ru_issue_log.py) from the si builders.

    python scripts/Heartfulness.org/gen_hfn_ru_builders.py

DEFECTS / EXTRA are rebuilt from the ru suite itself: every H.knownDefect(test, 'DEF-RU-...', '<text>') in
tests/Heartfulness.org/ru/*.spec.js gives the summary and the linked scenario; META below adds severity, area,
page, short title, priority, category and suggested fix. Re-run this script after adding / removing a ru defect.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPECS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'ru')

# id: (severity, area, page path, short title, priority, category, suggested fix)
META = {
    'DEF-RU-MC-4': ('High', 'Masterclass', 'masterclass/', 'Masterclass language list shifted - "Русский" plays the Romanian video', 'P1', 'Content / Media', 'Split "Гуджарати Непальский" and "Маратхи Персидский" into separate entries and merge "(" + "Бразилия)" into "Португальский (Бразилия)"'),
    'DEF-RU-CWU-9': ('High', 'Connect With Us', 'connect-with-us/', 'Contact form rejects Cyrillic names', 'P1', 'Field validation', 'Allow Cyrillic letters in the name fields'),
    'DEF-RU-MC-5': ('High', 'Masterclass', 'masterclass/', 'Masterclass registration rejects Cyrillic names', 'P1', 'Field validation', 'Allow Cyrillic letters in the name field'),
    'DEF-RU-VOL-1': ('High', 'Volunteer', 'volunteer/', 'Volunteer page has no form', 'P1', 'Missing feature', 'Render the volunteer form (or remove the "fill in the form below" text)'),
    'DEF-RU-CWU-1': ('Medium', 'Connect With Us', 'connect-with-us/', 'Submit button reads "КНОПКА ОТПРАВКИ" ("SUBMIT BUTTON")', 'P2', 'Translation', 'Label the button "Отправить"'),
    'DEF-RU-CWU-2': ('Medium', 'Connect With Us', 'connect-with-us/', 'Contact form validation messages in English', 'P2', 'Translation', 'Translate the validation messages ("Это поле обязательно к заполнению", ...)'),
    'DEF-RU-CWU-3': ('Medium', 'Connect With Us', 'connect-with-us/', 'Country list looks pre-filled ("Albania") but is empty', 'P2', 'Usability', 'Add an empty "Выберите страну" placeholder option'),
    'DEF-RU-CWU-5': ('Medium', 'Connect With Us', 'connect-with-us/', 'Gender options in Romanian', 'P2', 'Translation', 'Use "Мужской" / "Женский" / "Другой"'),
    'DEF-RU-HDR-1': ('Medium', 'Header / Donate', '', 'Donate sends Russian visitors to the India in-en portal', 'P2', 'Wrong link / Locale', 'Link Поддержать to a Russia / Europe donation page'),
    'DEF-RU-HDR-2': ('Medium', 'Header / Books', '', 'Books > "Создать Свою Судьбу" links to a 404 page', 'P2', 'Broken link', 'Link the book to heartfulness.org/books/designing-destiny (as in-en)'),
    'DEF-RU-HS-2': ('Medium', 'Heartspots', 'heartspots/', 'Heartspots page not translated (English)', 'P2', 'Translation', 'Translate the search, tabs, cards and pop-up'),
    'DEF-RU-EVT-1': ('Medium', 'Events', 'events/', 'Events filters / buttons not translated (English)', 'P2', 'Translation', 'Translate the events app labels'),
    'DEF-RU-MC-3': ('Medium', 'Masterclass', 'masterclass/', 'Italian masterclass videos unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the videos or update the links'),
    'DEF-RU-MC-6': ('Medium', 'Masterclass', 'masterclass/', 'Masterclass submit buttons untranslated ("SUBMIT" / "КНОПКА ОТПРАВИТЬ")', 'P2', 'Translation', 'Label both buttons "Отправить"'),
    'DEF-RU-OBT-2': ('Medium', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'Thought dates show machine-translated weekdays ("Обвенчались", "Солнце")', 'P2', 'Translation', 'Use Russian weekday abbreviations (Пн, Вт, Ср, Чт, Пт, Сб, Вс) and Russian date format'),
    'DEF-RU-PRC-2': ('Medium', 'Practices', 'universal-prayer/', 'Universal Prayer PDF served from the staging server', 'P2', 'Wrong link / Environment', 'Point "СМОТРЕТЬ PDF" to the production asset host'),
    'DEF-RU-PRC-3': ('Medium', 'Practices', 'heartfulness-practices/', 'Practice audio served from the staging server', 'P2', 'Wrong link / Environment', 'Serve the Russian practice audio from the production asset host'),
    'DEF-RU-KAU-1': ('Low', 'Kaushalam', 'kaushalam/', 'Testimonials carousel has no visible navigation', 'P3', 'Usability', 'Show the carousel dots / arrows (they are 0 x 0 px)'),
    'DEF-RU-RET-1': ('Medium', 'Wellness Retreats', 'wellness-retreats/', 'Retreat registration lists only expired 2024 dates', 'P2', 'Content / Data', 'Publish upcoming retreat dates or remove the expired ones'),
    'DEF-RU-RSP-3': ('Medium', 'Responsive', 'masterclass/', 'Masterclass hero block overflows the phone screen', 'P2', 'Layout / Responsive', 'Make the masterclass hero block fit the screen width (max-width: 100%)'),
    'DEF-RU-SMK-2': ('Medium', 'Page health / Accessibility', '', 'html lang="en" on Russian pages', 'P2', 'Accessibility / SEO', 'Set lang="ru" on /ru/ pages'),
    'DEF-RU-CP-1': ('Medium', 'Legal', 'terms/', 'Terms of Use page not translated', 'P2', 'Translation / Legal', 'Publish the Russian Terms of Use'),
    'DEF-RU-BLG-1': ('Medium', 'Blogs', 'getting-better-sleep/', 'Blog post title is the placeholder "тестирование" ("testing")', 'P2', 'Content / SEO', 'Give the post its real title ("Лучший сон")'),
    'DEF-RU-CWU-4': ('Low', 'Connect With Us', 'connect-with-us/', 'Contact phone defaults to India +91', 'P3', 'Usability', 'Default the dial code to +7'),
    'DEF-RU-CWU-6': ('Low', 'Connect With Us', 'connect-with-us/', 'Email "abc@domain..com" accepted', 'P3', 'Field validation', 'Reject consecutive dots in the domain'),
    'DEF-RU-CWU-7': ('Low', 'Connect With Us', 'connect-with-us/', 'Names with hyphen / apostrophe rejected', 'P3', 'Field validation', "Allow - and ' in names"),
    'DEF-RU-CWU-8': ('Low', 'Connect With Us', 'connect-with-us/', '2-digit phone accepted', 'P3', 'Field validation', 'Validate the phone length'),
    'DEF-RU-EVT-2': ('Low', 'Events', 'events/', 'Clear filters leaves event category blank', 'P3', 'Functional', 'Reset to "All"'),
    'DEF-RU-HS-1': ('Low', 'Heartspots', 'heartspots/', 'Typo "Hearspots"', 'P3', 'Content', 'Change to "Heartspots"'),
    'DEF-RU-HS-3': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message gives no error for empty Name / Email', 'P3', 'Field validation', 'Show the required-field messages'),
    'DEF-RU-HS-4': ('Low', 'Heartspots', 'heartspots/', 'Send-a-message phone defaults to India +91', 'P3', 'Usability', 'Default the dial code to +7'),
    'DEF-RU-INI-1': ('Low', 'Initiatives', 'heartfulness-initiatives/', 'Initiatives page not migrated to the new layout', 'P3', 'Content / Layout', 'Migrate to the in-en Initiatives layout'),
    'DEF-RU-INI-2': ('Low', 'Initiatives', 'heartfulness-initiatives/', 'Typo "Heartfulnes для учителей"', 'P3', 'Content', 'Change to "Heartfulness для учителей"'),
    'DEF-RU-MC-1': ('Low', 'Masterclass', 'masterclass/', 'Garbled invalid-name message', 'P3', 'Content / Validation message', 'Use "Пожалуйста, введите действительное имя"'),
    'DEF-RU-OBT-1': ('Low', 'One Beautiful Thought', 'one-beautiful-thought-archive/', 'No Russian daily thoughts', 'P3', 'Content / Translation', 'Add Russian thoughts or default to the closest language'),
    'DEF-RU-BLG-2': ('Low', 'Blogs', 'heartful-suggestions/', '"Сердечные предположения" mistranslation (assumptions)', 'P3', 'Translation', 'Rename the post to "Сердечные предложения"'),
    'DEF-RU-ABT-1': ('Low', 'About', 'kamlesh-d-patel/', 'Daaji page title is its transliterated URL slug', 'P3', 'Content / SEO', 'Give the page a real title ("Камлеш Д. Патель")'),
    'DEF-RU-PRC-1': ('Low', 'Practices', 'heartfulness-practices/', 'Universal prayer section plays a meditation track', 'P3', 'Content / Media', 'Link the universal prayer audio'),
    'DEF-RU-RSP-1': ('Low', 'Responsive / Accessibility', '', 'Mobile header icons without accessible name', 'P3', 'Accessibility', 'Add aria-labels'),
    'DEF-RU-RSP-2': ('Low', 'Responsive / Accessibility', 'events/', 'Mobile FILTERS toggle announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label to the visible text'),
    'DEF-RU-SMK-1': ('Low', 'Page health', 'this-page-does-not-exist-qa/', '404 "Go Home" goes to /en/', 'P3', 'Navigation / Locale', 'Make the 404 page locale-aware'),
}
SEV_ORDER = {'High': 0, 'Medium': 1, 'Low': 2}


def suite_defects():
    """DEF id -> (summary, linked scenario id) from the ru specs (knownDefect calls + mobile config defects)."""
    out = {}
    for f in sorted(os.listdir(SPECS)):
        if not f.endswith('.spec.js'):
            continue
        src = open(os.path.join(SPECS, f), encoding='utf-8').read()
        # knownDefect(test, 'DEF-RU-X-n', '...') inside a test('HFN-RU-...'
        for m in re.finditer(r"knownDefect\(test, '(DEF-RU-[A-Z]+-\d+)', '((?:\\'|[^'])*)'", src):
            before = src[:m.start()]
            tc = re.findall(r"test\(\s*[`'\"](HFN-RU-[A-Z]+-[0-9A-Za-z]+)", before)
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), tc[-1] if tc else ''))
        # ['DEF-RU-X-n', '...'] in config objects (16_Mobile, 07_Volunteer constants)
        for m in re.finditer(r"\['(DEF-RU-[A-Z]+-\d+)', '((?:\\'|[^'])*)'\]", src):
            out.setdefault(m.group(1), (m.group(2).replace("\\'", "'"), ''))
        # [id, ..., 'DEF-RU-X-n: text'] entries of scenario tables (e.g. 01_Header BOOKS)
        for m in re.finditer(r"\['(HFN-RU-[A-Z]+-[0-9A-Za-z]+)'[^\n]*?'(DEF-RU-[A-Z]+-\d+): ((?:\\'|[^'])*)'\]", src):
            out.setdefault(m.group(2), (m.group(3).replace("\\'", "'").replace('""', '"'), m.group(1)))
        for m in re.finditer(r"const NO_FORM = '(DEF-RU-[A-Z]+-\d+)';\s*const NO_FORM_TEXT = '((?:\\'|[^'])*)'", src):
            out[m.group(1)] = (m.group(2).replace("\\'", "'"), 'HFN-RU-VOL-001')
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
        steps = f'1. Open /ru/{path}\\n2. Run {tc or "the linked scenario"} (or check by hand as described)'
        drows.append(f"    ({py(d)}, {py(sev)}, {py(area)}, BASE + {py(path)}, {py(summary)},\n     '{steps}', 'Correct behaviour (see summary)', {py(short)}, {py(tc)}),")
        extra.append(f"    {py(d)}: ({py(short)}, {py(pri)}, {py(cat)}, {py(fix)}),")

    src = open(os.path.join(HERE, 'build_hfn_si_scenarios.py'), encoding='utf-8').read()
    src = re.sub(r'(?s)\nDEFECTS = \[.*?\n\]\n', lambda _: '\nDEFECTS = [\n' + '\n'.join(drows) + '\n]\n', src)
    src = re.sub(r'(?s)\nEXTRA = \{.*?\n\}\n', lambda _: '\nEXTRA = {\n' + '\n'.join(extra) + '\n}\n', src)
    src = re.sub(r'(?s)\nTL_MSG = \{.*?\n\}\n', "\nTL_MSG = {\n    'This field is required': 'This field is required',  # ru contact form: English messages (DEF-RU-CWU-2)\n}\n", src)
    src = re.sub(r'(?s)\nOMITTED = \{.*?\n\}\n', lambda _: '\nOMITTED = {\n' + OMITTED + '}\n', src)
    src = src.replace('Sloveniaese', 'Russian').replace('Slovenian', 'Russian')
    src = src.replace('DEF-SI-', 'DEF-RU-').replace('HFN-SI-', 'HFN-RU-')
    src = re.sub(r'(?<![A-Za-z])si(?![A-Za-z])', 'ru', src)
    src = src.replace("python scripts/Heartfulness.org/build_hfn_in_tl_scenarios.py", "python scripts/Heartfulness.org/build_hfn_ru_scenarios.py")
    src = src.replace('(verified on the live site, 24-Nov-2026)', '(verified on the live site, 25-Nov-2026)')
    src = src.replace('# ru defects (verified', '# ru defects - GENERATED by gen_hfn_ru_builders.py from the ru suite (verified')
    open(os.path.join(HERE, 'build_hfn_ru_scenarios.py'), 'w', encoding='utf-8', newline='\n').write(src)

    log = open(os.path.join(HERE, 'build_hfn_si_issue_log.py'), encoding='utf-8').read()
    log = log.replace('Sloveniaese', 'Russian').replace('DEF-SI-', 'DEF-RU-')
    log = re.sub(r'(?<![A-Za-z])si(?![A-Za-z])', 'ru', log)
    open(os.path.join(HERE, 'build_hfn_ru_issue_log.py'), 'w', encoding='utf-8', newline='\n').write(log)
    print(f'Wrote build_hfn_ru_scenarios.py ({len(drows)} defects) and build_hfn_ru_issue_log.py')


OMITTED = '''    'HFN-HDR-011': 'ru Insights menu has no "Dil Se With Daaji"',
    'HFN-HDR-017': 'Sign-in out of scope for ru (HFN-RU-HDR-017 only checks the Sign In button is visible)',
    'HFN-HDR-022': 'ru Insights menu has no Heartfulness Celebrations',
    'HFN-HDR-023': 'ru Insights menu has no Vraj Vaibhav Abhiyan',
    'HFN-HDR-026': 'ru Books submenu has no Ashtavakra Mahagita',
    'HFN-HDR-027': 'ru Books submenu has no The Heart Of Jainism',
    'HFN-FTR-001': 'ru footer social block has only Telegram and ВКонтакте (HFN-RU-FTR-022/023)',
    'HFN-FTR-002': 'ru footer social block has only Telegram and ВКонтакте (HFN-RU-FTR-022/023)',
    'HFN-FTR-003': 'ru footer social block has only Telegram and ВКонтакте (HFN-RU-FTR-022/023)',
    'HFN-FTR-004': 'ru footer social block has only Telegram and ВКонтакте (HFN-RU-FTR-022/023)',
    'HFN-FTR-005': 'ru footer social block has only Telegram and ВКонтакте (HFN-RU-FTR-022/023)',
    'HFN-FTR-012': 'ru footer has no Subscriptions section / this link',
    'HFN-FTR-013': 'ru footer has no Subscriptions section / this link',
    'HFN-FTR-014': 'ru footer has no Subscriptions section / this link',
    'HFN-FTR-016': 'ru footer has no Subscriptions section / this link',
    'HFN-FTR-017': 'ru footer has no Subscriptions section / this link',
    'HFN-FTR-021': 'ru footer has no YouTube link',
    'HFN-LGL-003': '/ru/refund-policy/ does not exist (404) and is not linked',
    'HFN-BLG-023': 'ru blog listing has only one page (no page 2 / last page sample)',
    'HFN-BLG-024': 'ru blog listing has only one page (no page 2 / last page sample)',
    'HFN-CEL-': '/ru/celebrations/ does not exist (404) and is not linked from ru',
    'HFN-RET-002': '/ru/retreat/ does not exist; /ru/wellness-retreats/ has no AGENDA/FAQ accordions',
    'HFN-RET-003': '/ru/retreat/ does not exist; /ru/wellness-retreats/ has no helpline links',
    'HFN-INI-0': 'Feature absent on the old ru Initiatives page (DEF-RU-INI-1)',
    'HFN-INI-1': 'Offering card absent on the old ru Initiatives page (DEF-RU-INI-1)',
    'HFN-INI-4': 'No sections / title links on the old ru Initiatives page (DEF-RU-INI-1)',
    'HFN-INI-5': 'No card videos on the old ru Initiatives page (DEF-RU-INI-1)',
    'HFN-AUTH': 'Sign-in out of scope for ru',
    'HFN-HOME-002': 'ru home hero carousel is hidden - one static banner',
    'HFN-HOME-003': 'ru hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-004': 'ru hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-005': 'ru hero has no book "GET YOUR COPY" slides',
    'HFN-HOME-007': 'ru home has no Guinness World Record banner',
    'HFN-HOME-008': 'ru home has no WATCH NOW banner',
    'HFN-HOME-018': 'ru hero has no ‹ › arrows',
    'HFN-HOME-029': 'ru home has no Heartfulness stories carousel',
    'HFN-HOME-03': 'ru home has no Heartfulness stories / trainers / volunteer blocks',
    'HFN-HOME-04': 'ru home has no Heartfulness stories / trainers / volunteer blocks',
    'HFN-CWU-002': 'ru has ONE contact form (no Technical tab)',
    'HFN-CWU-003': 'ru has ONE contact form (no Technical tab)',
    'HFN-CWU-02': 'ru has ONE contact form (no Technical tab) - covered by the ru-specific HFN-RU-CWU scenarios',
    'HFN-PRC-': 'Not on ru: 5th practice "Explore the art of letting go" absent; Personal Trainer (logged in) needs sign-in',
'''

if __name__ == '__main__':
    main()
