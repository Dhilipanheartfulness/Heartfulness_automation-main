"""
Builds HFN_no-en_Issue_Log.xlsx - defect log for https://heartfulness.org/no-en/ (Norway, English) with screenshot evidence.

Usage:
    node scripts/Heartfulness.org/capture_hfn_jp_defect_evidence.js   # (re)capture screenshots into docs/Heartfulness.org/no-en/Defect_Evidence/
    python scripts/build_hfn_jp_issue_log.py

Same layout as the in-en Issue Log (scripts/build_hfn_issue_log.py is re-used). Defect data is shared with
scripts/build_hfn_no-en_scenarios.py (DEFECTS, EXTRA, FIXED) so both no-en workbooks stay in sync.
"""
import importlib.util
import os
import types

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # project root (scripts/Heartfulness.org/..)
HERE = os.path.dirname(os.path.abspath(__file__))


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


TL = load('no_en_scen', 'build_hfn_no_en_scenarios.py')
LOG = load('issue_log', 'build_hfn_issue_log.py')

LOG.scen = types.SimpleNamespace(DEFECTS=TL.DEFECTS)
LOG.EXTRA = TL.EXTRA
LOG.FIXED = TL.FIXED
LOG.OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'no-en', 'HFN_no-en_Issue_Log.xlsx')
LOG.EVID = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'no-en', 'Defect_Evidence')  # next to the Excel (links are relative)
LOG.EVID_REL = 'Defect_Evidence'
LOG.ENV = 'Production - https://heartfulness.org/no-en/ | Windows 11 | Chromium (Playwright) desktop 1440x900'
LOG.APP = 'https://heartfulness.org/no-en/'
LOG.TITLE = 'Heartfulness no-en (Norway, English) - Issue Log'
LOG.SOURCE = 'Automated regression suite tests/Heartfulness.org/no-en (scenarios tagged [DEF-NOEN-xxx]) + site crawl'
LOG.RELATED = 'HFN_no-en_Test_Scenarios.xlsx (all no-en test scenarios, field validations, new-tab links, in-en coverage map)'

if __name__ == '__main__':
    LOG.main()
