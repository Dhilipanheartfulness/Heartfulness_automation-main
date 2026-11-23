"""
Builds HFN_sg_Issue_Log.xlsx - defect log for https://heartfulness.org/sg/ (Singapore) with screenshot evidence.

Usage:
    (defect screenshots are saved automatically by the suite into docs/Heartfulness.org/sg/Defect_Evidence/)
    python scripts/build_hfn_sg_issue_log.py

Same layout as the in-en Issue Log (scripts/build_hfn_issue_log.py is re-used). Defect data is shared with
scripts/build_hfn_sg_scenarios.py (DEFECTS, EXTRA, FIXED) so both sg workbooks stay in sync.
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


TL = load('sg_scen', 'build_hfn_sg_scenarios.py')
LOG = load('issue_log', 'build_hfn_issue_log.py')

LOG.scen = types.SimpleNamespace(DEFECTS=TL.DEFECTS)
LOG.EXTRA = TL.EXTRA
LOG.FIXED = TL.FIXED
LOG.OUT = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'sg', 'HFN_sg_Issue_Log.xlsx')
LOG.EVID = os.path.join(ROOT, 'docs', 'Heartfulness.org', 'sg', 'Defect_Evidence')  # next to the Excel (links are relative)
LOG.EVID_REL = 'Defect_Evidence'
LOG.ENV = 'Production - https://heartfulness.org/sg/ | Windows 11 | Chromium (Playwright) desktop 1440x900'
LOG.APP = 'https://heartfulness.org/sg/'
LOG.TITLE = 'Heartfulness sg (Singapore) - Issue Log'
LOG.SOURCE = 'Automated regression suite tests/Heartfulness.org/sg (scenarios tagged [DEF-SG-xxx]) + site crawl'
LOG.RELATED = 'HFN_sg_Test_Scenarios.xlsx (all sg test scenarios, field validations, new-tab links, in-en coverage map)'

if __name__ == '__main__':
    LOG.main()
