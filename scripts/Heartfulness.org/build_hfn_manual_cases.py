#!/usr/bin/env python
"""
Manual test cases for every Heartfulness locale, built from each locale's Test Scenario Catalogue.

    python scripts/Heartfulness.org/build_hfn_manual_cases.py     (npm run report:hfn-manual; always all locales)

Reads   docs/Heartfulness.org/<locale>/HFN_<locale>_Test_Scenarios.xlsx  (sheet "Test Scenarios")
Writes  docs/Heartfulness.org/<locale>/HFN_<locale>_Manual_Test_Cases.xlsx
        docs/Heartfulness.org/HFN_Manual_Test_Cases_All_Locales.xlsx      (Summary + one sheet per locale)

Columns: Test Case ID | Module | User Story Reference | Test Scenario | Pre-conditions | Test Steps | Test Data |
Expected Result | Type | Priority | Status | Remarks.
User Story Reference = US-<LOCALE>-<AREA> (from the TC ID) + the feature; Pre-conditions end with the page URL;
Remarks start with a "Known defect: DEF-..." line when the case covers a logged site bug.
What testers entered in Status / Remarks is KEPT on every regeneration (matched by Test Case ID + Test Scenario,
from the locale file and its sheet in the all-locales file - the newer file wins; older workbooks with Actual
Result / Tested By / Test Date columns are folded into Remarks); results of cases that left the catalogue move to a
"Retired Cases" sheet. A workbook that is open in Excel is skipped (warning), never half-written.
Rows whose catalogue steps / expected result only repeat the scenario title get explicit steps and an
expected result from rules per scenario type (new-tab links, mandatory fields, invalid input, language
switch, videos, pop-ups, ...). Re-run after `npm run report:hfn-<locale>` to pick up new scenarios.
"""
import datetime
import glob
import os
import re
import sys

from openpyxl import Workbook, load_workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DOCS = os.path.join(ROOT, 'docs', 'Heartfulness.org')
LOCALES_JS = os.path.join(ROOT, 'tests', 'Heartfulness.org', 'locales.js')

STATUSES = ['Not Run', 'Pass', 'Fail', 'Blocked', 'N/A']
COLUMNS = [  # (header, width)
    ('Test Case ID', 20), ('Module', 15), ('User Story Reference', 30), ('Test Scenario', 44), ('Pre-conditions', 32),
    ('Test Steps', 55), ('Test Data', 22), ('Expected Result', 48), ('Type', 12), ('Priority', 9),
    ('Status', 11), ('Remarks', 42),
]
HEADERS = [h for h, _ in COLUMNS]
EXEC = ['Status', 'Remarks']  # filled by testers - kept on regeneration
OLD_EXEC = ['Actual Result', 'Tested By', 'Test Date']  # columns of the previous layout - folded into Remarks
KD_PREFIX = 'Known defect: '
HEAD_FILL = PatternFill('solid', fgColor='1F4E78')
HEAD_FONT = Font(bold=True, color='FFFFFF')
THIN = Side(style='thin', color='BFBFBF')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')
STATUS_FILLS = {'Pass': 'C6EFCE', 'Fail': 'FFC7CE', 'Blocked': 'FFEB9C', 'N/A': 'D9D9D9'}


def locale_list():
    """[(code, name, url)] in the order of tests/Heartfulness.org/locales.js."""
    out = []
    with open(LOCALES_JS, encoding='utf-8') as f:
        for m in re.finditer(r"code: '([^']+)', name: '([^']+)'.*?url: '([^']+)'", f.read()):
            out.append(m.groups())
    return out


# ---------------------------------------------------------------------------------------------------
# Steps / expected result for rows whose catalogue text only repeats the scenario title
# ---------------------------------------------------------------------------------------------------
NOISE = re.compile(r'\s*\((?:[^()]*\b(?:verified|closed|page loads?|URL \+|tab closed)\b[^()]*)\)\s*', re.I)


DEF_TAG = re.compile(r'\s*\[DEF-[^\]]*\]')
NO_NAV = {'Home', 'Header', 'Footer', 'Language', 'Responsive', 'Page health', 'Mobile', 'Site health'}


def clean(s):
    return DEF_TAG.sub('', NOISE.sub(' ', s)).strip().rstrip('.')


def is_generic(steps, expected, scen):
    s, e, t = str(steps or '').strip(), str(expected or '').strip(), str(scen or '').strip()
    return not s or s == '-' or s == '1. ' + t or not e or e == t


def numbered(steps):
    return '\n'.join(f'{i}. {s}' for i, s in enumerate(steps, 1))


def form_name(prefix, module):
    p = (prefix or '').strip()
    if module == 'Masterclass':
        return f'Masterclass {p} form' if p else 'Masterclass form'
    if module == 'Connect With Us':
        return f'Connect With Us > {p} form' if p else 'Connect With Us form'
    if module == 'Heartspots':
        return 'trainer / centre contact pop-up form'
    if module == 'Volunteer':
        return 'Volunteer form'
    return f'{p} form' if p else f'{module} form'


def open_form_step(module, prefix):
    if module == 'Connect With Us' and prefix:
        return f'Select the "{prefix}" tab'
    if module == 'Masterclass' and prefix:
        return f'Scroll to the {prefix} form'
    if module == 'Heartspots':
        return 'Search a location and click a trainer / centre "Contact" button to open the pop-up form'
    return f'Scroll to the {form_name(prefix, module)}'


def derive(module, url, feature, scen):
    """-> (steps list, test data, expected) for one scenario title."""
    s = DEF_TAG.sub('', scen).strip()
    head, sep, rest = s.partition(': ')
    prefix = head if sep and len(head) <= 40 and '"' not in head else ''
    body = rest if prefix else s
    first = [f'Open {url}']
    if re.fullmatch(r'https?://[^/]+/(?:[a-z]{2,6}(?:-[a-z]{2})?/)?', str(url)) and module not in NO_NAV:
        first.append(f'Go to the {module} page (header menu)')

    # language / region switch
    m = re.match(r'Selecting "(.+?)" loads the matching site', s)
    if m:
        x = m.group(1)
        return first + ['Click the language / region button in the header', f'Select "{x}"'], x, \
            f'The "{x}" site opens (its own home page and language); no error page'

    # mandatory field
    m = re.match(r'"(.+?)" is mandatory and its error clears once filled', body)
    if m:
        f = m.group(1)
        return first + [open_form_step(module, prefix), f'Leave "{f}" empty and click SUBMIT', f'Enter a valid value in "{f}"'], '-', \
            f'A "required" error appears for "{f}" after SUBMIT and disappears as soon as the field is filled'

    # invalid input with a message / rejected
    m = re.match(r'[Ii]nvalid (.+?) "(.*?)" (?:shows "(.+?)"|is rejected)(.*)', body)
    if m:
        field, value, msg = m.group(1), m.group(2), m.group(3)
        exp = f'Error "{msg}" is shown for {field}' if msg else f'{field} shows a validation error'
        return first + [open_form_step(module, prefix), f'Enter "{value}" in {field}', 'Click SUBMIT (or move to the next field)'], value, \
            exp + '; the form is not submitted'
    m = re.match(r'invalid (.+?) \((.+?)\) is rejected', body)
    if m:
        return first + [open_form_step(module, prefix), f'Enter {m.group(2)} in {m.group(1)}', 'Click SUBMIT'], m.group(2), \
            f'{m.group(1)} shows a validation error; the form is not submitted'

    # only spaces
    m = re.match(r'(?:"(.+?)"|(.+?)) (?:of|containing) only spaces is treated as empty', body)
    if m:
        f = m.group(1) or m.group(2)
        return first + [open_form_step(module, prefix), f'Enter only spaces in "{f}"', 'Click SUBMIT'], '(spaces)', \
            f'"{f}" shows the "required" error (spaces count as empty); the form is not submitted'

    # reCAPTCHA / valid-form checks (never submit real data)
    if re.search(r'all fields filled except reCAPTCHA', body, re.I):
        return first + [open_form_step(module, prefix), 'Fill every field with valid test data and tick consent', 'Do NOT tick reCAPTCHA; click SUBMIT'], \
            'Valid test data', 'Only the reCAPTCHA error remains; no other field errors; the form is not submitted'
    if re.search(r'(fully )?valid form.*(without reCAPTCHA).*not submitted', body, re.I):
        return first + [open_form_step(module, prefix), 'Fill every field with valid test data (tick consent if present)', 'Do NOT tick reCAPTCHA; click SUBMIT'], \
            'Valid test data', 'The form is NOT submitted (no success message) - reCAPTCHA is required'
    if re.search(r'empty submit|empty SUBMIT', body, re.I):
        return first + [open_form_step(module, prefix), 'Click SUBMIT without filling anything'], '-', clean(body)
    m = re.search(r'consent (?:checkbox )?(?:can be checked and unchecked|toggles)', body, re.I)
    if m:
        steps = first + [open_form_step(module, prefix), 'Tick the consent checkbox', 'Untick it again']
        q = re.findall(r'"(.+?)"', body)
        if q:
            steps.append(f'Click the "{q[0]}" link in the consent text')
            return steps, '-', f'Checkbox toggles on / off; "{q[0]}" opens in a new tab and loads'
        return steps, '-', 'The checkbox toggles between ticked and unticked'
    if re.search(r'phone.*(ignores|letters are ignored)', s, re.I):
        return first + [open_form_step(module, prefix), 'Type letters (e.g. "abcd") in the phone field', 'Type an invalid short number and click SUBMIT'], 'abcd / 123', clean(body)
    if re.search(r'country-code picker', body, re.I):
        return first + [open_form_step(module, prefix), 'Click the country flag / code in the phone field', 'Choose another country'], '-', \
            'The country list opens and the dial code changes to the chosen country'
    if re.search(r'Country dropdown', body):
        return first + [open_form_step(module, prefix), 'Open the Country drop-down', 'Select a country'], '-', 'Countries are listed and the selected one is shown'

    # pop-up close
    m = re.search(r'[Pp]op-up closes with (?:the )?(X button|Escape)', s)
    if m:
        how = 'Click the X (close) button' if m.group(1) == 'X button' else 'Press the Escape key'
        return first + ['Open the pop-up (see feature)', how], '-', 'The pop-up closes and the page underneath is usable'

    # video
    if re.search(r'video', s, re.I) and re.search(r'PLAYS|plays|right video', s):
        q = re.findall(r'"(.+?)"', s)
        target = f'"{q[0]}"' if q else (feature or 'the video')
        steps = first + [f'Scroll to {target}', 'Click it / its play button']
        exp = 'The video opens and PLAYS (time advances); it is the video that belongs to this card / day / language, not "Video unavailable"'
        if re.search(r'PAUSES', s):
            steps.append('Click pause')
            exp += '; it pauses when paused'
        if re.search(r'pop-up closes', s):
            steps.append('Close the pop-up')
            exp += '; the pop-up closes'
        if re.search(r'new tab', s):
            exp = 'A new tab opens with the right video and it is available; close the tab'
        return steps, '-', exp

    # mail / tel links
    if re.search(r'mailto:|tel:', s):
        return first + [f'Locate {feature or "the contact details"}', 'Hover / inspect each phone number and e-mail address', 'Click one e-mail and one phone link'], '-', \
            'Phone numbers are tel: links and e-mails are mailto: links (mail / dialler app opens with the shown value)'

    # card title / image links that must match the card button
    m = re.match(r"(?:(.+?): )?[Ee]very card (title|image) link opens in the same tab and goes where (?:its|the card's)(?: (.+?))? button goes", s)
    if m:
        sec = f' in "{m.group(1)}"' if m.group(1) else ''
        btn = f'{m.group(3)} button' if m.group(3) else 'button'
        return first + [f'For each card{sec}: note where its {btn} goes', f'Click the card {m.group(2)} link',
                        'Use Back and repeat for the next card'], '-', \
            f"Each card {m.group(2)} link opens in the SAME tab and goes to the same page as the card's {btn}"

    # new tab / same tab links
    newtab = re.search(r'new tab', s, re.I)
    sametab = re.search(r'same tab', s, re.I)
    m = re.match(r'(.+?)\s+(?:opens\b|open\b|->|links to\b|goes to\b)\s*(.*)', clean(s))
    if newtab or sametab or m:
        subj = (m.group(1) if m else clean(s)).strip()
        dest = (m.group(2) if m else '').strip()
        dest = re.sub(r'\b(?:in )?(?:a |the )?(?:new|same) tab\b', '', dest, flags=re.I).strip(' ,-()')
        path = [p.strip() for p in subj.split(' > ')]
        steps = list(first)
        if len(path) > 1:
            steps.append(f'Go to "{path[0]}"' if not path[0].startswith('"') else f'Go to {path[0]}')
            for p in path[1:-1]:
                steps.append(f'Open {p}')
            steps.append(f'Click {path[-1]}')
        else:
            steps.append(f'Click {subj}')
        where = f' ({dest})' if dest else ''
        if newtab:
            exp = f'A NEW tab opens the correct page{where} and it loads without errors; close the tab - the original page is still open'
        elif sametab:
            exp = f'The page{where} opens in the SAME tab and loads without errors'
        else:
            exp = f'{subj} opens {dest}'.strip() if dest else clean(s)
        return steps, '-', exp

    # fallback: the scenario sentence is the expected behaviour
    steps = list(first)
    form_prefix = prefix and module in ('Connect With Us', 'Masterclass', 'Volunteer')
    if form_prefix:
        steps.append(open_form_step(module, re.sub(r'\s+form$', '', prefix)))
    elif feature and feature not in ('-', module):
        steps.append(f'Go to the "{feature}" section')
    what = clean(body if form_prefix else s)
    steps.append(f'Check that: {what}')
    return steps, '-', what


# ---------------------------------------------------------------------------------------------------
def read_catalogue(path):
    ws = load_workbook(path, read_only=True)['Test Scenarios']
    rows = list(ws.iter_rows(values_only=True))
    hi = next(i for i, r in enumerate(rows) if r and r[0] == 'TC ID')
    h = [str(c) if c is not None else '' for c in rows[hi]]
    col = lambda r, name: r[h.index(name)] if name in h and h.index(name) < len(r) else None
    out = []
    for r in rows[hi + 1:]:
        if not r or not r[0]:
            continue
        scen = str(col(r, 'Scenario') or '')
        module, url, feature = col(r, 'Module') or '', col(r, 'Page URL') or '', col(r, 'Feature / Element') or ''
        steps, data, exp = col(r, 'Test Steps'), col(r, 'Test Data'), col(r, 'Expected Result')
        derived = is_generic(steps, exp, scen)
        if derived:
            st, d, e = derive(module, url, feature, scen)
            steps, exp = numbered(st), (e[:1].upper() + e[1:]) if e else e
            data = data if data not in (None, '', '-') else d
        auto = str(col(r, 'Automation Status') or '')
        remark = str(col(r, 'Defect / Remarks') or '')
        known = ''
        if 'Known defect' in auto:
            ids = re.findall(r'DEF-[A-Z0-9-]+\d', remark)
            known = (', '.join(dict.fromkeys(ids)) or 'Known defect') + (' - ' + remark[:160] if remark and not ids else '')
        tc = str(r[0])
        area = re.match(r'HFN-([A-Z0-9-]+?)-([A-Z0-9]+)-\d+[a-z]?$', tc)
        story = f'US-{area.group(1)}-{area.group(2)}' if area else f'US-{tc.rsplit("-", 1)[0]}'
        if feature and feature not in ('-', module):
            story += f' - {module}: {feature}'
        elif module:
            story += f' - {module}'
        pre = str(col(r, 'Pre-conditions') or '').strip()
        if url:
            pre = (pre.rstrip('.') + '\n' if pre else '') + f'Page: {url}'
        out.append({
            'Test Case ID': tc, 'Module': module, 'User Story Reference': story, 'Test Scenario': scen,
            'Pre-conditions': pre, 'Test Steps': steps or '', 'Test Data': data or '-',
            'Expected Result': exp or '', 'Type': col(r, 'Test Type') or '', 'Priority': col(r, 'Priority') or '',
            '_known': (KD_PREFIX + known + ' - expect Fail until it is fixed') if known else '', '_derived': derived,
        })
    return out


def write_sheet(ws, title, cases):
    ws.append([title])
    ws['A1'].font = Font(bold=True, size=13)
    ws.append(['Status values: Not Run / Pass / Fail / Blocked / N/A.  Remarks starting "Known defect:" = logged site bug - '
               'expect the case to fail until it is fixed.  Use test data only; never complete reCAPTCHA or submit real forms.'])
    ws['A2'].font = Font(italic=True, color='595959')
    ws.append(HEADERS)
    for i, (_, w) in enumerate(COLUMNS, 1):
        cell = ws.cell(row=3, column=i)
        cell.fill, cell.font, cell.border = HEAD_FILL, HEAD_FONT, BORDER
        cell.alignment = Alignment(wrap_text=True, vertical='center')
        ws.column_dimensions[get_column_letter(i)].width = w
    for c in cases:
        done = c.get('_exec') or {}
        remarks = '\n'.join(x for x in (c.get('_known', ''), done.get('Remarks', '')) if x)
        ws.append([c.get(h, '') for h in HEADERS[:-2]] + [done.get('Status', 'Not Run'), remarks])
    last = ws.max_row
    for row in ws.iter_rows(min_row=4, max_row=last, max_col=len(COLUMNS)):
        for cell in row:
            cell.alignment, cell.border = WRAP, BORDER
    status_col = get_column_letter(HEADERS.index('Status') + 1)
    dv = DataValidation(type='list', formula1='"' + ','.join(STATUSES) + '"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(f'{status_col}4:{status_col}{max(last, 4)}')
    for st, color in STATUS_FILLS.items():
        ws.conditional_formatting.add(f'{status_col}4:{status_col}{max(last, 4)}',
                                      CellIsRule(operator='equal', formula=[f'"{st}"'], fill=PatternFill('solid', fgColor=color)))
    rm_col = get_column_letter(HEADERS.index('Remarks') + 1)
    for r in range(4, last + 1):
        if str(ws[f'{rm_col}{r}'].value or '').startswith(KD_PREFIX):
            ws[f'{rm_col}{r}'].fill = PatternFill('solid', fgColor='FCE4D6')
    ws.freeze_panes = 'B4'
    ws.auto_filter.ref = f'A3:{get_column_letter(len(COLUMNS))}{last}'
    return status_col


def summary_rows(ws, sheet, cases, status_col):
    """Module rows with live COUNTIF progress formulas pointing at the case sheet."""
    ref = f"'{sheet}'!"
    mods = list(dict.fromkeys(c['Module'] for c in cases))
    mod_col = get_column_letter(HEADERS.index('Module') + 1)
    rng = lambda col: f'{ref}${col}$4:${col}$100000'
    first = ws.max_row + 1
    for m in mods:
        r = ws.max_row + 1
        ws.append([sheet, m, f'=COUNTIF({rng(mod_col)},"{m}")'] +
                  [f'=COUNTIFS({rng(mod_col)},"{m}",{rng(status_col)},"{st}")' for st in STATUSES] +
                  [f'=IFERROR((E{r}+F{r}+G{r}+H{r})/C{r},0)'])  # executed = Pass + Fail + Blocked + N/A
        ws[f'I{r}'].number_format = '0%'
    last = ws.max_row
    r = last + 1
    ws.append([sheet, 'TOTAL'] + [f'=SUM({c}{first}:{c}{last})' for c in 'CDEFGH'] + [f'=IFERROR((E{r}+F{r}+G{r}+H{r})/C{r},0)'])
    ws[f'I{r}'].number_format = '0%'
    for c in range(1, 10):
        ws.cell(row=r, column=c).font = Font(bold=True)
        ws.cell(row=r, column=c).fill = PatternFill('solid', fgColor='DDEBF7')


def summary_header(ws, title, subtitle):
    ws.append([title]); ws['A1'].font = Font(bold=True, size=14)
    ws.append([subtitle]); ws['A2'].font = Font(italic=True, color='595959')
    ws.append([])
    ws.append(['Sheet / Locale', 'Module', 'Total cases'] + STATUSES + ['Executed %'])
    for i in range(1, 10):
        c = ws.cell(row=4, column=i)
        c.fill, c.font, c.border = HEAD_FILL, HEAD_FONT, BORDER
    for col, w in zip('ABCDEFGHI', [16, 22, 12, 10, 8, 8, 10, 8, 12]):
        ws.column_dimensions[col].width = w
    ws.freeze_panes = 'A5'


def case_key(tc, scen):
    return (str(tc or '').strip(), str(scen or '').strip())


def load_entries(sources):
    """What testers entered (EXEC columns) in existing workbooks: {(TC ID, Scenario): {col: value, '_scenario', '_module'}}.
    sources = [(xlsx path, sheet name)]; older files are read first, so a newer file's non-empty value wins."""
    entries = {}
    for path, sheet in sorted((s for s in sources if os.path.exists(s[0])), key=lambda s: os.path.getmtime(s[0])):
        try:
            wb = load_workbook(path, read_only=True)
        except Exception as e:  # a damaged / foreign file must not stop the run
            print(f'  ! could not read {os.path.relpath(path, ROOT)}: {e}')
            continue
        if sheet not in wb.sheetnames:
            continue
        rows = list(wb[sheet].iter_rows(values_only=True))
        hi = next((i for i, r in enumerate(rows) if r and ('TC ID' in r or 'Test Case ID' in r) and 'Status' in r), None)
        if hi is None:
            continue
        # accept both the current layout and the previous one (TC ID / Scenario / Actual Result / Tested By / Test Date)
        h = ['TC ID' if x == 'Test Case ID' else 'Scenario' if x == 'Test Scenario' else x for x in rows[hi]]
        idx = {name: h.index(name) for name in EXEC + OLD_EXEC + ['TC ID', 'Scenario', 'Module'] if name in h}
        val = lambda r, name: r[idx[name]] if name in idx and idx[name] < len(r) else None
        for r in rows[hi + 1:]:
            if not r or not val(r, 'TC ID'):
                continue
            got = {}
            st = val(r, 'Status')
            if st not in (None, '', 'Not Run'):
                got['Status'] = st
            notes = [ln for ln in str(val(r, 'Remarks') or '').splitlines() if ln.strip() and not ln.startswith(KD_PREFIX)]
            for name in OLD_EXEC:  # previous layout: keep the values, now inside Remarks
                v = val(r, name)
                if v not in (None, ''):
                    v = v.date().isoformat() if isinstance(v, datetime.datetime) else v
                    notes.insert(0, f'{name}: {v}')
            if notes:
                got['Remarks'] = '\n'.join(map(str, notes))
            if got:
                e = entries.setdefault(case_key(val(r, 'TC ID'), val(r, 'Scenario')), {})
                e.update(got)
                e['_scenario'] = val(r, 'Scenario') or ''
                e['_module'] = val(r, 'Module') or ''
    return entries


RETIRED_COLS = ['Locale', 'Test Case ID', 'Module', 'Test Scenario'] + EXEC


def write_retired(wb, rows):
    """Results of cases whose scenario no longer exists - kept so no tester work is lost."""
    if 'Retired Cases' in wb.sheetnames:
        ws = wb['Retired Cases']
    else:
        ws = wb.create_sheet('Retired Cases')
        ws.append(['Cases removed from the scenario catalogue - the results testers entered are kept here.'])
        ws['A1'].font = Font(italic=True, color='595959')
        ws.append(RETIRED_COLS)
        for i, w in enumerate([8, 20, 15, 50, 11, 42], 1):
            c = ws.cell(row=2, column=i)
            c.fill, c.font = HEAD_FILL, HEAD_FONT
            ws.column_dimensions[get_column_letter(i)].width = w
    for r in rows:
        ws.append(r)


def save(wb, out):
    try:
        wb.save(out)
        return True
    except PermissionError:
        print(f'  ! {os.path.relpath(out, ROOT)} is open (e.g. in Excel) - NOT updated; close it and run again')
        return False


def main():
    today = datetime.date.today().isoformat()
    locales = locale_list()
    combined = Workbook()
    summ = combined.active
    summ.title = 'Summary'
    summary_header(summ, 'Heartfulness - Manual Test Cases (all locales)',
                   f'Generated {today} from each locale\'s Test Scenario Catalogue. Status counts update as testers fill the locale sheets.')
    totals = []
    all_out = os.path.join(DOCS, 'HFN_Manual_Test_Cases_All_Locales.xlsx')
    all_retired = []
    for code, name, url in locales:
        src = os.path.join(DOCS, code, f'HFN_{code}_Test_Scenarios.xlsx')
        if not os.path.exists(src):
            print(f'{code}: no catalogue ({src}) - skipped')
            continue
        cases = read_catalogue(src)
        out = os.path.join(DOCS, code, f'HFN_{code}_Manual_Test_Cases.xlsx')
        # keep what testers entered (in the locale file or in its sheet of the all-locales file)
        entries = load_entries([(out, 'Manual Test Cases'), (out, 'Retired Cases'), (all_out, code[:31])])
        for c in cases:
            c['_exec'] = entries.pop(case_key(c['Test Case ID'], c['Test Scenario']), None)
        retired = [[code, k[0], e.get('_module', ''), e.get('_scenario', '') or k[1]] + [e.get(h, '') for h in EXEC]
                   for k, e in entries.items()]
        all_retired += retired
        title = f'Heartfulness {name} ({code}) - Manual Test Cases - {url} - generated {today}'
        # per-locale workbook
        wb = Workbook()
        ls = wb.active
        ls.title = 'Summary'
        summary_header(ls, f'Heartfulness {name} ({code}) - Manual Test Cases', f'{url} - generated {today} - {len(cases)} cases')
        ws = wb.create_sheet('Manual Test Cases')
        st_col = write_sheet(ws, title, cases)
        summary_rows(ls, 'Manual Test Cases', cases, st_col)
        if retired:
            write_retired(wb, retired)
        saved = save(wb, out)
        # combined workbook
        cws = combined.create_sheet(code[:31])
        write_sheet(cws, title, cases)
        summary_rows(summ, code[:31], cases, st_col)
        derived = sum(c['_derived'] for c in cases)
        known = sum(bool(c['_known']) for c in cases)
        kept = sum(bool(c['_exec']) for c in cases)
        totals.append(len(cases))
        print(f'{code:7} {len(cases):4} cases ({derived} steps written from rules, {known} known-defect, '
              f'{kept} with tester results kept, {len(retired)} retired) -> {os.path.relpath(out, ROOT)}{"" if saved else " (NOT saved)"}')
    if all_retired:
        write_retired(combined, all_retired)
    save(combined, all_out)
    print(f'ALL     {sum(totals):4} cases in {len(totals)} locale sheets -> {os.path.relpath(all_out, ROOT)}')


if __name__ == '__main__':
    main()
