"""
Builds HFN_in-en_Issue_Log.xlsx - defect log for https://heartfulness.org/in-en/ with screenshot evidence.

Usage:
    node scripts/Heartfulness.org/capture_hfn_defect_evidence.js   # (re)capture screenshots into docs/Heartfulness.org/in-en/Defect_Evidence/
    python scripts/build_hfn_issue_log.py

Defect data is shared with scripts/build_hfn_in_en_scenarios.py (DEFECTS list) so both workbooks stay in sync.
"""
import importlib.util
import os
from datetime import date

from openpyxl import Workbook
from openpyxl.drawing.image import Image as XLImage
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # project root (scripts/Heartfulness.org/..)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'in-en', 'HFN_in-en_Issue_Log.xlsx')
EVID = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'in-en', 'Defect_Evidence')  # next to the Excel (links are relative)

spec = importlib.util.spec_from_file_location('scen', os.path.join(HERE, 'build_hfn_in_en_scenarios.py'))
scen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scen)

TODAY = date.today().isoformat()
ENV = 'Production - https://heartfulness.org/in-en/ | Windows 11 | Chromium (Playwright 1.62) desktop 1440x900'
# Workbook texts / evidence folder - overridden by build_hfn_in_hi_issue_log.py for the in-hi log.
APP = 'https://heartfulness.org/in-en/'
TITLE = 'Heartfulness in-en - Issue Log'
SOURCE = 'Automated regression suite tests/Heartfulness.org/in-en (tests tagged [DEF-xxx]) + site crawl'
RELATED = 'HFN_in-en_Test_Scenarios.xlsx (all test scenarios, field validations, new-tab links)'
EVID_REL = 'Defect_Evidence'
# Defects confirmed fixed on the live site: ID -> (fixed on, retest result, comment)
FIXED = {
    'DEF-015': ('2026-11-18', 'Pass', 'Header link now points to heartfulness.org/books/designing-destiny (HTTP 200); HFN-HDR-030 passes. '
                'The old daaji.org/designing-destiny URL is still 404 but is no longer linked from the header.'),
}

# Extra tracker fields per defect: (title, priority, category, suggested fix)
EXTRA = {
    'DEF-001': ('Initiatives "Connect to Self" card links to a 404 page (/in-enl/ typo)', 'P1', 'Broken link', 'Change href to /in-en/heartfulness-practices/'),
    'DEF-002': ('Magazine link in blog posts is relative and opens a 404', 'P2', 'Broken link', 'Use absolute URL https://www.heartfulnessmagazine.com/ (heartful-suggestions, becoming-whole)'),
    'DEF-003': ('Group Sessions / Find-a-trainer links leave the in-en locale (/in/heartspots/)', 'P2', 'Navigation / Locale', 'Point Explore > Group Sessions, home "Learn the basics" card and Practices "CLICK HERE" to /in-en/heartspots/'),
    'DEF-004': ('Form consent "Terms of Use" / "Privacy Policy" links point to /in/ locale', 'P3', 'Navigation / Locale', 'Use /in-en/terms and /in-en/privacy-policy on Connect With Us and Volunteer forms'),
    'DEF-005': ('Guide pages BACK / PREVIOUS / NEXT jump to /in/ locale', 'P2', 'Navigation / Locale', 'Use /in-en/ paths on Babuji, Chariji and Daaji pages'),
    'DEF-006': ('Masterclass name error reads "Please enter a valid Enter your Name."', 'P3', 'Content / Validation message', 'Use field name, not placeholder, in message: "Please enter a valid Name."'),
    'DEF-007': ('Masterclass label typo "Enter you Email"', 'P3', 'Content', 'Change label to "Enter your Email" (both forms)'),
    'DEF-008': ('Blog posts link to removed /in/ pages (404)', 'P2', 'Broken link', 'Repoint /in/what-is-meditation/, /in/practice/, /in/meditation-a-budget-free-retreat/ to live in-en pages'),
    'DEF-009': ('Connect With Us phone accepts 2-digit numbers', 'P2', 'Field validation', 'Validate phone length per country (e.g. libphonenumber isValidNumber)'),
    'DEF-010': ('Email validation accepts consecutive dots in domain', 'P3', 'Field validation', 'Tighten e-mail regex (reject "..", leading/trailing dots)'),
    'DEF-011': ("Valid names with hyphen / apostrophe are rejected", 'P2', 'Field validation', "Allow letters, spaces, hyphen and apostrophe (e.g. /^[\\p{L}][\\p{L} '\\-]*$/u)"),
    'DEF-012': ('Hero "What\'s new" / "Popular in Past" tabs not keyboard accessible', 'P3', 'Accessibility', 'Use <button> elements or add tabindex="0" + Enter/Space handlers (role="tab" with aria-selected)'),
    'DEF-013': ('Phone sign-in field accepts letters', 'P2', 'Field validation', 'Restrict input to digits (inputmode="numeric", pattern) on hfnauth phone login'),
    'DEF-014': ('404 page "Go Home" goes to /en/ instead of /in-en/', 'P3', 'Navigation / Locale', 'Make Go Home locale-aware'),
    'DEF-015': ('Insights > Books "Designing Destiny" link is 404 (all pages)', 'P1', 'Broken link', 'Update to the current Designing Destiny URL on daaji.org / heartfulness.org/books'),
    'DEF-016': ('Events "Clear Filters" leaves Event Category blank instead of "All"', 'P3', 'Functional', 'Reset Event Category select value to "All" on Clear Filters'),
    'DEF-017': ('Masterclass Italian videos (Day 1-3) are unavailable on YouTube', 'P2', 'Broken media', 'Re-publish the Italian videos (or make them public) and update the three Italian links in the masterclass language lists'),
    'DEF-018': ('Practices page: Universal prayer "LISTEN AUDIO" plays a meditation track', 'P2', 'Wrong media', 'Point the Universal prayer section audio to universal-prayer.mp3 (as on the Universal Prayer page)'),
    'DEF-019': ('Heartspots "Send a message": no error for empty mandatory Name/Email or missing reCAPTCHA', 'P2', 'Field validation', 'Show "This field is required" for Name and Email and a reCAPTCHA message, like the other site forms'),
    'DEF-020': ('Heartspots "Send a message" pop-up typo "Hearspots team"', 'P3', 'Content', 'Change text to "Your message will be sent after verification by Heartspots team"'),
    'DEF-022': ('Mobile header icon buttons (language, search) have no accessible name', 'P3', 'Accessibility', 'Add aria-label="Language" / "Search" (or keep the text visually hidden but readable)'),
    'DEF-024': ('Mobile blog pagination cut off at the screen edges', 'P3', 'Responsive', 'Let the pagination wrap or hide first/last buttons below 400 px'),
    'DEF-025': ('Volunteer section shows a meditation title on desktop', 'P3', 'Content', 'Show the "Volunteer At Heartfulness" title on desktop or correct the CMS heading of the volunteer block'),
    'DEF-023': ('Mobile Events FILTERS toggle is announced as "SEARCH"', 'P3', 'Accessibility', 'Set aria-label="FILTERS" (or remove the wrong aria-label)'),
    'DEF-021': ('Initiatives: Retreat Programmes and Contemplate Meditate Evolve cards play the Kaushalam video', 'P2', 'Wrong media', 'Set the correct YouTube video for the Retreat Programmes and Contemplate Meditate Evolve cards'),
}

FONT = 'Arial'
HDR_FILL = PatternFill('solid', start_color='1F4E78')
HDR_FONT = Font(name=FONT, bold=True, color='FFFFFF', size=10)
BODY = Font(name=FONT, size=10)
BOLD = Font(name=FONT, size=10, bold=True)
LINK = Font(name=FONT, size=10, color='0563C1', underline='single')
THIN = Side(style='thin', color='BFBFBF')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')


def style_header(ws, ncol, row=1):
    for c in range(1, ncol + 1):
        cell = ws.cell(row=row, column=c)
        cell.font, cell.fill, cell.border = HDR_FONT, HDR_FILL, BORDER
        cell.alignment = Alignment(wrap_text=True, vertical='center')
    ws.row_dimensions[row].height = 30


def main():
    defects = [d for d in scen.DEFECTS if d[0].startswith('DEF-')]
    observations = [d for d in scen.DEFECTS if d[0].startswith('OBS-')]
    wb = Workbook()

    # ------------------------------------------------------------------ Issue Log
    ws = wb.active
    ws.title = 'Issue Log'
    headers = ['Issue ID', 'Title', 'Module', 'Page URL', 'Category', 'Severity', 'Priority', 'Description',
               'Steps to Reproduce', 'Expected Result', 'Actual Result', 'Environment', 'Evidence', 'Linked Test Case(s)',
               'Suggested Fix', 'Status', 'Reported By', 'Reported On', 'Assigned To', 'Fixed In / Date', 'Retest Result', 'Comments']
    ws.append(headers)
    style_header(ws, len(headers))
    for d in defects:
        did, sev, area, url, summary, steps, expected, actual, tc = d
        title, pri, cat, fix = EXTRA[did]
        img = os.path.join(EVID, f'{did}.png')
        ws.append([did, title, area, url, cat, sev, pri, summary, steps, expected, actual, ENV,
                   f'{EVID_REL}/{did}.png' if os.path.exists(img) else 'n/a', tc, fix,
                   'Fixed' if did in FIXED else 'Open', 'QA Automation', TODAY, '', FIXED.get(did, ('',))[0],
                   FIXED[did][1] if did in FIXED else '', FIXED[did][2] if did in FIXED else ''])
        r = ws.max_row
        if os.path.exists(img):
            c = ws.cell(row=r, column=13)
            c.hyperlink = f'{EVID_REL}/{did}.png'
            c.font = LINK
    n = max(ws.max_row, 2)  # at least one data row for validations/formatting (empty log)
    for row in ws.iter_rows(min_row=2, max_row=n, max_col=len(headers)):
        for cell in row:
            if cell.font != LINK:
                cell.font = BODY
            cell.alignment, cell.border = WRAP, BORDER
    widths = [10, 40, 18, 38, 18, 10, 9, 50, 34, 30, 32, 30, 24, 22, 40, 12, 14, 12, 16, 16, 14, 30]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'C2'
    ws.auto_filter.ref = f'A1:{get_column_letter(len(headers))}{n}'
    for col, opts in (('F', '"High,Medium,Low"'), ('G', '"P1,P2,P3"'),
                      ('P', '"Open,In Progress,Fixed,Ready for Retest,Closed,Reopened,Deferred,Not a Bug"'),
                      ('U', '"Pass,Fail,Not retested"')):
        dv = DataValidation(type='list', formula1=opts, allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f'{col}2:{col}{n}')
    for txt, color in (('High', 'FFC7CE'), ('Medium', 'FFEB9C'), ('Low', 'DDEBF7')):
        ws.conditional_formatting.add(f'F2:F{n}', FormulaRule(formula=[f'$F2="{txt}"'], fill=PatternFill('solid', start_color=color)))
    for txt, color in (('Open', 'FFC7CE'), ('Reopened', 'FFC7CE'), ('In Progress', 'FFEB9C'), ('Fixed', 'C6EFCE'),
                       ('Ready for Retest', 'C6EFCE'), ('Closed', 'D9D9D9')):
        ws.conditional_formatting.add(f'P2:P{n}', FormulaRule(formula=[f'$P2="{txt}"'], fill=PatternFill('solid', start_color=color)))
    for r in range(2, n + 1):
        ws.row_dimensions[r].height = 75

    # ------------------------------------------------------------------ Observations
    wo = wb.create_sheet('Observations')
    oh = ['ID', 'Type', 'Area', 'URL', 'Observation', 'Steps', 'Expected', 'Actual', 'Linked TC', 'Decision / Owner']
    wo.append(oh)
    style_header(wo, len(oh))
    for o in observations:
        wo.append(list(o) + [''])
    for row in wo.iter_rows(min_row=2, max_row=wo.max_row, max_col=len(oh)):
        for cell in row:
            cell.font, cell.alignment, cell.border = BODY, WRAP, BORDER
    for i, w in enumerate([9, 10, 16, 34, 60, 28, 26, 22, 16, 24], 1):
        wo.column_dimensions[get_column_letter(i)].width = w
    wo.freeze_panes = 'A2'

    # ------------------------------------------------------------------ Evidence (embedded screenshots)
    we = wb.create_sheet('Evidence')
    we['A1'] = 'Screenshot evidence captured on the live site (red outline = offending element; red banner = defect ID and observed value).'
    we['A1'].font = BOLD
    row = 3
    for d in defects:
        did = d[0]
        img = os.path.join(EVID, f'{did}.png')
        we.cell(row=row, column=1, value=f'{did} - {EXTRA[did][0]}').font = Font(name=FONT, size=11, bold=True, color='1F4E78')
        if os.path.exists(img):
            pic = XLImage(img)
            scale = 900 / pic.width
            pic.width, pic.height = int(pic.width * scale), int(pic.height * scale)
            we.add_image(pic, f'A{row + 1}')
            row += int(pic.height / 20) + 4
        else:
            we.cell(row=row + 1, column=1, value='(no screenshot)').font = BODY
            row += 3
    we.column_dimensions['A'].width = 20

    # ------------------------------------------------------------------ Summary (first sheet)
    sm = wb.create_sheet('Summary', 0)
    sm['A1'] = TITLE
    sm['A1'].font = Font(name=FONT, size=16, bold=True, color='1F4E78')
    info = [
        ('Application', APP),
        ('Environment', ENV),
        ('Logged on', TODAY),
        ('Source', SOURCE),
        ('How to update', 'Change Status / Assigned To / Retest Result on the Issue Log sheet. When a defect is fixed, its [DEF-xxx] test reports '
                          '"expected to fail, but passed" - remove the knownDefect() line in that test and set Retest Result = Pass.'),
        ('Related workbook', RELATED),
    ]
    for i, (k, v) in enumerate(info, 3):
        sm.cell(row=i, column=1, value=k).font = BOLD
        c = sm.cell(row=i, column=2, value=v)
        c.font, c.alignment = BODY, WRAP
        sm.merge_cells(start_row=i, start_column=2, end_row=i, end_column=7)
        sm.row_dimensions[i].height = 32
    IL = "'Issue Log'"
    r0 = 3 + len(info) + 1
    sm.cell(row=r0, column=1, value='By severity / status')
    statuses = ['Open', 'In Progress', 'Fixed', 'Ready for Retest', 'Closed']
    hdr = ['Severity', 'Total'] + statuses
    for c, h in enumerate(hdr, 1):
        sm.cell(row=r0, column=c, value=h)
    style_header(sm, len(hdr), r0)
    for i, sev in enumerate(['High', 'Medium', 'Low'], r0 + 1):
        sm.cell(row=i, column=1, value=sev)
        sm.cell(row=i, column=2, value=f'=COUNTIF({IL}!$F:$F,$A{i})')
        for j, st in enumerate(statuses, 3):
            sm.cell(row=i, column=j, value=f'=COUNTIFS({IL}!$F:$F,$A{i},{IL}!$P:$P,"{st}")')
    tot = r0 + 4
    sm.cell(row=tot, column=1, value='TOTAL')
    for c in range(2, len(hdr) + 1):
        col = get_column_letter(c)
        sm.cell(row=tot, column=c, value=f'=SUM({col}{r0 + 1}:{col}{tot - 1})')
    for row in sm.iter_rows(min_row=r0 + 1, max_row=tot, max_col=len(hdr)):
        for cell in row:
            cell.border = BORDER
            cell.font = BOLD if cell.row == tot else BODY

    c0 = tot + 2
    cats = sorted({EXTRA[d[0]][2] for d in defects})
    for c, h in enumerate(['Category', 'Issues'], 1):
        sm.cell(row=c0, column=c, value=h)
    style_header(sm, 2, c0)
    for i, cat in enumerate(cats, c0 + 1):
        sm.cell(row=i, column=1, value=cat).font = BODY
        sm.cell(row=i, column=2, value=f'=COUNTIF({IL}!$E:$E,$A{i})').font = BODY
        sm.cell(row=i, column=1).border = sm.cell(row=i, column=2).border = BORDER
    sm.column_dimensions['A'].width = 28
    for c in 'BCDEFG':
        sm.column_dimensions[c].width = 15

    from openpyxl.workbook.properties import CalcProperties
    wb.calculation = CalcProperties(fullCalcOnLoad=True)
    wb.save(OUT)
    print(f'Wrote {OUT}: {len(defects)} issues, {len(observations)} observations')


if __name__ == '__main__':
    main()
