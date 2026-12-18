"""Browser check for Time Card Mode 04 (needs playwright + chromium). Run from the Elecmetric folder."""
from playwright.sync_api import sync_playwright
import os
errs = []
U = 'file://' + os.path.abspath('calculators/overtime-calculator/index.html')
def check(c, m):
    if not c: errs.append('CHECK FAILED: ' + m)
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp in ({'width': 1280, 'height': 900}, {'width': 390, 'height': 800}):
        pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t = lambda s: pg.inner_text(s).replace('\n', ' | ')
        check('44:00' in t('#tc-out') and '40:00' in t('#tc-out') and '4:00' in t('#tc-out') and '23,000.00' in t('#tc-out'), 'spec example on load: ' + t('#tc-out')[:200])
        check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'no horizontal overflow at ' + str(vp['width']))
        if vp['width'] == 1280:
            check(pg.is_disabled('#tc-dot') and pg.is_disabled('#tc-ddt') and not pg.is_disabled('#tc-wot'), 'daily boxes greyed out for the Weekly method')
            pg.click('[data-act="example2"]'); pg.wait_for_timeout(100); print(t('#tc-out')[:260])
            check('55:00' in t('#tc-out') and '14:00' in t('#tc-out') and '31,500.00' in t('#tc-out') and '1:00' in t('#tc-out'), 'second example'); check('Combined' in t('#tc-rules') and 'counted twice' in t('#tc-rules'), 'rules explained: ' + t('#tc-rules')[:300])
            check(pg.inner_text('#tc-nv-2') == '8:00 / 4:00 / 1:00', 'Wednesday split 8/4/1: ' + pg.inner_text('#tc-nv-2'))
            pg.select_option('#tc-method', 'daily'); pg.wait_for_timeout(100); check(pg.is_disabled('#tc-wot') and not pg.is_disabled('#tc-dot'), 'weekly boxes greyed for Daily'); check('9:00' in t('#tc-out'), 'daily only: 9h overtime: ' + t('#tc-out')[:120])
            pg.select_option('#tc-method', 'combined'); pg.fill('#tc-ddt', '6'); pg.wait_for_timeout(100); print('bad:', pg.inner_text('#tc-msg')); check('cannot be lower' in pg.inner_text('#tc-msg'), 'double-time below overtime threshold reported'); pg.fill('#tc-ddt', '12')
            pg.fill('#tc-hr-1', 'abc'); pg.wait_for_timeout(100); check(pg.inner_text('#tc-nv-1') == 'Error' and 'Enter hours' in pg.inner_text('#tc-dm-1'), 'bad hours flagged: ' + pg.inner_text('#tc-dm-1')); check('could not be read' in t('#tc-out'), 'bad day warning')
            pg.fill('#tc-hr-1', '25'); pg.wait_for_timeout(100); check('24 hours' in pg.inner_text('#tc-dm-1'), '25 hours refused')
            pg.fill('#tc-hr-1', '7:30'); pg.wait_for_timeout(100); check(pg.inner_text('#tc-nv-1').startswith('7:30'), '7:30 accepted')
            pg.select_option('#tc-ptype', 'biweekly'); pg.wait_for_timeout(100); check(pg.locator('.tc-day').count() == 14 and pg.locator('.tc-wkh').count() == 2, 'biweekly: 14 rows, 2 workweeks')
            pg.click('[data-act="repeat"]'); pg.wait_for_timeout(100); check(pg.input_value('#tc-hr-9') == '13', 'repeat first 7 days: day 10 = day 3 = 13'); check('Workweek 2' in t('#tc-weeks'), 'workweek table')
            pg.select_option('#tc-ptype', 'custom'); pg.fill('#tc-end', '2100-01-01'); pg.wait_for_timeout(100); check('62 days' in pg.inner_text('#tc-msg'), 'over 62 days refused')
            pg.select_option('#tc-ptype', 'weekly'); pg.click('[data-act="reset"]'); pg.wait_for_timeout(100); check('0:00' in t('#tc-out'), 'cleared')
            pg.fill('#tc-company', '<i>Co</i>'); pg.wait_for_timeout(100); check('&lt;i&gt;Co&lt;/i&gt;' in pg.inner_html('#tc-head'), 'company escaped')
            pg.screenshot(path='/tmp/tc4_desk.png')
        else: pg.screenshot(path='/tmp/tc4_mob.png')
    b.close()
print('ERRORS', errs)
