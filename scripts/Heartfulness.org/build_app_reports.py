"""
Builds the three QA workbooks for an application suite (HFN Books, HFN Schools, ...), in the same layout
as the Heartfulness.org locale suites:

    docs/<docs_dir>/<prefix>_Test_Scenarios.xlsx    Summary | Test Scenarios | New-Tab Links | Field Validations
    docs/<docs_dir>/<prefix>_Manual_Test_Cases.xlsx Summary | Manual Test Cases   (keeps tester Status / Remarks)
    docs/<docs_dir>/<prefix>_Issue_Log.xlsx         Summary | Issue Log | Observations | Evidence

Usage:
    python scripts/Heartfulness.org/build_app_reports.py <suite dir> <results.json>[,more.json ...]
    e.g. python scripts/Heartfulness.org/build_app_reports.py tests/HFN_Books data/HFN_Books/results.json

The catalogue (scenario details, defects, observations, field validations) lives in <suite dir>/catalogue.js -
the SAME file the specs read their titles and known-defect texts from, so code and workbooks never drift.
Results come from the Playwright JSON report ('scenario' annotations written by tests/Heartfulness.org/_shared/flow.js).
"""
import json
import os
import subprocess
import sys
from datetime import date

from openpyxl import Workbook, load_workbook
from openpyxl.drawing.image import Image as XLImage
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

HEAD_FILL = PatternFill('solid', fgColor='1F4E78')
HEAD_FONT = Font(bold=True, color='FFFFFF')
TITLE_FONT = Font(bold=True, size=14, color='1F4E78')
BOLD = Font(bold=True)
WRAP = Alignment(wrap_text=True, vertical='top')
THIN = Side(style='thin', color='BFBFBF')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
STATUS_FILL = {
    'Pass': 'C6EFCE', 'Fail': 'FFC7CE', 'Known Defect': 'FFEB9C', 'Defect Fixed?': 'BDD7EE',
    'Skipped': 'EDEDED', 'Not Run': 'FFFFFF', 'Blocked': 'F8CBAD',
}
SEV_FILL = {'Critical': 'FF0000', 'High': 'FFC7CE', 'Medium': 'FFEB9C', 'Low': 'E2EFDA'}
STATUS_NAME = {'pass': 'Pass', 'fail': 'Fail', 'known-defect': 'Known Defect', 'defect-fixed': 'Defect Fixed?', 'skipped': 'Skipped'}


def load_catalogue(suite_dir):
    js = "const c=require(process.argv[1]);process.stdout.write(JSON.stringify(c));"
    out = subprocess.run(['node', '-e', js, os.path.abspath(os.path.join(suite_dir, 'catalogue.js'))],
                         capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(out.stdout)


def load_results(paths):
    """{scenario id: record} from one or more Playwright JSON reports (later files win)."""
    res = {}

    def walk(suite, spec_file):
        for spec in suite.get('specs', []):
            for t in spec.get('tests', []):
                for r in t.get('results', []):
                    for a in r.get('annotations', []) + t.get('annotations', []):
                        if a.get('type') == 'scenario':
                            rec = json.loads(a['description'])
                            rec['spec'] = spec.get('file') or spec_file
                            res[rec['id']] = rec
        for s in suite.get('suites', []):
            walk(s, s.get('file') or spec_file)

    for p in paths:
        if not p or not os.path.exists(p):
            continue
        with open(p, encoding='utf-8') as f:
            data = json.load(f)
        for s in data.get('suites', []):
            walk(s, s.get('file'))
    return res


def style_header(ws, row, ncols):
    for c in range(1, ncols + 1):
        cell = ws.cell(row=row, column=c)
        cell.fill, cell.font, cell.alignment, cell.border = HEAD_FILL, HEAD_FONT, Alignment(wrap_text=True, vertical='center'), BORDER


def write_table(ws, start_row, headers, rows, widths):
    for i, h in enumerate(headers, 1):
        ws.cell(row=start_row, column=i, value=h)
    style_header(ws, start_row, len(headers))
    for r, row in enumerate(rows, start_row + 1):
        for c, v in enumerate(row, 1):
            cell = ws.cell(row=r, column=c, value=v)
            cell.alignment, cell.border = WRAP, BORDER
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = ws.cell(row=start_row + 1, column=2)
    ws.auto_filter.ref = f"A{start_row}:{get_column_letter(len(headers))}{start_row + max(len(rows), 1)}"


def color_column(ws, col, first_row, last_row, fills):
    for r in range(first_row, last_row + 1):
        cell = ws.cell(row=r, column=col)
        if cell.value in fills:
            cell.fill = PatternFill('solid', fgColor=fills[cell.value])


def summary_sheet(ws, title, app, lines):
    ws.title = 'Summary'
    ws['A1'] = title
    ws['A1'].font = TITLE_FONT
    r = 3
    for k, v in [('Application under test', app['base']), ('Environment', app.get('env', '')),
                 ('Prepared on', date.today().isoformat()), ('Automation suite', app['suiteDir'])] + lines:
        ws.cell(row=r, column=1, value=k).font = BOLD
        ws.cell(row=r, column=2, value=v).alignment = WRAP
        r += 1
    ws.column_dimensions['A'].width = 34
    ws.column_dimensions['B'].width = 110
    return r


def save(wb, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try:
        wb.save(path)
    except PermissionError:
        alt = path.replace('.xlsx', f'_{date.today().isoformat()}.xlsx')
        wb.save(alt)
        print(f'  ! {os.path.basename(path)} is open in Excel - saved as {alt}')
        return alt
    return path


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    suite_dir = sys.argv[1]
    result_paths = sys.argv[2].split(',') if len(sys.argv) > 2 else []
    # a folder = every *.json in it, in name order (later files win per scenario)
    expanded = []
    for p in result_paths:
        full = p if os.path.isabs(p) else os.path.join(ROOT, p)
        expanded += sorted(os.path.join(full, f) for f in os.listdir(full) if f.endswith('.json')) if os.path.isdir(full) else [p]
    result_paths = expanded
    cat = load_catalogue(suite_dir)
    app = cat['app']
    app['suiteDir'] = suite_dir.replace('\\', '/')
    results = load_results([os.path.join(ROOT, p) if not os.path.isabs(p) else p for p in result_paths])
    out_dir = os.path.join(ROOT, 'docs', *app['docsDir'].split('/'))
    prefix = app['prefix']
    cases = cat['cases']
    defects = cat.get('defects', [])
    defect_of = {}
    for d in defects:
        for tc in d.get('tc', '').replace(',', ' ').split():
            defect_of.setdefault(tc, []).append(d['id'])

    # ---------- Test Scenarios ----------
    rows, newtab = [], []
    counts = {}
    for cid, c in cases.items():
        rec = results.get(cid)
        status = STATUS_NAME.get(rec['status'], rec['status']) if rec else ('Manual' if c.get('manual') else 'Not Run')
        counts[status] = counts.get(status, 0) + 1
        remarks = ', '.join(defect_of.get(cid, []))
        if rec and rec.get('status') == 'fail':
            remarks = (remarks + ' | ' if remarks else '') + 'FAILED: ' + rec.get('error', '')[:300]
        if rec and rec.get('passedOnRerun'):
            remarks = (remarks + ' | ' if remarks else '') + 'passed on re-run'
        spec = (rec or {}).get('spec') or c.get('spec', '')
        if spec and not spec.startswith('tests/'):
            spec = f"{app['suiteDir']}/{spec}"
        rows.append([cid, c['module'], c.get('url', app['base']), c.get('feature', ''), c['scenario'],
                     c.get('pre', app.get('pre', 'Browser open; site reachable')), c.get('steps', ''), c.get('data', '-'),
                     c.get('expected', ''), c.get('type', 'Functional'), c.get('priority', 'P2'),
                     'Manual' if c.get('manual') else 'Automated', spec, status, remarks])
        if c.get('newTab'):
            newtab.append([cid, c['module'], c.get('url', app['base']), c['scenario'], c['newTab']])

    wb = Workbook()
    total = len(rows)
    summary_lines = [('Total scenarios', total)] + [(f'  {k}', v) for k, v in sorted(counts.items())] + \
                    [('Known defects logged', len(defects)), ('Scope', app.get('scope', '')),
                     ('How to run', app.get('run', '')), ('How to rebuild this workbook', app.get('report', ''))]
    summary_sheet(wb.active, f"{app['name']} - Test Scenarios", app, summary_lines)
    ws = wb.create_sheet('Test Scenarios')
    write_table(ws, 1, ['TC ID', 'Module', 'Page URL', 'Feature / Element', 'Scenario', 'Pre-conditions', 'Test Steps',
                        'Test Data', 'Expected Result', 'Test Type', 'Priority', 'Automation Status', 'Automation Spec',
                        'Last Run', 'Defect / Remarks'],
                rows, [16, 16, 34, 22, 48, 26, 48, 22, 48, 13, 9, 13, 34, 13, 40])
    color_column(ws, 14, 2, total + 1, STATUS_FILL)
    ws2 = wb.create_sheet('New-Tab Links')
    write_table(ws2, 1, ['TC ID', 'Module', 'Page URL', 'Scenario', 'Expected new-tab URL / result'], newtab, [16, 16, 40, 60, 60])
    fv = cat.get('fieldValidations', [])
    if fv:
        ws3 = wb.create_sheet('Field Validations')
        write_table(ws3, 1, ['Form', 'Field', 'Mandatory', 'Validation Rule', 'Negative / Boundary Inputs',
                             'Expected Message / Behaviour', 'Covered by TC'], [list(x) for x in fv], [24, 18, 10, 30, 36, 40, 22])
    p1 = save(wb, os.path.join(out_dir, f'{prefix}_Test_Scenarios.xlsx'))
    print(f'Wrote {p1}: {total} scenarios ' + ', '.join(f'{k} {v}' for k, v in sorted(counts.items())))

    # ---------- Manual Test Cases (keeps tester-entered Status / Remarks) ----------
    mpath = os.path.join(out_dir, f'{prefix}_Manual_Test_Cases.xlsx')
    kept = {}
    if os.path.exists(mpath):
        try:
            old = load_workbook(mpath)['Manual Test Cases']
            for r in old.iter_rows(min_row=4, values_only=True):
                auto_remark = str(r[11] or '').startswith('Known defect:') if r else False  # written by this script
                if r and r[0] and (r[10] not in (None, '', 'Not Run') or (r[11] and not auto_remark)):
                    kept[r[0]] = (r[10], r[11])
        except Exception:
            pass
    wb = Workbook()
    mrows = []
    for cid, c in cases.items():
        st, rm = kept.get(cid, ('Not Run', ''))
        if not rm and defect_of.get(cid):
            rm = 'Known defect: ' + ', '.join(defect_of[cid])
        mrows.append([cid, c['module'], c.get('story', c.get('feature', '')), c['scenario'],
                      c.get('pre', app.get('pre', 'Browser open; site reachable')), c.get('steps', ''), c.get('data', '-'),
                      c.get('expected', ''), c.get('type', 'Functional'), c.get('priority', 'P2'), st, rm])
    summary_sheet(wb.active, f"{app['name']} - Manual Test Cases", app,
                  [('Test cases', len(mrows)), ('Tester results kept from the previous workbook', len(kept)),
                   ('Status values', 'Not Run / Pass / Fail / Blocked')])
    ws = wb.create_sheet('Manual Test Cases')
    ws['A1'] = f"{app['name']} - Manual Test Cases"
    ws['A1'].font = TITLE_FONT
    ws['A2'] = 'Status values: Not Run / Pass / Fail / Blocked. Status and Remarks are kept when this workbook is regenerated.'
    write_table(ws, 3, ['Test Case ID', 'Module', 'User Story Reference', 'Test Scenario', 'Pre-conditions', 'Test Steps',
                        'Test Data', 'Expected Result', 'Type', 'Priority', 'Status', 'Remarks'],
                mrows, [16, 16, 24, 48, 26, 50, 22, 48, 13, 9, 11, 36])
    dv = DataValidation(type='list', formula1='"Not Run,Pass,Fail,Blocked"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(f'K4:K{len(mrows) + 3}')
    for st, fill in STATUS_FILL.items():
        ws.conditional_formatting.add(f'K4:K{len(mrows) + 3}', FormulaRule(formula=[f'$K4="{st}"'], fill=PatternFill('solid', fgColor=fill)))
    p2 = save(wb, mpath)
    print(f'Wrote {p2}: {len(mrows)} cases ({len(kept)} with tester results kept)')

    # ---------- Issue Log ----------
    wb = Workbook()
    ev_dir = os.path.join(out_dir, 'Defect_Evidence')
    irows = []
    sev_count = {}
    for d in defects:
        sev_count[d['severity']] = sev_count.get(d['severity'], 0) + 1
        linked = [t for t in d.get('tc', '').replace(',', ' ').split()]
        seen = [results[t] for t in linked if t in results]
        if seen and all(s['status'] == 'defect-fixed' for s in seen):
            status = 'Retest - looks fixed'
        elif seen:
            status = 'Open'
        else:
            status = d.get('status', 'Open')
        actual = d.get('actual', '')
        for s in seen:
            if s.get('actual'):
                actual = actual + '\n\nLast run assertion: ' + s['actual'][:400]
                break
        ev = f'Defect_Evidence/{d["id"]}.png' if os.path.exists(os.path.join(ev_dir, f'{d["id"]}.png')) else ''
        irows.append([d['id'], d['title'], d['module'], d.get('url', app['base']), d.get('category', 'Functional'),
                      d['severity'], d.get('priority', {'Critical': 'P1', 'High': 'P1', 'Medium': 'P2', 'Low': 'P3'}[d['severity']]),
                      d.get('description', d['title']), d.get('steps', ''), d.get('expected', ''), actual,
                      app.get('env', '') + ' - ' + app['base'] + ' - Chrome (Playwright Chromium), Windows 11',
                      ev, d.get('tc', ''), d.get('fix', ''), status])
    summary_sheet(wb.active, f"{app['name']} - Issue Log", app,
                  [('Defects', len(irows))] + [(f'  {k}', v) for k, v in sorted(sev_count.items())] +
                  [('Observations', len(cat.get('observations', [])))])
    ws = wb.create_sheet('Issue Log')
    write_table(ws, 1, ['Issue ID', 'Title', 'Module', 'Page URL', 'Category', 'Severity', 'Priority', 'Description',
                        'Steps to Reproduce', 'Expected Result', 'Actual Result', 'Environment', 'Evidence',
                        'Linked Test Case(s)', 'Suggested Fix', 'Status'],
                irows, [16, 40, 16, 34, 16, 10, 8, 50, 40, 36, 44, 30, 26, 18, 36, 14])
    color_column(ws, 6, 2, len(irows) + 1, SEV_FILL)
    obs = cat.get('observations', [])
    ws = wb.create_sheet('Observations')
    write_table(ws, 1, ['ID', 'Type', 'Area', 'URL', 'Observation', 'Steps', 'Expected', 'Actual', 'Linked TC', 'Decision / Owner'],
                [[o.get(k, '') for k in ('id', 'type', 'module', 'url', 'title', 'steps', 'expected', 'actual', 'tc', 'owner')] for o in obs],
                [12, 14, 16, 34, 50, 34, 34, 34, 16, 18])
    ws = wb.create_sheet('Evidence')
    ws['A1'] = 'Screenshot evidence captured by the automation run (page + red banner naming the defect).'
    r = 3
    for d in defects:
        img = os.path.join(ev_dir, f'{d["id"]}.png')
        if not os.path.exists(img):
            continue
        ws.cell(row=r, column=1, value=f'{d["id"]} - {d["title"]}').font = BOLD
        pic = XLImage(img)
        scale = min(1.0, 900 / max(pic.width, 1))
        pic.width, pic.height = int(pic.width * scale), int(pic.height * scale)
        ws.add_image(pic, f'A{r + 1}')
        r += int(pic.height / 20) + 4
    ws.column_dimensions['A'].width = 140
    p3 = save(wb, os.path.join(out_dir, f'{prefix}_Issue_Log.xlsx'))
    print(f'Wrote {p3}: {len(irows)} defects, {len(obs)} observations')


if __name__ == '__main__':
    main()
