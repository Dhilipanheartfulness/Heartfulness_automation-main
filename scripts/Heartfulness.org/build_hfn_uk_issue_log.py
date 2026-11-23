"""
Builds HFN_uk_Issue_Log.xlsx - defect log for https://www.heartfulness.uk/ (United Kingdom) with screenshot evidence.

Usage:
    (defect screenshots are saved automatically by the suite into docs/Heartfulness.org/uk/Defect_Evidence/)
    python scripts/build_hfn_uk_issue_log.py

Same layout as the in-en Issue Log (scripts/build_hfn_issue_log.py is re-used). Defect data is shared with
scripts/build_hfn_uk_scenarios.py (DEFECTS, EXTRA, FIXED) so both uk workbooks stay in sync.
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


TL = load('uk_scen', 'build_hfn_uk_scenarios.py')
LOG = load('issue_log', 'build_hfn_issue_log.py')

LOG.scen = types.SimpleNamespace(DEFECTS=TL.DEFECTS)
LOG.EXTRA = TL.EXTRA
LOG.FIXED = TL.FIXED
LOG.OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'uk', 'HFN_uk_Issue_Log.xlsx')
LOG.EVID = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'uk', 'Defect_Evidence')  # next to the Excel (links are relative)
LOG.EVID_REL = 'Defect_Evidence'
LOG.ENV = 'Production - https://www.heartfulness.uk/ (Wix) | Windows 11 | Chromium (Playwright) desktop 1440x900'
LOG.APP = 'https://www.heartfulness.uk/'
LOG.TITLE = 'Heartfulness UK (www.heartfulness.uk) - Issue Log'
LOG.SOURCE = 'Automated regression suite tests/Heartfulness.org/uk (scenarios tagged [DEF-UK-xxx]) + site crawl'
LOG.RELATED = 'HFN_uk_Test_Scenarios.xlsx (all uk test scenarios, field validations, new-tab links, page inventory)'

if __name__ == '__main__':
    LOG.main()
